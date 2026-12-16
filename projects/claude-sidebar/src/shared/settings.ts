import { isAuthPage, isClaudeUrl, MAX_QUERY } from './claude';

export interface Settings {
  /** al abrir el panel, volver al ultimo chat en lugar de empezar uno nuevo */
  restore: boolean;
  /** entrada «preguntar a claude» en el menu contextual de la seleccion */
  menu: boolean;
}

export const DEFAULTS: Readonly<Settings> = Object.freeze({ restore: true, menu: true });

/** storage.local: ajustes */
export const STORAGE_KEY = 'settings';
/** storage.local: url del ultimo chat (solo con restore activo) */
export const LAST_KEY = 'last';
/** storage.session: pregunta pendiente del menu contextual para el panel de una ventana */
export const PENDING_KEY = 'pending';

const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);

export function sanitize(raw: unknown): Settings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof Settings, unknown>>;
  return { restore: bool(r.restore, DEFAULTS.restore), menu: bool(r.menu, DEFAULTS.menu) };
}

export async function loadSettings(): Promise<Settings> {
  const data = await chrome.storage.local.get(STORAGE_KEY);
  return sanitize(data[STORAGE_KEY]);
}

export function saveSettings(s: Settings): Promise<void> {
  return chrome.storage.local.set({ [STORAGE_KEY]: sanitize(s) });
}

/** ultimo chat guardado, o null si no hay o no es valido */
export function lastChat(raw: unknown): string | null {
  return isClaudeUrl(raw) && !isAuthPage(raw) ? raw : null;
}

export interface Pending {
  /** texto seleccionado */
  q: string;
  /** ventana cuyo panel debe atenderla */
  w: number;
  /** marca de tiempo: las pendientes de mas de un minuto se descartan */
  t: number;
}

export function isPending(v: unknown): v is Pending {
  const p = v as Pending | null;
  return (
    !!p &&
    typeof p.q === 'string' &&
    p.q.length > 0 &&
    p.q.length <= MAX_QUERY &&
    typeof p.w === 'number' &&
    typeof p.t === 'number' &&
    Date.now() - p.t < 60_000
  );
}
