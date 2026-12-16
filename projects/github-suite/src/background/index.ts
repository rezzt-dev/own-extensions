import { MAX_ITEMS, MAX_NAME, type IconsRequest, type IconsResponse, type SvgNode } from '../shared/messages';
import { Resolver, type IconMap } from './resolve';
import { isSizesRequest, sizes } from './sizes';

// fondo no persistente: resuelve nombres de fichero y carpeta a iconos y entrega sus simbolos,
// y consulta los tamaños de los ficheros del listado (sizes.ts).
// el mapa (≈130 kB) y los iconos (un json por icono en material/) se leen del propio paquete solo cuando
// una pagina de codigo los pide; asi el script de contenido no carga los 1,1 MB del tema en cada pestaña.
// los iconos no usan la red: chrome.runtime.getURL apunta a ficheros de la extension.

const ID_RE = /^[a-z0-9_-]+$/;

let resolver: Promise<Resolver> | null = null;
const symbols = new Map<string, Promise<SvgNode | null>>();

async function readJson<T>(file: string): Promise<T> {
  const res = await fetch(chrome.runtime.getURL(`material/${file}`));
  if (!res.ok) throw new Error(`${file}: ${res.status}`);
  return (await res.json()) as T;
}

function loadResolver(): Promise<Resolver> {
  resolver ??= readJson<IconMap>('map.json').then(
    (map) => new Resolver(map),
    (err) => {
      resolver = null;
      throw err;
    },
  );
  return resolver;
}

function loadSymbol(id: string): Promise<SvgNode | null> {
  let p = symbols.get(id);
  if (!p) {
    p = readJson<SvgNode>(`${id}.json`).catch(() => null);
    symbols.set(id, p);
  }
  return p;
}

function isRequest(msg: unknown): msg is IconsRequest {
  const m = msg as Partial<IconsRequest> | null;
  return (
    !!m &&
    m.type === 'ghs:icons' &&
    Array.isArray(m.items) &&
    m.items.length <= MAX_ITEMS &&
    m.items.every(
      (it) => Array.isArray(it) && (it[0] === 'f' || it[0] === 'd') && typeof it[1] === 'string' && it[1].length <= MAX_NAME,
    ) &&
    Array.isArray(m.have) &&
    m.have.length <= MAX_ITEMS &&
    m.have.every((id) => typeof id === 'string')
  );
}

async function handle(req: IconsRequest): Promise<IconsResponse> {
  const r = await loadResolver();
  const entries = req.items.map(([kind, name]) => r.entry(kind, name));
  const have = new Set(req.have);
  const wanted = new Set<string>();
  for (const e of entries) for (const id of e) if (id && !have.has(id) && r.has(id) && ID_RE.test(id)) wanted.add(id);
  const out: IconsResponse = { entries, symbols: {} };
  await Promise.all(
    [...wanted].map(async (id) => {
      const node = await loadSymbol(id);
      if (node) out.symbols[id] = node;
    }),
  );
  return out;
}

chrome.runtime.onMessage.addListener((msg: unknown, sender, sendResponse) => {
  // solo el script de contenido de esta extension en github.com
  if (sender.id !== chrome.runtime.id || !sender.url?.startsWith('https://github.com/')) return;
  if (isRequest(msg)) handle(msg).then(sendResponse, () => sendResponse(null));
  else if (isSizesRequest(msg)) sizes(msg).then(sendResponse, () => sendResponse({ error: 'network' }));
  else return;
  return true;
});
