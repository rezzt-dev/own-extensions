// unico modulo con datos de claude.ai: origen, rutas y mensajes entre el panel y su marco
// rutas comprobadas el 2026-12-16 sin sesion (/new y /login); ?q= sin probar (TODO(owner), ver README)

export const ORIGIN = 'https://claude.ai';
export const HOST_PATTERN = `${ORIGIN}/*`;
export const NEW_CHAT = `${ORIGIN}/new`;

/** longitud maxima del texto que se pasa en la url de una pregunta nueva */
export const MAX_QUERY = 2000;

/** true si url es una pagina de claude.ai que el panel puede cargar o abrir en una pestaña */
export function isClaudeUrl(url: unknown): url is string {
  if (typeof url !== 'string' || url.length > 4096) return false;
  try {
    return new URL(url).origin === ORIGIN;
  } catch {
    return false;
  }
}

/** paginas de inicio y cierre de sesion: no se guardan como ultimo chat */
export function isAuthPage(url: string): boolean {
  return /^\/(login|logout|magic-link|sso)(\/|$)/.test(new URL(url).pathname);
}

/** chat nuevo con el texto ya escrito */
export function askUrl(text: string): string {
  return `${NEW_CHAT}?q=${encodeURIComponent(text.trim().slice(0, MAX_QUERY))}`;
}

/** mensajes por postMessage entre sidebar.html y frame.js (dentro del marco de claude.ai) */
export const MSG_URL = 'csb:url';
export const MSG_PING = 'csb:ping';
/** color de fondo de claude.ai, para que la barra del panel se funda con la pagina */
export const MSG_BG = 'csb:bg';

export interface UrlMessage {
  type: typeof MSG_URL;
  url: string;
}

export interface BgMessage {
  type: typeof MSG_BG;
  bg: string;
}

/** solo colores rgb()/rgba() como los que devuelve getComputedStyle: nada mas llega a una variable css */
export function isCssColor(value: unknown): value is string {
  return typeof value === 'string' && value.length < 64 && /^rgba?\([\d.,\s/%]+\)$/.test(value);
}
