/** ancho maximo del contenido: todo el ancho de la ventana o un tope en pixeles (igual que linkedin-fullwidth) */
export const WIDTHS = ['full', '1920', '1600', '1440'] as const;
export type Width = (typeof WIDTHS)[number];

export interface Settings {
  enabled: boolean;
  /** ancho completo (sustituye a wide github) */
  wide: boolean;
  width: Width;
  /** ocultar el menu comercial de la cabecera sin sesion (products, developers, pricing...) */
  hideMenu: boolean;
  /** iconos material para ficheros (sustituye a material icons for github) */
  files: boolean;
  /** iconos material para carpetas, cerradas y abiertas (sustituye a github folders) */
  folders: boolean;
  /** tamaño de cada fichero en el listado, desde la api de github (sustituye a enhanced github) */
  sizes: boolean;
  /** botones de descarga y de copia del contenido en cada fichero del listado (enhanced github) */
  tools: boolean;
}

export const DEFAULTS: Readonly<Settings> = Object.freeze({
  enabled: true,
  wide: true,
  width: 'full',
  hideMenu: true,
  files: true,
  folders: true,
  sizes: true,
  tools: true,
});

export const STORAGE_KEY = 'settings';
/** token personal de github, opcional: solo lo lee el fondo y solo se envia a api.github.com */
export const TOKEN_KEY = 'githubToken';
/** tokens clasicos (ghp_...) y de grano fino (github_pat_...) */
export const TOKEN_RE = /^(gh[pousr]_[A-Za-z0-9]{36,251}|github_pat_[A-Za-z0-9_]{22,244})$/;

const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
const oneOf = <T extends string>(v: unknown, list: readonly T[], d: T): T => (list.includes(v as T) ? (v as T) : d);

export function sanitize(raw: unknown): Settings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof Settings, unknown>>;
  return {
    enabled: bool(r.enabled, DEFAULTS.enabled),
    wide: bool(r.wide, DEFAULTS.wide),
    width: oneOf(r.width, WIDTHS, DEFAULTS.width),
    hideMenu: bool(r.hideMenu, DEFAULTS.hideMenu),
    files: bool(r.files, DEFAULTS.files),
    folders: bool(r.folders, DEFAULTS.folders),
    sizes: bool(r.sizes, DEFAULTS.sizes),
    tools: bool(r.tools, DEFAULTS.tools),
  };
}

export async function loadSettings(): Promise<Settings> {
  const data = await chrome.storage.local.get(STORAGE_KEY);
  return sanitize(data[STORAGE_KEY]);
}

export function saveSettings(s: Settings): Promise<void> {
  return chrome.storage.local.set({ [STORAGE_KEY]: sanitize(s) });
}

/** valor del atributo data-ghs de <html>: que piezas del css estan activas */
export function tokensFor(s: Settings): string {
  if (!s.enabled) return '';
  const out: string[] = [];
  if (s.wide) out.push('wide');
  if (s.hideMenu) out.push('nomenu');
  if (s.files) out.push('files');
  if (s.folders) out.push('folders');
  if (s.sizes) out.push('sizes');
  if (s.tools) out.push('tools');
  return out.join(' ');
}

// primer segmento de rutas de github.com que no son un usuario u organizacion
const RESERVED = new Set([
  'about', 'account', 'apps', 'codespaces', 'collections', 'contact', 'copilot', 'customer-stories', 'dashboard',
  'enterprise', 'events', 'explore', 'features', 'github-copilot', 'issues', 'login', 'logout', 'marketplace',
  'models', 'new', 'notifications', 'organizations', 'orgs', 'pricing', 'pulls', 'readme', 'resources', 'search',
  'security', 'sessions', 'settings', 'signup', 'site', 'solutions', 'sponsors', 'stars', 'team', 'topics',
  'trending', 'users', 'watching',
]);

/** owner/repo de una ruta de github.com, o null si no es la pagina de un repositorio */
export function repoOf(pathname: string): string | null {
  const seg = pathname.split('/').filter(Boolean);
  if (seg.length < 2 || RESERVED.has(seg[0].toLowerCase())) return null;
  return `${seg[0]}/${seg[1]}`;
}

/** paginas con listado o arbol de ficheros: portada del repositorio, /tree/ y /blob/ */
export function isCodePage(pathname: string): boolean {
  const seg = pathname.split('/').filter(Boolean);
  if (!repoOf(pathname)) return false;
  return seg.length === 2 || seg[2] === 'tree' || seg[2] === 'blob';
}
