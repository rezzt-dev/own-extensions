export const WIDTH_MIN = 0;
export const WIDTH_MAX = 5;

export const NAV_ITEMS = [
  'home',
  'explore',
  'notifications',
  'follow',
  'chat',
  'calls',
  'grok',
  'history',
  'studio',
  'articles',
  'premium',
  'profile',
  'more',
] as const;

export type NavItem = (typeof NAV_ITEMS)[number];
export type NavItems = Record<NavItem, boolean>;

const NAV_DEFAULTS: Readonly<NavItems> = Object.freeze({
  home: true,
  explore: false,
  notifications: true,
  follow: false,
  chat: true,
  calls: false,
  grok: false,
  history: false,
  studio: false,
  articles: false,
  premium: false,
  profile: true,
  more: false,
});

export interface Settings {
  enabled: boolean;
  /** ancho de la interfaz: 0 = ancho por defecto de X, 5 = ancho completo, con 4 pasos intermedios */
  width: number;
  /** muestra la barra de navegación izquierda */
  showNav: boolean;
  /** muestra la cronología central */
  showFeed: boolean;
  /** visibilidad de cada elemento de la barra lateral izquierda */
  navItems: NavItems;
  /** oculta por completo el panel lateral derecho (tendencias, a quien seguir...) */
  hideRightSidebar: boolean;
  /** deja solo las pestañas «Para ti» y «Siguiendo» en la cabecera de la cronología */
  hideExtraTabs: boolean;
  /** oculta los botones flotantes de la esquina inferior derecha (Grok y chat) */
  hideFloatingButtons: boolean;
  /** avatares cuadrados con las esquinas redondeadas en lugar de redondos */
  squareAvatars: boolean;
}

export const DEFAULTS: Readonly<Settings> = Object.freeze({
  enabled: true,
  width: WIDTH_MAX,
  showNav: true,
  showFeed: true,
  navItems: NAV_DEFAULTS,
  hideRightSidebar: true,
  hideExtraTabs: true,
  hideFloatingButtons: true,
  squareAvatars: true,
});

export const STORAGE_KEY = 'settings';

const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);

type RawSettings = {
  enabled?: unknown;
  width?: unknown;
  fullWidth?: unknown;
  showNav?: unknown;
  showFeed?: unknown;
  hideNavItems?: unknown;
  navItems?: unknown;
  hideRightSidebar?: unknown;
  hideExtraTabs?: unknown;
  hideFloatingButtons?: unknown;
  squareAvatars?: unknown;
};

const width = (raw: RawSettings): number => {
  if (typeof raw.width === 'number' && Number.isFinite(raw.width)) {
    return Math.min(WIDTH_MAX, Math.max(WIDTH_MIN, Math.round(raw.width)));
  }
  // migración: los ajustes anteriores guardaban el ancho como interruptor fullWidth
  if (typeof raw.fullWidth === 'boolean') return raw.fullWidth ? WIDTH_MAX : WIDTH_MIN;
  return DEFAULTS.width;
};

const navItems = (raw: RawSettings): NavItems => {
  const out = { ...NAV_DEFAULTS };
  if (raw.navItems && typeof raw.navItems === 'object') {
    const stored = raw.navItems as Partial<Record<NavItem, unknown>>;
    for (const key of NAV_ITEMS) out[key] = bool(stored[key], NAV_DEFAULTS[key]);
    return out;
  }
  // migración: hideNavItems ocultaba los elementos secundarios; apagado dejaba verlos todos
  if (raw.hideNavItems === false) {
    for (const key of NAV_ITEMS) out[key] = true;
  }
  return out;
};

export function sanitize(raw: unknown): Settings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as RawSettings;
  return {
    enabled: bool(r.enabled, DEFAULTS.enabled),
    width: width(r),
    showNav: bool(r.showNav, DEFAULTS.showNav),
    showFeed: bool(r.showFeed, DEFAULTS.showFeed),
    navItems: navItems(r),
    hideRightSidebar: bool(r.hideRightSidebar, DEFAULTS.hideRightSidebar),
    hideExtraTabs: bool(r.hideExtraTabs, DEFAULTS.hideExtraTabs),
    hideFloatingButtons: bool(r.hideFloatingButtons, DEFAULTS.hideFloatingButtons),
    squareAvatars: bool(r.squareAvatars, DEFAULTS.squareAvatars),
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
  for (const key of NAV_ITEMS) if (!s.navItems[key]) out.push(`nh-${key}`);
  if (s.hideRightSidebar) out.push('rightoff');
  if (s.hideExtraTabs) out.push('tabs');
  if (s.hideFloatingButtons) out.push('float');
  if (s.squareAvatars) out.push('avatar');
  return out.join(' ');
}
