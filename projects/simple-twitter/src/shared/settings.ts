export const WIDTH_MIN = 0;
export const WIDTH_MAX = 5;

export interface Settings {
  enabled: boolean;
  /** ancho de la interfaz: 0 = ancho por defecto de X, 5 = ancho completo, con 4 pasos intermedios */
  width: number;
  /** muestra la barra de navegación izquierda */
  showNav: boolean;
  /** muestra la cronología central */
  showFeed: boolean;
  /** oculta explorar, seguir, llamadas, grok, historia, estudio, artículos, premium y más opciones */
  hideNavItems: boolean;
  /** oculta por completo el panel lateral derecho (tendencias, a quien seguir...) */
  hideRightSidebar: boolean;
  /** deja solo las pestañas «Para ti» y «Siguiendo» en la cabecera de la cronología */
  hideExtraTabs: boolean;
  /** oculta los botones flotantes de la esquina inferior derecha (Grok y chat) */
  hideFloatingButtons: boolean;
}

export const DEFAULTS: Readonly<Settings> = Object.freeze({
  enabled: true,
  width: WIDTH_MAX,
  showNav: true,
  showFeed: true,
  hideNavItems: true,
  hideRightSidebar: true,
  hideExtraTabs: true,
  hideFloatingButtons: true,
});

export const STORAGE_KEY = 'settings';

const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);

type RawSettings = Partial<Record<keyof Settings, unknown>> & { fullWidth?: unknown };

const width = (raw: RawSettings): number => {
  if (typeof raw.width === 'number' && Number.isFinite(raw.width)) {
    return Math.min(WIDTH_MAX, Math.max(WIDTH_MIN, Math.round(raw.width)));
  }
  // migración: los ajustes anteriores guardaban el ancho como interruptor fullWidth
  if (typeof raw.fullWidth === 'boolean') return raw.fullWidth ? WIDTH_MAX : WIDTH_MIN;
  return DEFAULTS.width;
};

export function sanitize(raw: unknown): Settings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as RawSettings;
  return {
    enabled: bool(r.enabled, DEFAULTS.enabled),
    width: width(r),
    showNav: bool(r.showNav, DEFAULTS.showNav),
    showFeed: bool(r.showFeed, DEFAULTS.showFeed),
    hideNavItems: bool(r.hideNavItems, DEFAULTS.hideNavItems),
    hideRightSidebar: bool(r.hideRightSidebar, DEFAULTS.hideRightSidebar),
    hideExtraTabs: bool(r.hideExtraTabs, DEFAULTS.hideExtraTabs),
    hideFloatingButtons: bool(r.hideFloatingButtons, DEFAULTS.hideFloatingButtons),
  };
}

export async function loadSettings(): Promise<Settings> {
  const data = await chrome.storage.local.get(STORAGE_KEY);
  return sanitize(data[STORAGE_KEY]);
}

export function saveSettings(s: Settings): Promise<void> {
  return chrome.storage.local.set({ [STORAGE_KEY]: sanitize(s) });
}

/** valor del atributo data-st de <html>: que piezas del css están activas */
export function tokensFor(s: Settings): string {
  if (!s.enabled) return '';
  const out: string[] = [];
  if (s.width > WIDTH_MIN) out.push('wide');
  if (s.width > WIDTH_MIN && s.width < WIDTH_MAX) out.push(`w${s.width}`);
  if (!s.showNav) out.push('navoff');
  if (!s.showFeed) out.push('feedoff');
  if (s.hideNavItems) out.push('navclean');
  if (s.hideRightSidebar) out.push('rightoff');
  if (s.hideExtraTabs) out.push('tabs');
  if (s.hideFloatingButtons) out.push('float');
  return out.join(' ');
}
