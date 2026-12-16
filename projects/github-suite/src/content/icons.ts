import { MAX_ITEMS, type Entry, type IconsRequest, type IconsResponse, type Kind, type SvgNode } from '../shared/messages';
import { describe, ICON_SEL } from './github';
import type { Painter } from './watch';

// iconos material en el listado y el arbol de ficheros (pintor de watch.ts).
//
//   - el octicon de github no se borra (react lo gestiona): se marca con data-ghs-hide y github.css lo
//     oculta; el icono propio es un <svg class="ghs-icon"> hermano con <use> hacia un sprite.
//   - el sprite es un <svg> hijo de <html>, fuera de <body>, asi sobrevive a turbo:render. solo contiene
//     los simbolos que se han usado, que entrega el fondo bajo demanda.
//   - los simbolos no llevan colores en atributos ni en style: usan clases definidas en github.css.

const SVG_NS = 'http://www.w3.org/2000/svg';
const ICON = 'ghs-icon';
const HIDE = 'data-ghs-hide';
const ID_RE = /^[a-z0-9_-]+$/;
const ATTR_RE = /^[a-zA-Z][\w-]*$/;
const TAGS = new Set([
  'symbol', 'g', 'path', 'circle', 'ellipse', 'rect', 'line', 'polyline', 'polygon',
  'defs', 'linearGradient', 'radialGradient', 'stop', 'clipPath', 'mask', 'use',
]);

export interface IconOptions {
  files: boolean;
  folders: boolean;
}

/** arbol json del fondo → elementos svg; solo etiquetas y atributos conocidos, sin html ni manejadores */
function build([tag, attrs, kids]: SvgNode): Element | null {
  if (!TAGS.has(tag)) return null;
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (!ATTR_RE.test(k) || /^on/i.test(k) || (k === 'href' && !v.startsWith('#'))) continue;
    el.setAttribute(k, v);
  }
  for (const kid of kids ?? []) {
    const c = build(kid);
    if (c) el.append(c);
  }
  return el;
}

function use(cls: string, id: string): SVGUseElement {
  const u = document.createElementNS(SVG_NS, 'use');
  u.setAttribute('class', cls);
  u.setAttribute('href', `#ghs-${id}`);
  return u;
}

const keyOf = (kind: Kind, name: string) => `${kind}:${name.toLowerCase()}`;

export class Icons implements Painter {
  private opts: IconOptions = { files: false, folders: false };
  private readonly schedule: () => void;
  /** el fondo no responde (extension recargada o desactivada): no se insiste hasta reset() */
  private broken = false;
  private sprite: SVGSVGElement | null = null;
  private readonly have = new Set<string>();
  private readonly entries = new Map<string, Entry>();
  private readonly queued = new Set<string>();
  private readonly retried = new Set<string>();
  /** octicon → firma de lo que se ha pintado, para no tocar el dom si nada cambia */
  private drawn = new WeakMap<Element, string>();

  /** schedule: pide otra pasada al vigilante cuando llegan iconos del fondo */
  constructor(schedule: () => void) {
    this.schedule = schedule;
  }

  setOptions(opts: IconOptions): void {
    this.opts = opts;
  }

  /** nueva pagina: se vuelve a intentar hablar con el fondo */
  reset(): void {
    this.broken = false;
  }

  /** quita los iconos y vuelve a mostrar los octicons */
  clean(): void {
    for (const el of document.querySelectorAll(`svg.${ICON}`)) el.remove();
    for (const el of document.querySelectorAll(`[${HIDE}]`)) el.removeAttribute(HIDE);
    this.drawn = new WeakMap();
  }

  private enabled(kind: Kind): boolean {
    return kind === 'f' ? this.opts.files : this.opts.folders;
  }

  pass(root: Element): void {
    if (!this.opts.files && !this.opts.folders) return;
    this.ensureSprite();
    const missing: [Kind, string][] = [];
    for (const svg of root.querySelectorAll(ICON_SEL)) {
      const item = describe(svg);
      if (!item || !this.enabled(item.kind)) {
        this.clear(svg);
        continue;
      }
      const key = keyOf(item.kind, item.name);
      const entry = this.entries.get(key);
      if (entry && this.have.has(item.open && entry[1] ? entry[1] : entry[0])) {
        this.draw(svg, item.kind, entry, item.open);
        continue;
      }
      // sin entrada, o con entrada pero sin su simbolo (sprite recreado): se pide; un solo reintento por nombre
      if (this.queued.has(key) || this.broken || (entry && this.retried.has(key))) continue;
      if (entry) {
        this.retried.add(key);
        this.entries.delete(key);
      }
      this.queued.add(key);
      missing.push([item.kind, item.name]);
    }
    this.sweep(root);
    if (missing.length) void this.request(missing);
  }

  private ensureSprite(): void {
    if (this.sprite?.isConnected) return;
    const s = document.createElementNS(SVG_NS, 'svg');
    s.setAttribute('class', 'ghs-sprite');
    s.setAttribute('aria-hidden', 'true');
    s.setAttribute('focusable', 'false');
    document.documentElement.append(s);
    this.sprite = s;
    // sprite nuevo: los simbolos anteriores ya no estan; se piden otra vez
    this.have.clear();
    this.entries.clear();
    this.drawn = new WeakMap();
  }

  private async request(items: [Kind, string][]): Promise<void> {
    for (let i = 0; i < items.length; i += MAX_ITEMS) {
      const chunk = items.slice(i, i + MAX_ITEMS);
      const msg: IconsRequest = { type: 'ghs:icons', items: chunk, have: [...this.have].slice(0, MAX_ITEMS) };
      let res: IconsResponse | null = null;
      try {
        res = (await chrome.runtime.sendMessage(msg)) as IconsResponse | null;
      } catch {
        res = null;
      }
      for (const [kind, name] of chunk) this.queued.delete(keyOf(kind, name));
      if (!res || !Array.isArray(res.entries)) {
        this.broken = true;
        return;
      }
      this.ensureSprite();
      for (const [id, node] of Object.entries(res.symbols ?? {})) this.addSymbol(id, node);
      chunk.forEach(([kind, name], j) => {
        const e = res.entries[j];
        if (Array.isArray(e) && typeof e[0] === 'string') this.entries.set(keyOf(kind, name), e);
      });
    }
    this.schedule();
  }

  private addSymbol(id: string, node: SvgNode): void {
    if (this.have.has(id) || !ID_RE.test(id) || node[0] !== 'symbol' || node[1].id !== `ghs-${id}`) return;
    const el = build(node);
    if (!el || !this.sprite) return;
    this.sprite.append(el);
    this.have.add(id);
  }

  private draw(svg: Element, kind: Kind, entry: Entry, open: boolean): void {
    const dark = open && entry[1] ? entry[1] : entry[0];
    const alt = open ? entry[3] : entry[2];
    const light = alt && this.have.has(alt) ? alt : null;
    const sig = `${dark}|${light ?? ''}`;
    const prev = svg.previousElementSibling;
    let icon = prev?.localName === 'svg' && prev.classList.contains(ICON) ? prev : null;
    if (icon && this.drawn.get(svg) === sig) return;
    if (!icon) {
      icon = document.createElementNS(SVG_NS, 'svg');
      icon.setAttribute('class', ICON);
      icon.setAttribute('aria-hidden', 'true');
      icon.setAttribute('focusable', 'false');
      svg.before(icon);
    }
    icon.setAttribute('width', svg.getAttribute('width') ?? '16');
    icon.setAttribute('height', svg.getAttribute('height') ?? '16');
    icon.setAttribute('data-ghs-kind', kind);
    // la variante clara va delante: github.css la muestra y oculta la oscura cuando la pagina es clara
    icon.replaceChildren(...(light ? [use('ghs-light', light)] : []), use('ghs-dark', dark));
    if (svg.getAttribute(HIDE) !== kind) svg.setAttribute(HIDE, kind);
    this.drawn.set(svg, sig);
  }

  private clear(svg: Element): void {
    if (!svg.hasAttribute(HIDE)) return;
    const prev = svg.previousElementSibling;
    if (prev?.localName === 'svg' && prev.classList.contains(ICON)) prev.remove();
    svg.removeAttribute(HIDE);
    this.drawn.delete(svg);
  }

  /** iconos huerfanos: react sustituyo o quito el octicon al que acompañaban */
  private sweep(root: Element): void {
    for (const icon of root.querySelectorAll(`svg.${ICON}`)) {
      if (!icon.nextElementSibling?.hasAttribute(HIDE)) icon.remove();
    }
  }
}
