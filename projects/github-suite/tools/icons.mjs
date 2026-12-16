// genera, a partir del paquete material-icon-theme (mit), lo que la extension empaqueta en material/:
//   - map.json        nombre de fichero, extension o carpeta → id de icono (sin variantes redundantes)
//   - <id>.json       cada icono como arbol [etiqueta, atributos, hijos] listo para un <symbol>
//   - LICENSE.txt     aviso de licencia del tema
// y el css de colores: los fill, stroke y stop-color de los svg pasan a clases (.ghs-f0, .ghs-s0...)
// definidas en la hoja estatica del manifiesto. asi el sprite no lleva colores en atributos ni en style,
// y zreader (que recolorea esos atributos) no los toca.
// uso desde tools/build.mjs: const icons = await buildIcons(root)
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const PKG = 'material-icon-theme';

// etiquetas que aparecen en el tema; cualquier otra hace fallar la compilacion
const TAGS = new Set([
  'svg', 'g', 'path', 'circle', 'ellipse', 'rect', 'line', 'polyline', 'polygon',
  'defs', 'linearGradient', 'radialGradient', 'stop', 'clipPath', 'mask', 'use',
]);
const COLOR_ATTRS = { fill: 'f', stroke: 's', 'stop-color': 't' };
// declaraciones de style que se conservan (como clase); el resto es basura de inkscape sin efecto
const KEEP_STYLE = new Set(['isolation', 'mix-blend-mode']);
const DROP_ATTR = /^(xmlns(:.*)?|xml:space|version|class|data-.*|aria-.*|style)$/;
const TAG_RE = /<(\/?)([a-zA-Z][\w:-]*)((?:\s+[\w:.-]+="[^"]*")*)\s*(\/?)>/g;
const ATTR_RE = /([\w:.-]+)="([^"]*)"/g;
const REF_RE = /url\(#([^)]+)\)/g;

/** variantes que material-icon-theme añade a cada nombre de carpeta: .src, _src, -src y __src__ */
export function baseFolderName(name) {
  const m = /^__(.+)__$/.exec(name);
  if (m) return m[1];
  return /^[._-]/.test(name) ? name.slice(1) : name;
}

function parseSvg(text, file) {
  const stack = [['#root', {}, []]];
  let last = 0;
  for (const m of text.matchAll(TAG_RE)) {
    if (text.slice(last, m.index).trim()) throw new Error(`${file}: texto inesperado fuera de etiquetas`);
    last = m.index + m[0].length;
    const [, closing, tag, rawAttrs, selfClosing] = m;
    if (closing) {
      const node = stack.pop();
      if (node[0] !== tag) throw new Error(`${file}: cierre </${tag}> sin abrir`);
      continue;
    }
    if (!TAGS.has(tag)) throw new Error(`${file}: etiqueta no admitida <${tag}>`);
    const attrs = {};
    for (const [, k, v] of rawAttrs.matchAll(ATTR_RE)) attrs[k] = v;
    const node = [tag, attrs, []];
    stack.at(-1)[2].push(node);
    if (!selfClosing) stack.push(node);
  }
  if (text.slice(last).trim() || stack.length !== 1) throw new Error(`${file}: svg mal formado`);
  const root = stack[0][2];
  if (root.length !== 1 || root[0][0] !== 'svg') throw new Error(`${file}: se esperaba un unico <svg>`);
  return root[0];
}

function collectRefs(node, out) {
  for (const v of Object.values(node[1])) {
    for (const m of v.matchAll(REF_RE)) out.add(m[1]);
  }
  const href = node[1].href ?? node[1]['xlink:href'];
  if (href?.startsWith('#')) out.add(href.slice(1));
  for (const c of node[2]) collectRefs(c, out);
}

class Palette {
  rules = new Map();
  counts = {};
  classOf(kind, decl) {
    let cls = this.rules.get(decl);
    if (!cls) {
      const n = (this.counts[kind] ?? -1) + 1;
      this.counts[kind] = n;
      cls = `ghs-${kind}${n.toString(36)}`;
      this.rules.set(decl, cls);
    }
    return cls;
  }
  css() {
    return [...this.rules].map(([decl, cls]) => `.${cls}{${decl}}`).join('\n');
  }
}

function convert(node, icon, refs, palette) {
  const [tag, attrs, children] = node;
  const out = {};
  const classes = [];
  const local = (id) => `ghs-${icon}--${id}`;
  for (let [k, v] of Object.entries(attrs)) {
    if (k === 'style') {
      const kept = v
        .split(';')
        .map((d) => d.trim())
        .filter((d) => KEEP_STYLE.has(d.split(':')[0].trim()));
      if (kept.length) classes.push(palette.classOf('y', kept.join(';')));
      continue;
    }
    if (DROP_ATTR.test(k)) continue;
    if (k === 'xlink:href') k = 'href';
    if (k === 'id') {
      if (refs.has(v)) out.id = local(v);
      continue;
    }
    if (!/^[a-zA-Z][\w-]*$/.test(k) || /^on/i.test(k)) throw new Error(`${icon}: atributo no admitido ${k}`);
    v = v.replace(REF_RE, (_, id) => `url(#${local(id)})`);
    if (k === 'href') {
      if (!v.startsWith('#')) throw new Error(`${icon}: href externo ${v}`);
      v = `#${local(v.slice(1))}`;
    }
    const kind = COLOR_ATTRS[k];
    if (kind && /^#[0-9a-f]{3,8}$/i.test(v)) {
      classes.push(palette.classOf(kind, `${k}:${v.toLowerCase()}`));
      continue;
    }
    if (kind && !/^(none|currentColor|url\(#[\w-]+\))$/.test(v)) throw new Error(`${icon}: color no admitido ${k}="${v}"`);
    out[k] = v;
  }
  if (classes.length) out.class = classes.join(' ');
  const kids = children.map((c) => convert(c, icon, refs, palette));
  return kids.length ? [tag, out, kids] : [tag, out];
}

/** <svg> del tema → <symbol id="ghs-<icono>"> con el mismo viewBox */
function toSymbol(svg, icon, palette) {
  const refs = new Set();
  collectRefs(svg, refs);
  const [, attrs, kids] = convert(svg, icon, refs, palette);
  const { viewBox, preserveAspectRatio, width, height, ...rest } = attrs;
  if (!viewBox) throw new Error(`${icon}: sin viewBox`);
  void width;
  void height;
  const sym = { id: `ghs-${icon}`, viewBox, ...(preserveAspectRatio && { preserveAspectRatio }), ...rest };
  return kids ? ['symbol', sym, kids] : ['symbol', sym];
}

export async function buildIcons(root) {
  const dir = path.join(root, 'node_modules', PKG);
  const manifest = JSON.parse(await readFile(path.join(dir, 'dist/material-icons.json'), 'utf8'));
  const pkg = JSON.parse(await readFile(path.join(dir, 'package.json'), 'utf8'));
  const palette = new Palette();
  const files = new Map();

  // iconos: los que define el tema y existen en icons/
  const available = new Set((await readdir(path.join(dir, 'icons'))).filter((f) => f.endsWith('.svg')));
  const ids = [];
  for (const [id, def] of Object.entries(manifest.iconDefinitions)) {
    const file = path.basename(def.iconPath);
    if (!/^[a-z0-9_-]+$/.test(id) || !available.has(file)) continue;
    const svg = parseSvg(await readFile(path.join(dir, 'icons', file), 'utf8'), file);
    files.set(`${id}.json`, JSON.stringify(toSymbol(svg, id, palette)));
    ids.push(id);
  }
  const known = new Set(ids);
  const pick = (table) =>
    Object.fromEntries(
      Object.entries(table ?? {})
        .map(([k, v]) => [k.toLowerCase(), v])
        .filter(([, v]) => known.has(v)),
    );

  // carpetas: se guarda solo el nombre base; la extension prueba tambien sin el prefijo (.src, _src, __src__)
  const folders = pick(manifest.folderNames);
  for (const [k, v] of Object.entries(folders)) {
    const base = baseFolderName(k);
    if (base !== k && folders[base] === v) delete folders[k];
  }
  for (const v of new Set(Object.values(folders))) {
    if (!known.has(`${v}-open`)) throw new Error(`falta la variante abierta de ${v}`);
  }

  const map = {
    version: pkg.version,
    file: manifest.file,
    folder: manifest.folder,
    ids,
    fileNames: pick(manifest.fileNames),
    fileExtensions: pick(manifest.fileExtensions),
    folderNames: folders,
  };
  if (!known.has(map.file) || !known.has(map.folder) || !known.has(`${map.folder}-open`)) {
    throw new Error('faltan los iconos por defecto del tema');
  }
  files.set('map.json', JSON.stringify(map));
  files.set('LICENSE.txt', await readFile(path.join(dir, 'LICENSE'), 'utf8'));
  return { version: pkg.version, files, css: palette.css(), count: ids.length };
}
