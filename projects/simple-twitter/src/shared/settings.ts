export interface Settings {
  enabled: boolean;
  /** la cronología y la navegación ocupan todo el ancho de la ventana */
  fullWidth: boolean;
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
  fullWidth: true,
  showNav: true,
  showFeed: true,
  hideNavItems: true,
  hideRightSidebar: true,
  hideExtraTabs: true,
  hideFloatingButtons: true,
});

export const STORAGE_KEY = 'settings';

const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);

export function sanitize(raw: unknown): Settings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof Settings, unknown>>;
  return {
    enabled: bool(r.enabled, DEFAULTS.enabled),
    fullWidth: bool(r.fullWidth, DEFAULTS.fullWidth),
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
  if (s.fullWidth) out.push('wide');
  if (!s.showNav) out.push('navoff');
  if (!s.showFeed) out.push('feedoff');
  if (s.hideNavItems) out.push('navclean');
  if (s.hideRightSidebar) out.push('rightoff');
  if (s.hideExtraTabs) out.push('tabs');
  if (s.hideFloatingButtons) out.push('float');
  return out.join(' ');
}
