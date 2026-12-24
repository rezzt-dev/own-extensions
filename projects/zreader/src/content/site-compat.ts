// Selectores y reglas de compatibilidad para webs de terceros aislados por sitio.
// Ultima comprobacion: 2026-12-24 contra la estructura y el CSS servidos por www.twitch.tv
// y la arquitectura de iframes de extensiones de Twitch (*.ext-twitch.tv).

const TWITCH_RE = /(?:^|\.)twitch\.tv$/i;
const TWITCH_EXT_RE = /(?:^|\.)ext-twitch\.tv$/i;

function hostnameOf(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return '';
  }
}

/**
 * Indica si un documento es un iframe de superposicion transparente (como las extensiones
 * de Twitch que se colocan encima del reproductor). Inyectar fallback, color-scheme: dark
 * o background-color en estos marcos convierte la capa transparente en un rectangulo opaco
 * negro o gris que tapa el video.
 */
export function isTransparentOverlayFrame(isSubframe: boolean, hosts: readonly string[], referrer: string): boolean {
  if (!isSubframe) return false;
  if (hosts.some((h) => TWITCH_EXT_RE.test(h))) return true;
  if (referrer && TWITCH_EXT_RE.test(hostnameOf(referrer))) return true;
  return false;
}

/**
 * Reglas de compatibilidad que se añaden dentro de @layer zreader (con !important para
 * prevalecer sobre estilos propios o del navegador) segun el dominio actual.
 */
export function siteCompatCss(host: string): string {
  const h = host.toLowerCase();
  if (!TWITCH_RE.test(h)) return '';
  // Los iframes de extensiones de Twitch superpuestos al reproductor se ven negros o grises
  // si el documento padre les impone color-scheme: dark o un fondo opaco.
  return (
    'iframe[src*="ext-twitch.tv" i],' +
    '.extensions-video-overlay-size-container iframe,' +
    '.video-player__overlay iframe,' +
    '.video-player iframe[allowtransparency]' +
    '{background:transparent!important;background-color:transparent!important;color-scheme:normal!important}'
  );
}
