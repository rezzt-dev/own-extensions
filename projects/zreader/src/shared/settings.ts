export type SelectionMode = 'auto' | 'custom';
export type ScrollbarMode = 'native' | 'auto' | 'custom';
export type TextCase = 'none' | 'lower' | 'upper';

export interface ThemeSettings {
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
}

export interface Settings extends ThemeSettings {
  enabled: boolean;
  excluded: string[];
  /** perfiles personalizados por dominio; si una web no coincide, usa la configuracion global */
  profiles: Record<string, ThemeSettings>;
}

// valores iniciales tomados de la configuracion de referencia de dark reader
export const DEFAULT_THEME: Readonly<ThemeSettings> = Object.freeze({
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
});

export const DEFAULTS: Readonly<Settings> = Object.freeze({
  ...DEFAULT_THEME,
  enabled: true,
  excluded: [],
  profiles: Object.freeze({}),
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

export function themeOf(s: ThemeSettings): ThemeSettings {
  return {
    colorsEnabled: s.colorsEnabled,
    background: s.background,
    text: s.text,
    selectionMode: s.selectionMode,
    selection: s.selection,
    scrollbarMode: s.scrollbarMode,
    scrollbar: s.scrollbar,
    fontEnabled: s.fontEnabled,
    fontFamily: s.fontFamily,
    textStroke: s.textStroke,
    textCase: s.textCase,
    styleControls: s.styleControls,
    hideBackdrops: s.hideBackdrops,
  };
}

export function sanitizeTheme(raw: unknown, fallback: Readonly<ThemeSettings> = DEFAULT_THEME): ThemeSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof ThemeSettings, unknown>>;
  const stroke = typeof r.textStroke === 'number' && Number.isFinite(r.textStroke) ? r.textStroke : fallback.textStroke;
  const font = r.fontFamily === undefined ? fallback.fontFamily : sanitizeFont(r.fontFamily);
  return {
    colorsEnabled: bool(r.colorsEnabled, fallback.colorsEnabled),
    background: hex(r.background, fallback.background),
    text: hex(r.text, fallback.text),
    selectionMode: oneOf(r.selectionMode, ['auto', 'custom'] as const, fallback.selectionMode),
    selection: hex(r.selection, fallback.selection),
    scrollbarMode: oneOf(r.scrollbarMode, ['native', 'auto', 'custom'] as const, fallback.scrollbarMode),
    scrollbar: hex(r.scrollbar, fallback.scrollbar),
    fontEnabled: bool(r.fontEnabled, fallback.fontEnabled),
    fontFamily: font,
    textStroke: Math.min(1, Math.max(0, Math.round(stroke * 10) / 10)),
    textCase: oneOf(r.textCase, ['none', 'lower', 'upper'] as const, fallback.textCase),
    styleControls: bool(r.styleControls, fallback.styleControls),
    hideBackdrops: bool(r.hideBackdrops, fallback.hideBackdrops),
  };
}

export function sanitize(raw: unknown): Settings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof Settings, unknown>>;
  const base = sanitizeTheme(r, DEFAULT_THEME);
  const excluded = Array.isArray(r.excluded)
    ? [...new Set(r.excluded.map((h) => (typeof h === 'string' ? normalizeHost(h) : null)).filter((h): h is string => !!h))]
    : [];
  const profiles: Record<string, ThemeSettings> = {};
  if (r.profiles && typeof r.profiles === 'object' && !Array.isArray(r.profiles)) {
    for (const [rawHost, rawProfile] of Object.entries(r.profiles as Record<string, unknown>)) {
      const h = normalizeHost(rawHost);
      if (!h || !rawProfile || typeof rawProfile !== 'object' || Array.isArray(rawProfile)) continue;
      profiles[h] = sanitizeTheme(rawProfile, base);
    }
  }
  return {
    ...base,
    enabled: bool(r.enabled, DEFAULTS.enabled),
    excluded,
    profiles,
  };
}

/** Hay algo que aplicar en la pagina aparte del interruptor general. */
export function hasEffect(s: ThemeSettings): boolean {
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

/**
 * Busca el perfil que aplica a un dominio: primero coincidencia exacta y si no,
 * el dominio padre mas especifico (por ejemplo `b.example.com` antes que `example.com`).
 */
export function findProfileHost(host: string, profiles: Record<string, ThemeSettings>): string | null {
  const h = host.toLowerCase().replace(/^www\./, '');
  if (!h) return null;
  if (Object.prototype.hasOwnProperty.call(profiles, h)) return h;
  let best: string | null = null;
  for (const key of Object.keys(profiles)) {
    if (!h.endsWith(`.${key}`)) continue;
    if (!best || key.length > best.length) best = key;
  }
  return best;
}

/** Devuelve el perfil aplicable para una lista de dominios (marco actual y marco superior). */
export function resolveProfile(
  hostList: readonly string[],
  profiles: Record<string, ThemeSettings>,
): { host: string; theme: ThemeSettings } | null {
  for (const h of hostList) {
    const match = findProfileHost(h, profiles);
    if (match) return { host: match, theme: profiles[match] };
  }
  return null;
}

/** Ajustes efectivos para una pagina concreta: perfil propio si existe o configuracion global. */
export function effectiveSettings(s: Settings, hostList: readonly string[]): Settings {
  const match = resolveProfile(hostList, s.profiles);
  return match ? { ...s, ...match.theme } : s;
}
