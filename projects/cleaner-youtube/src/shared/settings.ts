export const COLUMNS = ['2', '3', '4'] as const;
export type Columns = (typeof COLUMNS)[number];

export interface Settings {
  enabled: boolean;
  /** columnas de videos en la portada y en las rejillas de inicio */
  columns: Columns;
  /** barra lateral y boton que la muestra */
  sidebar: boolean;
  /** boton de busqueda por voz en la barra de busqueda */
  voiceSearch: boolean;
  /** boton «+ crear» de la cabecera */
  createButton: boolean;
  /** boton de notificaciones de la cabecera */
  notifications: boolean;
  /** lista de filtros (chips) sobre los videos recomendados y en inicio */
  recommendedFilters: boolean;
  /** botones a la derecha de like y dislike (compartir, guardar, mas...) */
  videoButtons: boolean;
  /** fondo plano en la pagina del video, sin el color que saca del video */
  flatBackground: boolean;
  /** avatares cuadrados con las esquinas redondeadas en lugar de redondos */
  squareAvatars: boolean;
  /** abrir los canales en la pestaña videos en lugar de en inicio */
  channelVideos: boolean;
  /** shorts: secciones, pestaña de los canales, resultados y entradas del menu */
  shorts: boolean;
  /** bloqueo de telemetria, anuncios y peticiones de red sobrantes de youtube */
  blockTracking: boolean;
}

export const DEFAULTS: Readonly<Settings> = Object.freeze({
  enabled: true,
  columns: '3',
  sidebar: true,
  voiceSearch: true,
  createButton: true,
  notifications: true,
  recommendedFilters: true,
  videoButtons: true,
  flatBackground: true,
  squareAvatars: true,
  channelVideos: true,
  shorts: true,
  blockTracking: true,
});

export const STORAGE_KEY = 'settings';

const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
const oneOf = <T extends string>(v: unknown, list: readonly T[], d: T): T =>
  list.includes(v as T) ? (v as T) : d;

export function sanitize(raw: unknown): Settings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof Settings, unknown>>;
  return {
    enabled: bool(r.enabled, DEFAULTS.enabled),
    columns: oneOf(r.columns, COLUMNS, DEFAULTS.columns),
    sidebar: bool(r.sidebar, DEFAULTS.sidebar),
    voiceSearch: bool(r.voiceSearch, DEFAULTS.voiceSearch),
    createButton: bool(r.createButton, DEFAULTS.createButton),
    notifications: bool(r.notifications, DEFAULTS.notifications),
    recommendedFilters: bool(r.recommendedFilters, DEFAULTS.recommendedFilters),
    videoButtons: bool(r.videoButtons, DEFAULTS.videoButtons),
    flatBackground: bool(r.flatBackground, DEFAULTS.flatBackground),
    squareAvatars: bool(r.squareAvatars, DEFAULTS.squareAvatars),
    channelVideos: bool(r.channelVideos, DEFAULTS.channelVideos),
    shorts: bool(r.shorts, DEFAULTS.shorts),
    blockTracking: bool(r.blockTracking, DEFAULTS.blockTracking),
  };
}

export async function loadSettings(): Promise<Settings> {
  const data = await chrome.storage.local.get(STORAGE_KEY);
  return sanitize(data[STORAGE_KEY]);
}

export function saveSettings(s: Settings): Promise<void> {
  return chrome.storage.local.set({ [STORAGE_KEY]: sanitize(s) });
}

/** valor del atributo data-cy de <html>: que piezas del css estan activas */
export function tokensFor(s: Settings): string {
  if (!s.enabled) return '';
  const out: string[] = [];
  if (s.sidebar) out.push('sidebar');
  if (s.voiceSearch) out.push('voice');
  if (s.createButton) out.push('create');
  if (s.notifications) out.push('notif');
  if (s.recommendedFilters) out.push('filters');
  if (s.videoButtons) out.push('actions');
  if (s.flatBackground) out.push('flat');
  if (s.squareAvatars) out.push('avatar');
  if (s.channelVideos) out.push('chvideos');
  if (s.shorts) out.push('shorts');
  out.push(`cols${s.columns}`);
  return out.join(' ');
}
