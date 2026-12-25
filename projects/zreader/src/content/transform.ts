import { formatColor, hslToRgb, parseColor, rgbToHsl } from './color';
import { VEIL_ALPHA, type Kind, type Palette } from './theme';

type PropKind = Kind | 'font';

/** Contexto compartido durante el procesado de una hoja o de un estilo en linea. */
export interface Ctx {
  palette: Palette;
  /** adapta los colores; si es false solo se aplica la fuente */
  colors: boolean;
  font: string | null;
  /** familias de iconos detectadas en @font-face (en minusculas) */
  icons: Set<string>;
  /** url base para resolver url() relativas de la hoja en curso */
  base: string;
  /** quita las imagenes de fondo de pagina (fondo.png, background.jpg...) */
  backdrops: boolean;
  /** fuerza !important (estilos en linea, hojas adoptadas y shadow dom) */
  important: boolean;
  /** se activa al encontrar alguna declaracion relevante */
  touched: boolean;
  /** devuelve el texto de una hoja externa, null si fallo o undefined si esta pendiente */
  fetchText(url: string): string | null | undefined;
  cache: Map<string, string>;
}

const PROPS: Record<string, PropKind> = {
  'background-color': 'bg',
  'background-image': 'bg',
  'box-shadow': 'bg',
  'text-shadow': 'bg',
  color: 'fg',
  fill: 'fg',
  stroke: 'fg',
  'caret-color': 'fg',
  '-webkit-text-fill-color': 'fg',
  '-webkit-text-stroke-color': 'fg',
  'text-decoration-color': 'fg',
  'text-emphasis-color': 'fg',
  'border-top-color': 'bd',
  'border-right-color': 'bd',
  'border-bottom-color': 'bd',
  'border-left-color': 'bd',
  'border-block-start-color': 'bd',
  'border-block-end-color': 'bd',
  'border-inline-start-color': 'bd',
  'border-inline-end-color': 'bd',
  'outline-color': 'bd',
  'column-rule-color': 'bd',
  'font-family': 'font',
};

// atajos que pueden aparecer al serializar (cssText usa el atajo siempre que puede)
const SHORTHANDS: Record<string, PropKind> = {
  background: 'bg',
  border: 'bd',
  'border-color': 'bd',
  'border-top': 'bd',
  'border-right': 'bd',
  'border-bottom': 'bd',
  'border-left': 'bd',
  'border-block': 'bd',
  'border-block-color': 'bd',
  'border-block-start': 'bd',
  'border-block-end': 'bd',
  'border-inline': 'bd',
  'border-inline-color': 'bd',
  'border-inline-start': 'bd',
  'border-inline-end': 'bd',
  outline: 'bd',
  'column-rule': 'bd',
  'text-decoration': 'fg',
  'text-emphasis': 'fg',
  font: 'font',
};
// filtro rapido: una regla sin ninguno de estos fragmentos no puede tener nada que adaptar
const RELEVANT_RE = /colou?r|background|border|shadow|fill|stroke|outline|font|--|column-rule|text-decoration|text-emphasis/;

// filtro equivalente cuando solo se cambia la fuente
const FONT_RE = /font/;

const KINDS: Kind[] = ['bg', 'fg', 'bd'];
const KEYWORD_RE = /^\s*(inherit|initial|unset|revert|revert-layer|transparent|currentcolor|none|auto)\s*$/i;
const TOKEN_RE =
  /url\((?:"[^"]*"|'[^']*'|[^)])*\)|"[^"]*"|'[^']*'|#[0-9a-f]{3,8}(?![\w-])|(?:rgba?|hsla?)\([^()]*\)|(?<![\w#-])[a-z]+(?![\w(-])/gi;
const RGB_TRIPLE = /^\s*(\d{1,3}(?:\.\d+)?)(\s*,\s*|\s+)(\d{1,3}(?:\.\d+)?)\2(\d{1,3}(?:\.\d+)?)\s*$/;
const HSL_TRIPLE = /^\s*(-?[\d.]+)(deg)?(\s*,\s*|\s+)([\d.]+)%\3([\d.]+)%\s*$/;

export const ICON_RE =
  /icon|awesome|glyph|material|symbol|emoji|dashicon|codicon|octicon|feather|remixicon|lucide|tabler|phosphor|boxicon|fontello|icomoon|entypo|typicons|themify|eicons|fontisto|bootstrap-icons|devicons|unicons|\bfa\b|^fa[-\s]/i;
const MONO_RE = /mono|code|consol|courier|menlo|monaco|hack\b|iosevka|cascadia|inconsolata/i;

function absolutize(token: string, base: string): string {
  const inner = token.slice(4, -1).trim().replace(/^["']|["']$/g, '');
  if (!inner || /^(data:|#|[a-z][\w+.-]*:)/i.test(inner)) return token;
  try {
    return `url("${new URL(inner, base).href.replace(/"/g, '%22')}")`;
  } catch {
    return token;
  }
}

// nombres de archivo o carpeta que delatan una imagen decorativa de fondo de pagina:
// fondo.png, background.jpg, bg-body.svg, /backgroundimage/..., wallpaper_2.webp...
const BACKDROP_RE =
  /(?:^|[/_.\-\s])(?:fondos?|backgrounds?|background-?images?|bgs?|bg-?images?|backdrops?|wallpapers?)(?=$|[/_.\-\s\d])/i;

/** Indica si una url() (ya absoluta o relativa) apunta a una imagen de fondo de pagina. */
function isBackdrop(token: string, base: string): boolean {
  const inner = token.slice(4, -1).trim().replace(/^["']|["']$/g, '');
  if (!inner || /^(data:|#)/i.test(inner)) return false;
  let path: string;
  try {
    path = new URL(inner, base).pathname;
  } catch {
    path = inner.split(/[?#]/)[0];
  }
  try {
    path = decodeURIComponent(path);
  } catch {
    /* se usa la ruta tal cual */
  }
  return BACKDROP_RE.test(path);
}

/** var(--x) pasa a var(--zr<tipo>--x, var(--x)): usa la version adaptada si existe. */
function rewriteVars(v: string, kind: Kind): string {
  let out = '';
  let i = 0;
  for (;;) {
    const j = v.indexOf('var(', i);
    if (j < 0) return out + v.slice(i);
    out += v.slice(i, j);
    let depth = 0;
    let k = j + 3;
    for (; k < v.length; k++) {
      const ch = v.charCodeAt(k);
      if (ch === 40) depth++;
      else if (ch === 41 && --depth === 0) break;
    }
    if (k >= v.length) return out + v.slice(j);
    const inner = v.slice(j + 4, k);
    const comma = inner.indexOf(',');
    const name = (comma < 0 ? inner : inner.slice(0, comma)).trim();
    if (!name.startsWith('--')) out += v.slice(j, k + 1);
    else {
      const fb = comma < 0 ? '' : `,${rewriteVars(inner.slice(comma + 1), kind)}`;
      out += `var(--zr${kind}${name},var(${name}${fb}))`;
    }
    i = k + 1;
  }
}

// color-mix(in oklab, var(--x-white) 10%, transparent): asi compila tailwind v4 border-white/10
const WHITE_MIX_RE = /(color-mix\(\s*in [\w -]+,\s*)(var\(\s*--[\w-]*white\s*\)|white|#fff(?:fff)?)(\s+([\d.]+)%\s*,\s*transparent\s*\))/gi;
// una variable solo se trata como velo si contiene un unico color, no una sombra o un degradado
const LONE_COLOR_RE = /^\s*(?:#[0-9a-f]{3,8}|(?:rgba?|hsla?)\([^()]*\)|color-mix\((?:[^()]|\([^()]*\))*\))\s*$/i;

/** Adapta los colores de un valor. Con `veils`, los blancos translucidos aclaran en vez de oscurecer. */
export function transformValue(value: string, kind: Kind, ctx: Ctx, veils = false): string {
  if (KEYWORD_RE.test(value)) return value;
  const hasUrl = value.includes('url(');
  veils = veils && kind !== 'fg' && !value.includes('gradient(');
  const key = `${kind}${veils ? '+' : ''}${hasUrl ? ctx.base : ''}\u0000${value}`;
  const hit = ctx.cache.get(key);
  if (hit !== undefined) return hit;
  // los velos se resuelven antes y se apartan para que no se vuelvan a adaptar como fondo o borde
  const mixes: string[] = [];
  let out = value;
  if (veils && value.includes('color-mix(')) {
    out = value.replace(WHITE_MIX_RE, (m, head: string, color: string, tail: string, pct: string) => {
      if (+pct > VEIL_ALPHA * 100) return m;
      mixes.push(head + transformValue(color, 'fg', ctx) + tail);
      return `\u0001${mixes.length - 1}\u0001`;
    });
  }
  if (out.includes('var(')) out = rewriteVars(out, kind);
  out = out.replace(TOKEN_RE, (m) => {
    const c0 = m.charCodeAt(0);
    if (c0 === 34 || c0 === 39) return m;
    if ((c0 === 117 || c0 === 85) && m.length > 4 && m[3] === '(') {
      // los fondos claros pensados para el tema original se quitan: queda el color adaptado
      if (kind === 'bg' && ctx.backdrops && isBackdrop(m, ctx.base)) return 'none';
      return absolutize(m, ctx.base);
    }
    const c = parseColor(m);
    if (!c) return m;
    return (veils && ctx.palette.veil(c)) || ctx.palette.css(c, kind);
  });
  if (mixes.length) out = out.replace(/\u0001(\d+)\u0001/g, (_, i: string) => mixes[+i]);
  if (ctx.cache.size > 20000) ctx.cache.clear();
  ctx.cache.set(key, out);
  return out;
}

// fuentes que solo cubren emojis: muchas webs las ponen delante de la fuente real del texto
const EMOJI_FONT_RE = /emoji/i;
const GENERIC_FONTS = new Set([
  'serif', 'sans-serif', 'system-ui', 'ui-sans-serif', 'ui-serif', 'ui-rounded', 'cursive', 'fantasy', 'math', 'fangsong',
  '-apple-system', 'blinkmacsystemfont',
]);

/**
 * Familias de una lista de fuentes, en minusculas y sin comillas.
 * var(--x, a, b) se sustituye por su respaldo; sin respaldo queda el nombre de la variable.
 */
function families(value: string, out: string[] = [], depth = 0): string[] {
  let start = 0;
  let level = 0;
  const push = (part: string) => {
    const t = part.trim();
    const m = /^var\(\s*(--[\w-]+)\s*(?:,([\s\S]*))?\)$/i.exec(t);
    if (m && depth < 8) {
      if (m[2]?.trim()) families(m[2], out, depth + 1);
      else out.push(m[1].toLowerCase());
    } else if (t) out.push(t.replace(/^["']|["']$/g, '').toLowerCase());
  };
  for (let i = 0; i < value.length; i++) {
    const c = value.charCodeAt(i);
    if (c === 40) level++;
    else if (c === 41) level--;
    else if (c === 44 && level === 0) {
      push(value.slice(start, i));
      start = i + 1;
    }
  }
  push(value.slice(start));
  return out;
}

/**
 * Indica si una lista de fuentes es de iconos, emojis o monoespaciada y no debe cambiarse.
 * Se mira la primera familia real: las fuentes de emojis del principio son solo una capa
 * por encima del texto (body{font-family:"XEmojiOverrides",Chirp,...} en x/twitter).
 */
export function isProtectedFont(value: string, icons: Set<string>): boolean {
  const list = families(value);
  let i = 0;
  while (i < list.length && EMOJI_FONT_RE.test(list[i])) i++;
  const first = list[i];
  // lista solo de emojis (con un generico de respaldo como mucho): es una fuente de emojis
  if (!first || (i > 0 && GENERIC_FONTS.has(first))) return true;
  return ICON_RE.test(first) || MONO_RE.test(first) || icons.has(first) || first === 'monospace';
}

function fontValue(value: string, ctx: Ctx): string {
  if (!ctx.font || KEYWORD_RE.test(value) || isProtectedFont(value, ctx.icons)) return value;
  return `${ctx.font},${value}`;
}

// --x: 255 255 255  /  --x: 210 40% 98%  (patron habitual con rgb(var(--x)) o hsl(var(--x)))
function tripleVariants(value: string, ctx: Ctx, imp: string, name: string): string | null {
  let m = RGB_TRIPLE.exec(value);
  if (m) {
    const c = { r: +m[1], g: +m[3], b: +m[4], a: 1 };
    if (c.r > 255 || c.g > 255 || c.b > 255) return null;
    const sep = m[2].includes(',') ? ',' : ' ';
    return KINDS.map((k) => {
      const o = ctx.palette.map(c, k);
      return `--zr${k}${name}:${[o.r, o.g, o.b].map(Math.round).join(sep)}${imp};`;
    }).join('');
  }
  m = HSL_TRIPLE.exec(value);
  if (m) {
    const c = hslToRgb({ h: +m[1], s: +m[4] / 100, l: +m[5] / 100, a: 1 });
    const sep = m[3].includes(',') ? ',' : ' ';
    return KINDS.map((k) => {
      const o = rgbToHsl(ctx.palette.map(c, k));
      return `--zr${k}${name}:${Math.round(o.h * 10) / 10}${sep}${Math.round(o.s * 1000) / 10}%${sep}${Math.round(o.l * 1000) / 10}%${imp};`;
    }).join('');
  }
  return null;
}

function customProp(name: string, value: string, imp: string, ctx: Ctx): string {
  if (!value || !/[#(a-z]/i.test(value)) return tripleVariants(value, ctx, imp, name) ?? '';
  let out = '';
  let changed = value.includes('var(');
  const veils = LONE_COLOR_RE.test(value);
  for (const k of KINDS) {
    const t = transformValue(value, k, ctx, veils);
    if (t !== value) changed = true;
    out += `--zr${k}${name}:${t}${imp};`;
  }
  return changed ? out : (tripleVariants(value, ctx, imp, name) ?? '');
}

function splitDecls(body: string, each: (decl: string) => void): void {
  if (body.indexOf('"') < 0 && body.indexOf("'") < 0) {
    for (const d of body.split(';')) each(d);
    return;
  }
  let depth = 0;
  let quote = 0;
  let start = 0;
  for (let i = 0; i < body.length; i++) {
    const c = body.charCodeAt(i);
    if (quote) {
      if (c === 92) i++;
      else if (c === quote) quote = 0;
    } else if (c === 34 || c === 39) quote = c;
    else if (c === 40) depth++;
    else if (c === 41) depth--;
    else if (c === 59 && depth === 0) {
      each(body.slice(start, i));
      start = i + 1;
    }
  }
  each(body.slice(start));
}

const IMPORTANT_RE = /!\s*important\s*$/i;
const FONT_SIZE_RE =
  /(?:^|\s)(?:[+-]?[\d.]+(?:px|em|rem|pt|pc|%|ex|ch|vw|vh|vmin|vmax|cm|mm|in|q|lh|rlh|svh|lvh|dvh|cqw|cqh)|xx-small|x-small|small|medium|large|x-large|xx-large|xxx-large|smaller|larger|math)(?:\s*\/\s*[^\s,]+)?\s+(\S.*)$/i;

/** Familia de un atajo `font` escrito a mano (14px/1.5 Inter, sans-serif). */
export function familyFromShorthand(value: string): string | null {
  if (value.includes('var(')) return null;
  return FONT_SIZE_RE.exec(value)?.[1] ?? null;
}

/**
 * Adapta una declaracion `prop: valor`. Devuelve '' si no afecta a colores ni fuentes.
 * Se copian incluso las que no cambian (inherit, transparent...) para respetar la cascada.
 * Con `all` (fotogramas clave) se copian tambien el resto de propiedades.
 */
function declOut(decl: string, ctx: Ctx, familyOf: (shorthand: string) => string | null, all: boolean): string {
  const colon = decl.indexOf(':');
  if (colon < 0) return '';
  let prop = decl.slice(0, colon).trim();
  let value = decl.slice(colon + 1).trim();
  if (!prop || !value) return '';
  let imp = '';
  const m = IMPORTANT_RE.exec(value);
  if (m) {
    value = value.slice(0, m.index).trimEnd();
    imp = '!important';
  }
  if (all) imp = '';
  else if (ctx.important) imp = '!important';
  if (prop.charCodeAt(0) === 45 && prop.charCodeAt(1) === 45) {
    if (!ctx.colors) return all ? `${prop}:${value};` : '';
    const d = customProp(prop, value, imp, ctx);
    if (d) ctx.touched = true;
    return all ? `${d}${prop}:${value};` : d;
  }
  prop = prop.toLowerCase();
  const kind = PROPS[prop] ?? SHORTHANDS[prop];
  if (!kind || (kind === 'font' ? !ctx.font : !ctx.colors)) return all ? `${prop}:${value};` : '';
  ctx.touched = true;
  if (kind !== 'font') return `${prop}:${transformValue(value, kind, ctx, !prop.endsWith('shadow'))}${imp};`;
  if (prop === 'font-family') return `font-family:${fontValue(value, ctx)}${imp};`;
  if (all) return `font:${value};`;
  // atajo font: solo se adapta la familia
  const fam = familyOf(value);
  return fam ? `font-family:${fontValue(fam, ctx)}${imp};` : '';
}

/** Adapta un bloque de declaraciones serializado por el navegador. */
export function processDecls(body: string, ctx: Ctx, style: () => CSSStyleDeclaration, all = false): string {
  if (!all && !(ctx.colors ? RELEVANT_RE : FONT_RE).test(body)) return '';
  let out = '';
  const familyOf = () => style().getPropertyValue('font-family') || null;
  splitDecls(body, (decl) => {
    out += declOut(decl, ctx, familyOf, all);
  });
  return out;
}

export function processStyle(style: CSSStyleDeclaration, ctx: Ctx, all = false): string {
  return processDecls(style.cssText, ctx, () => style, all);
}

const tag = (r: object) => Object.prototype.toString.call(r).slice(8, -1);

function importRules(rule: CSSImportRule, ctx: Ctx, depth: number): string {
  let href: string;
  try {
    href = new URL(rule.href, ctx.base).href;
  } catch {
    return '';
  }
  let rules: CSSRuleList | null = null;
  try {
    rules = rule.styleSheet?.cssRules ?? null;
  } catch {
    rules = null;
  }
  let inner: string;
  const prevBase = ctx.base;
  ctx.base = href;
  if (rules) inner = processRules(rules, ctx, depth + 1);
  else {
    const text = ctx.fetchText(href);
    inner = text ? processText(text, ctx, depth + 1) : '';
  }
  ctx.base = prevBase;
  if (!inner) return '';
  const media = rule.media?.mediaText;
  if (media && media !== 'all') inner = `@media ${media}{${inner}}`;
  const supports = (rule as CSSImportRule & { supportsText?: string | null }).supportsText;
  if (supports) inner = `@supports ${supports}{${inner}}`;
  const layer = (rule as CSSImportRule & { layerName?: string | null }).layerName;
  if (layer != null) inner = `@layer ${layer}{${inner}}`;
  return inner;
}

function keyframes(rule: CSSKeyframesRule, ctx: Ctx): string {
  const was = ctx.touched;
  ctx.touched = false;
  let inner = '';
  for (let i = 0; i < rule.cssRules.length; i++) {
    const kf = rule.cssRules[i] as CSSKeyframeRule;
    inner += `${kf.keyText}{${processStyle(kf.style, ctx, true)}}`;
  }
  const hit = ctx.touched;
  ctx.touched = was || hit;
  return hit ? `@keyframes ${CSS.escape(rule.name)}{${inner}}` : '';
}

function fontFace(rule: CSSFontFaceRule, ctx: Ctx): void {
  const st = rule.style;
  const fam = st.getPropertyValue('font-family').trim().replace(/^["']|["']$/g, '').toLowerCase();
  if (!fam || ctx.icons.has(fam)) return;
  const range = st.getPropertyValue('unicode-range');
  if (ICON_RE.test(fam) || /u\+(e[0-9a-f]{3}|f[0-8][0-9a-f]{2})/i.test(range)) ctx.icons.add(fam);
}

/** Recorre una lista de reglas y devuelve el css de sustitucion. */
export function processRules(rules: CSSRuleList, ctx: Ctx, depth = 0): string {
  if (depth > 8) return '';
  let out = '';
  const n = rules.length;
  for (let i = 0; i < n; i++) {
    const r = rules[i];
    switch (r.type === 1 ? 'CSSStyleRule' : tag(r)) {
      case 'CSSStyleRule': {
        const sr = r as CSSStyleRule;
        const text = sr.cssText;
        const open = text.indexOf('{');
        const body = text.slice(open + 1, text.lastIndexOf('}'));
        if (body.indexOf('{') < 0) {
          // caso habitual: regla sin anidamiento, todo sale del texto serializado
          const d = processDecls(body, ctx, () => sr.style);
          if (d) out += `${text.slice(0, open).trim()}{${d}}`;
        } else {
          const d = processStyle(sr.style, ctx);
          const nested = sr.cssRules?.length ? processRules(sr.cssRules, ctx, depth + 1) : '';
          if (d || nested) out += `${sr.selectorText}{${d}${nested}}`;
        }
        break;
      }
      case 'CSSNestedDeclarations':
        out += processStyle((r as CSSRule & { style: CSSStyleDeclaration }).style, ctx);
        break;
      case 'CSSMediaRule':
        out += group(`@media ${(r as CSSMediaRule).media.mediaText}`, r as CSSGroupingRule, ctx, depth);
        break;
      case 'CSSSupportsRule':
        out += group(`@supports ${(r as CSSSupportsRule).conditionText}`, r as CSSGroupingRule, ctx, depth);
        break;
      case 'CSSContainerRule':
        out += group(`@container ${(r as CSSConditionRule).conditionText}`, r as CSSGroupingRule, ctx, depth);
        break;
      case 'CSSLayerBlockRule':
        out += group(`@layer ${(r as CSSLayerBlockRule).name}`, r as CSSGroupingRule, ctx, depth);
        break;
      case 'CSSImportRule':
        out += importRules(r as CSSImportRule, ctx, depth);
        break;
      case 'CSSKeyframesRule':
        out += keyframes(r as CSSKeyframesRule, ctx);
        break;
      case 'CSSFontFaceRule':
        fontFace(r as CSSFontFaceRule, ctx);
        break;
      default: {
        const gr = r as CSSGroupingRule;
        if (gr.cssRules && 'insertRule' in gr && !tag(r).startsWith('CSSKeyframe')) {
          const text = r.cssText;
          out += group(text.slice(0, text.indexOf('{')).trim(), gr, ctx, depth);
        }
      }
    }
  }
  return out;
}

function group(prelude: string, rule: CSSGroupingRule, ctx: Ctx, depth: number): string {
  const inner = processRules(rule.cssRules, ctx, depth + 1);
  return inner ? `${prelude}{${inner}}` : '';
}

/** Regla para atributos de presentacion (fill de svg, bgcolor, font color...). */
export function attrColor(value: string, kind: Kind, ctx: Ctx, iconOnly: boolean): string | null {
  if (!ctx.colors) return null;
  const c = parseColor(value);
  if (!c) return null;
  if (iconOnly) {
    const { s, l } = rgbToHsl(c);
    if (s > 0.25 && l > 0.1 && l < 0.9) return null;
  }
  return formatColor(ctx.palette.map(c, kind));
}

// ---------- parser de texto css ----------
// Recorre el texto original de una hoja (externa o <style>) sin pasar por el CSSOM,
// que es mucho mas lento de consultar desde el mundo aislado de la extension.

const GROUP_AT = new Set(['media', 'supports', 'layer', 'container', 'scope', 'document', '-moz-document', 'starting-style']);

function stripComments(s: string): string {
  if (s.indexOf('/*') < 0) return s;
  let out = '';
  let last = 0;
  let quote = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (quote) {
      if (c === 92) i++;
      else if (c === quote) quote = 0;
    } else if (c === 34 || c === 39) quote = c;
    else if (c === 47 && s.charCodeAt(i + 1) === 42) {
      const end = s.indexOf('*/', i + 2);
      out += s.slice(last, i) + ' ';
      i = end < 0 ? s.length : end + 1;
      last = i + 1;
    }
  }
  return out + s.slice(last);
}

function fontFaceText(body: string, ctx: Ctx): void {
  const fam = /font-family\s*:\s*([^;]+)/i.exec(body)?.[1].trim().replace(/^["']|["']$/g, '').toLowerCase();
  if (!fam || ctx.icons.has(fam)) return;
  const range = /unicode-range\s*:\s*([^;]+)/i.exec(body)?.[1] ?? '';
  if (ICON_RE.test(fam) || /u\+(e[0-9a-f]{3}|f[0-8][0-9a-f]{2})/i.test(range)) ctx.icons.add(fam);
}

class TextParser {
  private i = 0;
  private readonly n: number;

  constructor(
    private readonly s: string,
    private readonly ctx: Ctx,
    private readonly depth: number,
  ) {
    this.n = s.length;
  }

  private skipString(q: number): void {
    const s = this.s;
    let i = this.i + 1;
    for (; i < this.n; i++) {
      const c = s.charCodeAt(i);
      if (c === 92) i++;
      else if (c === q || c === 10) break;
    }
    this.i = i + 1;
  }

  private skipParens(): void {
    const s = this.s;
    let depth = 0;
    while (this.i < this.n) {
      const c = s.charCodeAt(this.i);
      if (c === 34 || c === 39) {
        this.skipString(c);
        continue;
      }
      if (c === 92) this.i++;
      else if (c === 40) depth++;
      else if (c === 41 && --depth === 0) {
        this.i++;
        return;
      } else if (c === 123 || c === 125) return; // parentesis sin cerrar: se recupera como el navegador
      this.i++;
    }
  }

  /** Lista de sentencias hasta la llave de cierre (consumida) o el final. */
  list(top: boolean, all: boolean): string {
    const s = this.s;
    let out = '';
    let start = this.i;
    while (this.i < this.n) {
      const c = s.charCodeAt(this.i);
      if (c === 34 || c === 39) this.skipString(c);
      else if (c === 40) this.skipParens();
      else if (c === 92) this.i += 2;
      else if (c === 59) {
        out += this.statement(s.slice(start, this.i), top, all);
        start = ++this.i;
      } else if (c === 123) {
        const prelude = s.slice(start, this.i).trim();
        this.i++;
        out += this.rule(prelude, top, all);
        start = this.i;
      } else if (c === 125) {
        out += this.statement(s.slice(start, this.i), top, all);
        this.i++;
        return out;
      } else this.i++;
    }
    return out + this.statement(s.slice(start, this.n), top, all);
  }

  private statement(text: string, top: boolean, all: boolean): string {
    const t = text.trim();
    if (!t) return '';
    if (!top) return declOut(t, this.ctx, familyFromShorthand, all);
    return /^@import\s/i.test(t) ? this.importText(t) : '';
  }

  private rule(prelude: string, top: boolean, all: boolean): string {
    if (prelude.charCodeAt(0) === 64) {
      const name = /^@([\w-]+)/.exec(prelude)?.[1].toLowerCase() ?? '';
      if (GROUP_AT.has(name)) {
        const inner = this.list(top, false);
        return inner ? `${prelude}{${inner}}` : '';
      }
      if (name.endsWith('keyframes')) {
        const ctx = this.ctx;
        const was = ctx.touched;
        ctx.touched = false;
        const inner = this.list(false, true);
        const hit = ctx.touched;
        ctx.touched = was || hit;
        return hit ? `${prelude}{${inner}}` : '';
      }
      const from = this.i;
      this.skipBlock();
      if (name === 'font-face') fontFaceText(this.s.slice(from, this.i), this.ctx);
      return '';
    }
    const inner = this.list(false, all);
    return inner ? `${prelude}{${inner}}` : '';
  }

  private skipBlock(): void {
    const s = this.s;
    let depth = 1;
    while (this.i < this.n) {
      const c = s.charCodeAt(this.i);
      if (c === 34 || c === 39) {
        this.skipString(c);
        continue;
      }
      if (c === 92) this.i++;
      else if (c === 123) depth++;
      else if (c === 125 && --depth === 0) {
        this.i++;
        return;
      }
      this.i++;
    }
  }

  private importText(t: string): string {
    const m = /^@import\s+(?:url\(\s*(["']?)(.*?)\1\s*\)|(["'])(.*?)\3)\s*(.*)$/is.exec(t);
    if (!m || this.depth > 6) return '';
    const ctx = this.ctx;
    let href: string;
    try {
      href = new URL(m[2] ?? m[4], ctx.base).href;
    } catch {
      return '';
    }
    let rest = m[5].trim();
    let layer: string | null = null;
    let supports: string | null = null;
    rest = rest.replace(/^layer(?:\(([^)]*)\))?\s*/i, (_, name: string | undefined) => {
      layer = name ?? '';
      return '';
    });
    rest = rest.replace(/^supports\((.*)\)\s*/i, (_, cond: string) => {
      supports = cond;
      return '';
    });
    const text = ctx.fetchText(href);
    if (!text) return '';
    const prev = ctx.base;
    ctx.base = href;
    let inner = processText(text, ctx, this.depth + 1);
    ctx.base = prev;
    if (!inner) return '';
    if (rest) inner = `@media ${rest}{${inner}}`;
    if (supports !== null) inner = `@supports (${supports}){${inner}}`;
    if (layer !== null) inner = `@layer ${layer}{${inner}}`;
    return inner;
  }
}

/** Adapta el texto completo de una hoja de estilo. */
export function processText(css: string, ctx: Ctx, depth = 0): string {
  return new TextParser(stripComments(css), ctx, depth).list(true, false);
}
