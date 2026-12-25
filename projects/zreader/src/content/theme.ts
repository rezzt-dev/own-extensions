import type { Settings } from '../shared/settings';
import { formatColor, hslToRgb, luminance, mix, parseColor, rgbToHsl, type HSLA, type RGBA } from './color';
import { siteCompatCss } from './site-compat';

export type Kind = 'bg' | 'fg' | 'bd';

const WHITE: RGBA = { r: 255, g: 255, b: 255, a: 1 };
const BLACK: RGBA = { r: 0, g: 0, b: 0, a: 1 };

// recorridos de luminosidad: cuanto se aleja cada tipo de color del polo de la paleta
const BG_SPAN = 0.3;
const FG_SPAN = 0.22;
const MIN_CONTRAST = 4.5;
const BD_BASE = 0.05;
const BD_SPAN = 0.22;
/** opacidad maxima de un color claro para tratarlo como velo y no como superficie */
export const VEIL_ALPHA = 0.35;

/**
 * Convierte colores pensados para un fondo claro en su equivalente oscuro.
 * Fondos: el blanco pasa a ser el fondo elegido y los tonos oscuros se conservan.
 * Textos: tanto el negro como el blanco convergen en el color de texto elegido.
 * Los grises adoptan el matiz de la paleta; los colores conservan su matiz.
 */
export class Palette {
  readonly bg: RGBA;
  readonly fg: RGBA;
  private readonly bgHsl: HSLA;
  private readonly fgHsl: HSLA;
  private readonly bgLum: number;
  private readonly fgLum: number;

  constructor(background: string, text: string) {
    this.bg = parseColor(background) ?? BLACK;
    this.fg = parseColor(text) ?? WHITE;
    this.bgHsl = rgbToHsl(this.bg);
    this.fgHsl = rgbToHsl(this.fg);
    this.bgLum = luminance(this.bg);
    this.fgLum = luminance(this.fg);
  }

  map(c: RGBA, kind: Kind): RGBA {
    const { h, s, l, a } = rgbToHsl(c);
    const Lb = this.bgHsl.l;
    const Lt = this.fgHsl.l;
    // croma real del color: un beige muy claro tiene saturacion alta pero casi no tiene color
    const chroma = s * (1 - Math.abs(2 * l - 1));
    const grey = chroma < 0.06 || s < 0.12;
    let nl: number;
    let ref: HSLA;
    if (kind === 'fg') {
      nl = l < 0.5 ? Lt - l * 2 * FG_SPAN : Lt - (1 - l) * 2 * FG_SPAN;
      ref = this.fgHsl;
    } else if (kind === 'bd') {
      nl = Lb + BD_BASE + (l > 0.5 ? 1 - l : l) * 2 * BD_SPAN;
      ref = this.bgHsl;
    } else {
      nl = l > 0.5 ? Lb + (1 - l) * 2 * BG_SPAN : l * 2 * (Lb + BG_SPAN);
      ref = this.bgHsl;
    }
    if (grey) return hslToRgb({ h: ref.h, s: ref.s, l: nl, a });
    // en fondos y bordes se conserva el croma original para que los pastel no se vuelvan chillones
    const sat = kind === 'fg' ? s : Math.min(0.8, chroma / Math.max(0.05, 1 - Math.abs(2 * nl - 1)));
    let out = hslToRgb({ h, s: sat, l: nl, a });
    // la luminosidad hsl no refleja el brillo percibido (un azul puro parece mas oscuro):
    // se corrige hasta alcanzar un contraste legible con el fondo o el texto de la paleta
    if (kind === 'fg') {
      while (contrast(out, this.bgLum) < MIN_CONTRAST && nl < 0.97) out = hslToRgb({ h, s: sat, l: (nl += 0.03), a });
    } else if (kind === 'bg') {
      while (contrast(out, this.fgLum) < MIN_CONTRAST && nl > 0.03) out = hslToRgb({ h, s: sat, l: (nl -= 0.03), a });
    }
    return out;
  }

  css(c: RGBA, kind: Kind): string {
    return formatColor(this.map(c, kind));
  }

  /**
   * Velos: grises claros muy translucidos (#fff3) que las webs oscuras usan para separadores, lineas
   * y estados hover. No son superficies claras sino una forma de aclarar lo que hay debajo; si se
   * oscurecen como un fondo blanco, desaparecen. Se tiñen con el color de texto y conservan su alfa.
   */
  veil(c: RGBA): string | null {
    if (c.a <= 0 || c.a > VEIL_ALPHA) return null;
    const { l } = rgbToHsl(c);
    const chroma = (Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b)) / 255;
    return l > 0.7 && chroma < 0.06 ? this.css(c, 'fg') : null;
  }
}

function contrast(c: RGBA, lum: number): number {
  const l = luminance(c);
  return l > lum ? (l + 0.05) / (lum + 0.05) : (lum + 0.05) / (l + 0.05);
}

const q = (font: string) => `"${font}"`;

/**
 * Capa propia para los estilos base, la reserva y el bloqueo de carga.
 * Se declara antes que cualquier capa de la pagina, asi que es la de menor prioridad:
 * - sus reglas normales pierden contra todo el css de la pagina, este o no en capas
 *   (tailwind v4 y otros marcos meten sus reseteos en @layer, y una regla sin capa les ganaria siempre)
 * - sus reglas !important ganan a todas las de la pagina, porque con !important el orden de capas se invierte
 */
export const LAYER = 'zreader';
const layered = (css: string) => (css ? `@layer ${LAYER}{${css}}` : '');

let order: HTMLStyleElement | null = null;

/** Mantiene la declaracion de la capa como primer elemento de <html>, por delante de las hojas de la pagina. */
export function ensureLayerOrder(): void {
  const de = document.documentElement;
  if (!de) return;
  if (!order) {
    order = document.createElement('style');
    order.setAttribute('data-zr', 'layer');
    order.textContent = `@layer ${LAYER};`;
  }
  if (de.firstElementChild !== order) de.prepend(order);
}

export function dropLayerOrder(): void {
  order?.remove();
}

export function fontCss(s: Settings): string | null {
  return s.fontEnabled && s.fontFamily ? q(s.fontFamily) : null;
}

// texto legible sobre un color arbitrario (para la seleccion personalizada)
function onColor(c: RGBA, p: Palette): string {
  return formatColor(luminance(c) > 0.4 ? p.bg : p.fg);
}

// zonas que conservan su texto original: codigo, campos editables e iconos por ligadura
// (material icons usa palabras como "home" que dejan de funcionar en mayusculas)
const CASE_KEEP =
  'pre,code,kbd,samp,var,input,textarea,[contenteditable]:not([contenteditable="false"]),' +
  'i,.fa,[class*="icon" i],[class*="material-symbols"],[class*="glyph" i],[class*="emoji" i]';

/** Fuerza minusculas o mayusculas en toda la pagina por encima de las reglas del sitio. */
function textCaseCss(mode: 'lowercase' | 'uppercase'): string {
  return `*{text-transform:${mode}!important}:is(${CASE_KEEP}),:is(${CASE_KEEP}) *{text-transform:none!important}`;
}

// imagenes <img> usadas como fondo de pagina (fondo.png, background.jpg, bg-body.svg...):
// se invierten para que un fondo claro pase a oscuro sin perder su dibujo
const BACKDROP_IMG = ['fondo', 'background', 'wallpaper', 'backdrop', '/bg.', '/bg-', '/bg_', '-bg.', '_bg.']
  .map((k) => `[src*="${k}" i]`)
  .join(',');

/** Estilos base de baja prioridad: el resto de reglas de la pagina se superponen. */
export function buildBase(s: Settings, p: Palette, host = ''): string {
  const font = fontCss(s);
  const out: string[] = [];
  if (s.colorsEnabled) {
    out.push(...colorBase(s, p));
    const compat = siteCompatCss(host);
    if (compat) out.push(compat);
  }
  if (font) out.push(`:where(html){font-family:${font}}`);
  if (font && s.styleControls) out.push(`:where(input,textarea,select,button){font-family:inherit}`);
  if (s.textStroke > 0) out.push(`:root{-webkit-text-stroke-width:${s.textStroke}px}`);
  if (s.textCase !== 'none') out.push(textCaseCss(s.textCase === 'lower' ? 'lowercase' : 'uppercase'));
  return layered(out.join('\n'));
}

/** Parte de los estilos base que depende del tema oscuro. */
function colorBase(s: Settings, p: Palette): string[] {
  const bg = formatColor(p.bg);
  const fg = formatColor(p.fg);
  const out: string[] = [
    ':root{color-scheme:dark!important}',
    `:where(html){background-color:${bg};color:${fg}}`,
    `:where(a:link){color:${p.css({ r: 0, g: 0, b: 238, a: 1 }, 'fg')}}`,
    `:where(a:visited){color:${p.css({ r: 85, g: 26, b: 139, a: 1 }, 'fg')}}`,
  ];
  if (s.hideBackdrops) out.push(`img:is(${BACKDROP_IMG}){filter:invert(1) hue-rotate(180deg)!important}`);
  if (s.styleControls) {
    const ctrl = p.css({ r: 240, g: 240, b: 240, a: 1 }, 'bg');
    const border = p.css({ r: 118, g: 118, b: 118, a: 1 }, 'bd');
    const hint = formatColor(mix(p.fg, p.bg, 0.45));
    out.push(
      `:where(input,textarea,select,button,dialog){background-color:${ctrl};color:${fg};border-color:${border}}`,
      `:where(input,textarea)::placeholder{color:${hint}}`,
    );
  }
  if (s.selectionMode === 'custom') {
    const c = parseColor(s.selection) ?? p.fg;
    out.push(`::selection{background-color:${formatColor(c)}!important;color:${onColor(c, p)}!important}`);
  } else {
    out.push(`::selection{background-color:${formatColor(mix(p.bg, p.fg, 0.35))};color:${fg}}`);
  }
  if (s.scrollbarMode !== 'native') {
    const thumb = s.scrollbarMode === 'custom' ? (parseColor(s.scrollbar) ?? p.fg) : mix(p.bg, p.fg, 0.28);
    const track = mix(p.bg, BLACK, 0.15);
    out.push(`*{scrollbar-color:${formatColor(thumb)} ${formatColor(track)}!important}`);
  }
  return out;
}

/** Estilo provisional que evita el destello blanco mientras se procesan las hojas. */
export function buildFallback(background: string): string {
  return layered(`html,body{background-color:${background}!important}html{color-scheme:dark!important}`);
}

/** Paleta forzada en toda la pagina mientras se descargan hojas externas al cargar. */
export function buildHold(p: Palette): string {
  const bg = formatColor(p.bg);
  const fg = formatColor(p.fg);
  const bd = p.css({ r: 221, g: 221, b: 221, a: 1 }, 'bd');
  return layered(
    `html,body{background-color:${bg}!important}body :not(img,picture,video,canvas,iframe,svg,svg *){background-color:transparent!important;color:${fg}!important;border-color:${bd}!important}`,
  );
}
