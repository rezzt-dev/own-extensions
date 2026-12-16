export interface RGBA {
  r: number;
  g: number;
  b: number;
  a: number;
}

export interface HSLA {
  h: number;
  s: number;
  l: number;
  a: number;
}

const cache = new Map<string, RGBA | null>();
let canvas: CanvasRenderingContext2D | null | undefined;

const clamp = (v: number, min: number, max: number) => (v < min ? min : v > max ? max : v);

function num(s: string, scale: number): number {
  if (s === 'none') return 0;
  const n = parseFloat(s);
  if (!Number.isFinite(n)) return NaN;
  return s.endsWith('%') ? (n / 100) * scale : n;
}

function hue(s: string): number {
  const n = parseFloat(s);
  if (s.endsWith('turn')) return n * 360;
  if (s.endsWith('grad')) return n * 0.9;
  if (s.endsWith('rad')) return (n * 180) / Math.PI;
  return n;
}

function parseHex(h: string): RGBA | null {
  if (!/^[0-9a-f]+$/.test(h)) return null;
  const n = h.length;
  if (n === 3 || n === 4) {
    const v = (i: number) => parseInt(h[i] + h[i], 16);
    return { r: v(0), g: v(1), b: v(2), a: n === 4 ? v(3) / 255 : 1 };
  }
  if (n === 6 || n === 8) {
    const v = (i: number) => parseInt(h.slice(i, i + 2), 16);
    return { r: v(0), g: v(2), b: v(4), a: n === 8 ? v(6) / 255 : 1 };
  }
  return null;
}

function parseFn(fn: string, body: string): RGBA | null {
  const p = body.split(/[\s,/]+/).filter(Boolean);
  if (p.length < 3 || p.length > 4) return null;
  const a = p.length === 4 ? clamp(num(p[3], 1), 0, 1) : 1;
  let c: RGBA;
  if (fn[0] === 'r') {
    c = { r: num(p[0], 255), g: num(p[1], 255), b: num(p[2], 255), a };
  } else {
    c = hslToRgb({ h: hue(p[0]), s: num(p[1], 1) / (p[1].endsWith('%') ? 1 : 100), l: num(p[2], 1) / (p[2].endsWith('%') ? 1 : 100), a });
  }
  if (![c.r, c.g, c.b, c.a].every(Number.isFinite)) return null;
  return { r: clamp(c.r, 0, 255), g: clamp(c.g, 0, 255), b: clamp(c.b, 0, 255), a: c.a };
}

// los nombres de color y las sintaxis modernas se resuelven con el propio navegador
function viaCanvas(s: string): RGBA | null {
  if (!/^[a-z]+$/.test(s) && !/^(hwb|lab|lch|oklab|oklch|color)\(/.test(s)) return null;
  if (canvas === undefined) canvas = document.createElement('canvas').getContext('2d');
  if (!canvas) return null;
  canvas.fillStyle = '#010203';
  canvas.fillStyle = s;
  const v = String(canvas.fillStyle);
  if (v === '#010203') return null;
  if (v[0] === '#') return parseHex(v.slice(1));
  const m = /^rgba?\((.*)\)$/.exec(v);
  return m ? parseFn('rgb', m[1]) : null;
}

export function parseColor(input: string): RGBA | null {
  const s = input.trim().toLowerCase();
  const hit = cache.get(s);
  if (hit !== undefined) return hit;
  let c: RGBA | null;
  if (s[0] === '#') c = parseHex(s.slice(1));
  else {
    const m = /^(rgba?|hsla?)\((.*)\)$/.exec(s);
    c = m ? (m[2].includes('(') ? null : parseFn(m[1], m[2])) : viaCanvas(s);
  }
  if (cache.size > 8000) cache.clear();
  cache.set(s, c);
  return c;
}

export function rgbToHsl({ r, g, b, a }: RGBA): HSLA {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l, a };
  const s = d / (1 - Math.abs(2 * l - 1));
  let h: number;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h *= 60;
  return { h: h < 0 ? h + 360 : h, s, l, a };
}

export function hslToRgb({ h, s, l, a }: HSLA): RGBA {
  h = ((h % 360) + 360) % 360;
  s = clamp(s, 0, 1);
  l = clamp(l, 0, 1);
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] =
    h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return { r: (r + m) * 255, g: (g + m) * 255, b: (b + m) * 255, a };
}

const hex2 = (n: number) => Math.round(n).toString(16).padStart(2, '0');

export function formatColor({ r, g, b, a }: RGBA): string {
  if (a >= 1) return `#${hex2(r)}${hex2(g)}${hex2(b)}`;
  return `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${Math.round(a * 1000) / 1000})`;
}

export function mix(x: RGBA, y: RGBA, t: number): RGBA {
  return { r: x.r + (y.r - x.r) * t, g: x.g + (y.g - x.g) * t, b: x.b + (y.b - x.b) * t, a: x.a + (y.a - x.a) * t };
}

export function luminance({ r, g, b }: RGBA): number {
  const f = (v: number) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
