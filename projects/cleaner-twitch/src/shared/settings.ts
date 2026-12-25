export interface Settings {
  enabled: boolean;
  /** quita siguiendo, explorar, el menú de tres puntos y los botones e iconos de la derecha */
  topBar: boolean;
  /** quita canales en directo y categorías recomendadas del panel lateral y muestra todos los canales seguidos */
  sidebar: boolean;
  /** quita la categoría y las etiquetas de las tarjetas de los directos */
  cardMeta: boolean;
  /** en la portada deja solo «canales en directo que podrían gustarte», sin título, en 3 columnas y con más recomendaciones */
  homeOnly: boolean;
  /** oculta banners patrocinados y promociones de la web */
  promos: boolean;
  /** quita los botones de suscripción, regalo de subs y bits en la página del canal */
  donations: boolean;
  /** oculta las metas del streamer y el objetivo plus */
  goals: boolean;
  /** ajusta anchos, alineación y etiqueta de directo de la página del canal */
  channelLayout: boolean;
  /** pone una línea de separación entre los mensajes del chat */
  chatDividers: boolean;
  /** oculta avisos y banners de eventos del chat (tren del hype, suscripciones, raids…) */
  chatEvents: boolean;
  /** avatares cuadrados con las esquinas redondeadas en lugar de redondos */
  squareAvatars: boolean;
  /** miniaturas de los directos con las esquinas redondeadas */
  roundedThumbs: boolean;
  /** tema más oscuro y neutro, a juego con la paleta de zreader */
  darkTheme: boolean;
  /** quita desenfoques, suaviza transiciones y evita pintar tarjetas fuera de pantalla */
  optimize: boolean;
  /** bloquea telemetría y anuncios con la hoja de reglas estáticas */
  blockNetwork: boolean;
}

export const DEFAULTS: Readonly<Settings> = Object.freeze({
  enabled: true,
  topBar: true,
  sidebar: true,
  cardMeta: true,
  homeOnly: true,
  promos: true,
  donations: true,
  goals: true,
  channelLayout: true,
  chatDividers: true,
  chatEvents: true,
  squareAvatars: true,
  roundedThumbs: true,
  darkTheme: true,
  optimize: true,
  blockNetwork: true,
});

export const STORAGE_KEY = 'settings';

const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);

export function sanitize(raw: unknown): Settings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof Settings, unknown>>;
  return {
    enabled: bool(r.enabled, DEFAULTS.enabled),
    topBar: bool(r.topBar, DEFAULTS.topBar),
    sidebar: bool(r.sidebar, DEFAULTS.sidebar),
    cardMeta: bool(r.cardMeta, DEFAULTS.cardMeta),
    homeOnly: bool(r.homeOnly, DEFAULTS.homeOnly),
    promos: bool(r.promos, DEFAULTS.promos),
    donations: bool(r.donations, DEFAULTS.donations),
    goals: bool(r.goals, DEFAULTS.goals),
    channelLayout: bool(r.channelLayout, DEFAULTS.channelLayout),
    chatDividers: bool(r.chatDividers, DEFAULTS.chatDividers),
    chatEvents: bool(r.chatEvents, DEFAULTS.chatEvents),
    squareAvatars: bool(r.squareAvatars, DEFAULTS.squareAvatars),
    roundedThumbs: bool(r.roundedThumbs, DEFAULTS.roundedThumbs),
    darkTheme: bool(r.darkTheme, DEFAULTS.darkTheme),
    optimize: bool(r.optimize, DEFAULTS.optimize),
    blockNetwork: bool(r.blockNetwork, DEFAULTS.blockNetwork),
  };
}

export async function loadSettings(): Promise<Settings> {
  const data = await chrome.storage.local.get(STORAGE_KEY);
  return sanitize(data[STORAGE_KEY]);
}

export function saveSettings(s: Settings): Promise<void> {
  return chrome.storage.local.set({ [STORAGE_KEY]: sanitize(s) });
}

/** hay ajustes que necesitan marcar elementos del DOM con javascript */
export function needsMarks(s: Settings): boolean {
  return s.topBar || s.sidebar || s.cardMeta || s.homeOnly || s.promos || s.donations || s.goals;
}

/** valor del atributo data-ct de <html>: qué piezas del css están activas */
export function tokensFor(s: Settings): string {
  if (!s.enabled) return '';
  const out: string[] = [];
  if (s.topBar) out.push('topbar');
  if (s.sidebar) out.push('side');
  if (s.cardMeta) out.push('cardmeta');
  if (s.homeOnly) out.push('home');
  if (s.promos) out.push('promos');
  if (s.donations) out.push('donations');
  if (s.goals) out.push('goals');
  if (s.channelLayout) out.push('layout');
  if (s.chatDividers) out.push('chat-lines');
  if (s.chatEvents) out.push('chat-clean');
  if (s.squareAvatars) out.push('avatar');
  if (s.roundedThumbs) out.push('thumbs');
  if (s.darkTheme) out.push('dark');
  if (s.optimize) out.push('perf');
  return out.join(' ');
}
