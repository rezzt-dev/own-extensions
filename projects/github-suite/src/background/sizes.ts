import type { SizesRequest, SizesResponse } from '../shared/messages';
import { TOKEN_KEY, TOKEN_RE } from '../shared/settings';

// tamaños de los ficheros de una carpeta con la api de contenidos de github:
//   GET https://api.github.com/repos/<owner>/<repo>/contents/<ruta>?ref=<ref>
// una consulta por carpeta visitada, guardada 5 minutos. la api permite cors a cualquier origen, asi que
// no hace falta ningun permiso de sitio. sin token: 60 consultas por hora y solo repositorios publicos;
// con token: 5000 por hora y los privados a los que de acceso. el token solo sale hacia api.github.com.

const API = 'https://api.github.com';
const TTL = 5 * 60_000;
const MAX_CACHE = 200;
/** maximo de formas de partir «ref/ruta» (ramas con «/» como feature/x) */
const MAX_SPLITS = 4;
const SEG_RE = /^[\w.-]{1,100}$/;

const cache = new Map<string, { at: number; data: SizesResponse }>();
const inflight = new Map<string, Promise<SizesResponse>>();
/** tras agotar el limite no se vuelve a llamar hasta que la api lo restablece */
let blockedUntil = 0;

// otro token, otros permisos: lo guardado ya no vale
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes[TOKEN_KEY]) {
    cache.clear();
    blockedUntil = 0;
  }
});

async function readToken(): Promise<string | null> {
  const data = await chrome.storage.local.get(TOKEN_KEY);
  const t = data[TOKEN_KEY];
  return typeof t === 'string' && TOKEN_RE.test(t) ? t : null;
}

export function isSizesRequest(msg: unknown): msg is SizesRequest {
  const m = msg as Partial<SizesRequest> | null;
  return (
    !!m &&
    m.type === 'ghs:sizes' &&
    typeof m.owner === 'string' &&
    SEG_RE.test(m.owner) &&
    typeof m.repo === 'string' &&
    SEG_RE.test(m.repo) &&
    Array.isArray(m.rest) &&
    m.rest.length <= 64 &&
    m.rest.every((s) => typeof s === 'string' && s.length > 0 && s.length <= 255 && s !== '.' && s !== '..')
  );
}

const enc = (path: string[]) => path.map(encodeURIComponent).join('/');

/** portada: sin ref (rama por defecto); /tree/: ref y ruta, probando primero la ref de un solo segmento */
function candidates(rest: string[]): { ref: string | null; path: string[] }[] {
  if (!rest.length) return [{ ref: null, path: [] }];
  const out = [];
  for (let i = 1; i <= Math.min(rest.length, MAX_SPLITS); i++) out.push({ ref: rest.slice(0, i).join('/'), path: rest.slice(i) });
  return out;
}

async function query(req: SizesRequest): Promise<SizesResponse> {
  if (Date.now() < blockedUntil) return { error: 'rate' };
  const token = await readToken();
  const headers: Record<string, string> = { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
  if (token) headers.Authorization = `Bearer ${token}`;
  for (const { ref, path } of candidates(req.rest)) {
    const url = `${API}/repos/${enc([req.owner, req.repo])}/contents/${enc(path)}${ref ? `?ref=${encodeURIComponent(ref)}` : ''}`;
    let res: Response;
    try {
      res = await fetch(url, { headers, credentials: 'omit' });
    } catch {
      return { error: 'network' };
    }
    if (res.status === 404 || res.status === 422) continue;
    if (res.status === 401) return { error: 'auth' };
    if (res.status === 403 || res.status === 429) {
      if (res.headers.get('x-ratelimit-remaining') === '0') {
        const reset = Number(res.headers.get('x-ratelimit-reset'));
        blockedUntil = Number.isFinite(reset) && reset > 0 ? reset * 1000 : Date.now() + TTL;
        return { error: 'rate' };
      }
      return { error: 'auth' };
    }
    if (!res.ok) return { error: 'network' };
    const data: unknown = await res.json().catch(() => null);
    // una ruta que resulta ser un fichero devuelve un objeto: la particion no era la buena
    if (!Array.isArray(data)) continue;
    const sizes: Record<string, number> = {};
    for (const it of data as { type?: unknown; name?: unknown; size?: unknown }[]) {
      if (it?.type === 'file' && typeof it.name === 'string' && typeof it.size === 'number' && Number.isFinite(it.size)) {
        sizes[it.name] = it.size;
      }
    }
    return { sizes };
  }
  return { error: 'notfound' };
}

export function sizes(req: SizesRequest): Promise<SizesResponse> {
  // las ramas y las rutas distinguen mayusculas: la clave no se normaliza
  const key = `${req.owner}/${req.repo}/${req.rest.join('/')}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return Promise.resolve(hit.data);
  let p = inflight.get(key);
  if (!p) {
    p = query(req).then((data) => {
      inflight.delete(key);
      // los fallos pasajeros no se guardan; los demas, si, para no repetir la consulta
      if (!('error' in data) || data.error !== 'network') {
        if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value!);
        cache.set(key, { at: Date.now(), data });
      }
      return data;
    });
    inflight.set(key, p);
  }
  return p;
}
