export type SelectionMode = 'auto' | 'custom';
export type ScrollbarMode = 'native' | 'auto' | 'custom';
export type TextCase = 'none' | 'lower' | 'upper';

export interface Settings {
  enabled: boolean;
  /** tema oscuro: adapta los colores de la pagina (independiente de la fuente) */
  colorsEnabled: boolean;
  background: string;
  text: string;
  selectionMode: SelectionMode;
  selection: string;
  scrollbarMode: ScrollbarMode;
  scrollbar: string;
  fontEnabled: boolean;
  fontFamily: string;
  textStroke: number;
  textCase: TextCase;
  styleControls: boolean;
  hideBackdrops: boolean;
  excluded: string[];
}

// valores iniciales tomados de la configuracion de referencia de dark reader
export const DEFAULTS: Readonly<Settings> = Object.freeze({
  enabled: true,
  colorsEnabled: true,
  background: '#181818',
  text: '#eeeeee',
  selectionMode: 'auto',
  selection: '#585858',
  scrollbarMode: 'native',
  scrollbar: '#585858',
  fontEnabled: true,
  fontFamily: 'Gilroy',
  textStroke: 0.5,
  textCase: 'none',
  styleControls: true,
  hideBackdrops: true,
  excluded: [],
});

export const STORAGE_KEY = 'settings';
const HEX_RE = /^#[0-9a-f]{6}$/i;
const HOST_RE = /^[a-z0-9.-]+(:\d+)?$/;

const hex = (v: unknown, d: string) => (typeof v === 'string' && HEX_RE.test(v) ? v.toLowerCase() : d);
const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
const oneOf = <T extends string>(v: unknown, list: readonly T[], d: T): T =>
  list.includes(v as T) ? (v as T) : d;

export function sanitizeFont(v: unknown): string {
  if (typeof v !== 'string') return '';
  return v.replace(/["'\\;{}<>]/g, '').trim().slice(0, 100);
}

export function normalizeHost(input: string): string | null {
  let s = input.trim().toLowerCase();
  if (!s) return null;
  try {
    if (s.includes('/')) s = new URL(s.includes('://') ? s : `http://${s}`).host;
  } catch {
    return null;
  }
  s = s.replace(/^www\./, '');
  return HOST_RE.test(s) ? s : null;
}

export function sanitize(raw: unknown): Settings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof Settings, unknown>>;
  const stroke = typeof r.textStroke === 'number' && Number.isFinite(r.textStroke) ? r.textStroke : DEFAULTS.textStroke;
  const font = r.fontFamily === undefined ? DEFAULTS.fontFamily : sanitizeFont(r.fontFamily);
  const excluded = Array.isArray(r.excluded)
    ? [...new Set(r.excluded.map((h) => (typeof h === 'string' ? normalizeHost(h) : null)).filter((h): h is string => !!h))]
    : [];
  return {
    enabled: bool(r.enabled, DEFAULTS.enabled),
    colorsEnabled: bool(r.colorsEnabled, DEFAULTS.colorsEnabled),
    background: hex(r.background, DEFAULTS.background),
    text: hex(r.text, DEFAULTS.text),
    selectionMode: oneOf(r.selectionMode, ['auto', 'custom'] as const, DEFAULTS.selectionMode),
    selection: hex(r.selection, DEFAULTS.selection),
    scrollbarMode: oneOf(r.scrollbarMode, ['native', 'auto', 'custom'] as const, DEFAULTS.scrollbarMode),
    scrollbar: hex(r.scrollbar, DEFAULTS.scrollbar),
    fontEnabled: bool(r.fontEnabled, DEFAULTS.fontEnabled),
    fontFamily: font,
    textStroke: Math.min(1, Math.max(0, Math.round(stroke * 10) / 10)),
    textCase: oneOf(r.textCase, ['none', 'lower', 'upper'] as const, DEFAULTS.textCase),
    styleControls: bool(r.styleControls, DEFAULTS.styleControls),
    hideBackdrops: bool(r.hideBackdrops, DEFAULTS.hideBackdrops),
    excluded,
  };
}

/** Hay algo que aplicar en la pagina aparte del interruptor general. */
export function hasEffect(s: Settings): boolean {
  return s.colorsEnabled || (s.fontEnabled && !!s.fontFamily) || s.textStroke > 0 || s.textCase !== 'none';
}

export async function loadSettings(): Promise<Settings> {
  const data = await chrome.storage.local.get(STORAGE_KEY);
  return sanitize(data[STORAGE_KEY]);
}

export function saveSettings(s: Settings): Promise<void> {
  return chrome.storage.local.set({ [STORAGE_KEY]: sanitize(s) });
}

// un dominio excluido cubre tambien sus subdominios
export function isExcluded(host: string, list: readonly string[]): boolean {
  const h = host.toLowerCase().replace(/^www\./, '');
  if (!h) return false;
  return list.some((e) => h === e || h.endsWith(`.${e}`));
}
