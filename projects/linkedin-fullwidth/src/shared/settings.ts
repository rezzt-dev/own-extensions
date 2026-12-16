/** secciones de linkedin que pueden ensancharse por separado */
export const SECTIONS = ['feed', 'messaging', 'profile', 'network', 'jobs', 'search', 'notifications', 'pages', 'other'] as const;
export type Section = (typeof SECTIONS)[number];

/** ancho maximo del contenido: todo el ancho de la ventana o un tope en pixeles */
export const WIDTHS = ['full', '1920', '1600', '1440'] as const;
export type Width = (typeof WIDTHS)[number];

export interface Settings {
  enabled: boolean;
  width: Width;
  sections: Record<Section, boolean>;
  /** barra de navegacion superior alineada con el contenido */
  nav: boolean;
  /** ventanas de chat flotantes mas anchas en el resto de paginas */
  chat: boolean;
}

export const DEFAULTS: Readonly<Settings> = Object.freeze({
  enabled: true,
  width: 'full',
  sections: Object.freeze(Object.fromEntries(SECTIONS.map((s) => [s, true])) as Record<Section, boolean>),
  nav: true,
  chat: false,
});

export const STORAGE_KEY = 'settings';

const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
const oneOf = <T extends string>(v: unknown, list: readonly T[], d: T): T => (list.includes(v as T) ? (v as T) : d);

export function sanitize(raw: unknown): Settings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof Settings, unknown>>;
  const sec = (r.sections && typeof r.sections === 'object' ? r.sections : {}) as Partial<Record<Section, unknown>>;
  return {
    enabled: bool(r.enabled, DEFAULTS.enabled),
    width: oneOf(r.width, WIDTHS, DEFAULTS.width),
    sections: Object.fromEntries(SECTIONS.map((s) => [s, bool(sec[s], DEFAULTS.sections[s])])) as Record<Section, boolean>,
    nav: bool(r.nav, DEFAULTS.nav),
    chat: bool(r.chat, DEFAULTS.chat),
  };
}

export async function loadSettings(): Promise<Settings> {
  const data = await chrome.storage.local.get(STORAGE_KEY);
  return sanitize(data[STORAGE_KEY]);
}

export function saveSettings(s: Settings): Promise<void> {
  return chrome.storage.local.set({ [STORAGE_KEY]: sanitize(s) });
}

// rutas de www.linkedin.com; lo que no encaja cuenta como «otras paginas»
const ROUTES: readonly [RegExp, Section][] = [
  [/^\/(feed)?(\/|$)/, 'feed'],
  [/^\/messaging(\/|$)/, 'messaging'],
  [/^\/in\//, 'profile'],
  [/^\/mynetwork(\/|$)/, 'network'],
  [/^\/(jobs|hiring)(\/|$)/, 'jobs'],
  [/^\/search(\/|$)/, 'search'],
  [/^\/notifications(\/|$)/, 'notifications'],
  [/^\/(company|school|showcase)\//, 'pages'],
];

export function sectionOf(pathname: string): Section {
  for (const [re, s] of ROUTES) if (re.test(pathname)) return s;
  return 'other';
}

/** valor del atributo data-lfw de <html>: que piezas del css se aplican en esta pagina */
export function tokensFor(s: Settings, section: Section): string {
  if (!s.enabled) return '';
  const out: string[] = [];
  if (s.sections[section]) out.push('main');
  if (s.nav) out.push('nav');
  if (s.chat) out.push('chat');
  return out.join(' ');
}
