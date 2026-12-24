import type { Settings } from '../shared/settings';
import { buildBase, buildHold, ensureLayerOrder, fontCss, Palette } from './theme';
import { attrColor, processDecls, processRules, processText, type Ctx } from './transform';

const MARK = 'data-zr';
const SVG_NS = 'http://www.w3.org/2000/svg';
const SHEET_SEL = 'style, link[rel~="stylesheet" i]';
const INLINE_SEL = '[style], svg [fill], svg [stroke], svg[fill], [bgcolor], font[color], body[text]';
const ATTRS = ['style', 'fill', 'stroke', 'bgcolor', 'color', 'text', 'rel', 'href', 'media', 'disabled'];
const POLL_MS = 1000;
const SWEEP_EVERY = 10;

type Root = Document | ShadowRoot;
type Owner = HTMLStyleElement | HTMLLinkElement | SVGStyleElement | CSSStyleSheet;

interface Source {
  owner: Owner;
  root: Root;
  out: HTMLStyleElement;
  count: number;
  text: string;
  /** ultimo texto original procesado */
  raw?: string;
  /** la hoja se modifica por CSSOM (insertRule): hay que leer sus reglas */
  cssom?: boolean;
}

// las hojas externas descargadas se conservan entre reinicios del motor
const fetched = new Map<string, string | null>();
const inflight = new Map<string, Set<() => void>>();

function requestCss(url: string, done: () => void): void {
  let set = inflight.get(url);
  if (set) {
    set.add(done);
    return;
  }
  inflight.set(url, (set = new Set([done])));
  chrome.runtime
    .sendMessage({ type: 'zr:fetch', url })
    .then(
      (text: unknown) => fetched.set(url, typeof text === 'string' ? text : null),
      () => fetched.set(url, null),
    )
    .finally(() => {
      inflight.delete(url);
      for (const f of set) f();
    });
}

const isOwnNode = (n: Node) => n.nodeType === 1 && (n as Element).hasAttribute(MARK) && (n as Element).localName === 'style';

function makeStyle(role: string): HTMLStyleElement {
  const s = document.createElement('style');
  s.setAttribute(MARK, role);
  return s;
}

function isSheetNode(el: Element): el is HTMLStyleElement | HTMLLinkElement {
  const n = el.localName;
  return n === 'style' ? !el.hasAttribute(MARK) : n === 'link' && /(^|\s)stylesheet(\s|$)/i.test(el.getAttribute('rel') ?? '');
}

export class Engine {
  private readonly ctx: Ctx;
  private readonly base = makeStyle('base');
  private readonly inline = makeStyle('inline');
  private readonly hold = makeStyle('hold');
  private readonly sources = new Map<Owner, Source>();
  private readonly order = new Map<Root, Source[]>();
  private readonly shadows = new Set<ShadowRoot>();
  private readonly inlineRules = new Map<number, string>();
  private readonly inlineRefs = new Map<number, WeakRef<Element>>();
  private readonly inlineIds = new WeakMap<Element, number>();
  private readonly attrRules = new Map<string, string>();
  private readonly shadowQueue = new Set<Element>();
  private readonly waiting = new Map<string, Set<Source>>();
  private observer: MutationObserver | null = null;
  private current: Source | null = null;
  private nextId = 1;
  private inlineDirty = false;
  private iconCount = 0;
  private timer = 0;
  private ticks = 0;
  private pending = 0;
  private holding = 0;
  private stopped = false;
  private loaded = document.readyState === 'complete';
  private onReady: (() => void) | null = null;

  constructor(
    private readonly settings: Settings,
    private readonly isSubframe = false,
  ) {
    this.ctx = {
      palette: new Palette(settings.background, settings.text),
      colors: settings.colorsEnabled,
      font: fontCss(settings),
      backdrops: settings.hideBackdrops,
      icons: new Set(),
      base: document.baseURI,
      important: false,
      touched: false,
      cache: new Map(),
      fetchText: (url) => this.fetchText(url),
    };
  }

  start(onReady: () => void): void {
    this.onReady = onReady;
    const de = document.documentElement;
    ensureLayerOrder();
    this.base.textContent = buildBase(this.settings, this.ctx.palette, location.hostname);
    de.append(this.base, this.inline);
    this.observer = new MutationObserver((recs) => this.onMutations(recs));
    this.observe(document);
    this.scan(document);
    this.syncAdopted(document);
    this.flushInline();
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', this.onDomReady, { once: true });
    } else this.onDomReady();
    window.addEventListener('load', this.onLoad, { once: true });
    document.addEventListener('visibilitychange', this.onVisibility);
    this.schedulePoll();
  }

  stop(): void {
    this.stopped = true;
    this.observer?.disconnect();
    clearTimeout(this.timer);
    document.removeEventListener('DOMContentLoaded', this.onDomReady);
    window.removeEventListener('load', this.onLoad);
    document.removeEventListener('visibilitychange', this.onVisibility);
    for (const src of this.sources.values()) {
      src.out.remove();
      if (!(src.owner instanceof CSSStyleSheet)) src.owner.removeEventListener('load', this.onSheetLoad);
    }
    this.base.remove();
    this.inline.remove();
    this.hold.remove();
    for (const ref of this.inlineRefs.values()) ref.deref()?.removeAttribute(MARK);
    this.sources.clear();
  }

  // ---------- ciclo de vida ----------

  private readonly onDomReady = () => {
    this.ensureLast();
    this.scanShadows(document);
    this.checkReady();
  };

  private readonly onLoad = () => {
    this.loaded = true;
    this.scanShadows(document);
    this.pollNow();
  };

  private readonly onVisibility = () => {
    if (document.visibilityState === 'visible') this.pollNow();
  };

  // durante la carga inicial, mientras se descargan hojas externas, se fuerza la paleta
  // en toda la pagina para que no se vea ningun fotograma con los colores originales
  private updateHold(): void {
    const on = this.holding > 0 && !this.stopped && this.ctx.colors && !this.isSubframe;
    if (on && !this.hold.isConnected) {
      this.hold.textContent = buildHold(this.ctx.palette);
      if (this.base.isConnected) this.base.before(this.hold);
      else document.documentElement.append(this.hold);
    } else if (!on && this.hold.isConnected) this.hold.remove();
  }

  private checkReady(): void {
    if (this.onReady && document.readyState !== 'loading' && this.pending === 0) {
      const cb = this.onReady;
      this.onReady = null;
      cb();
    }
  }

  private schedulePoll(): void {
    if (this.stopped) return;
    this.timer = window.setTimeout(() => this.pollNow(), POLL_MS);
  }

  // detecta reglas insertadas por css-in-js (insertRule) y hojas adoptadas nuevas
  private pollNow(): void {
    clearTimeout(this.timer);
    if (this.stopped) return;
    if (document.visibilityState !== 'hidden') {
      for (const src of this.sources.values()) {
        const sheet = this.sheetOf(src);
        if (!sheet) continue;
        let len = -1;
        try {
          len = sheet.cssRules.length;
        } catch {
          continue;
        }
        if (len !== src.count) this.refresh(src);
      }
      this.syncAdopted(document);
      for (const sr of this.shadows) {
        if (sr.host.isConnected) this.syncAdopted(sr);
        else this.dropRoot(sr);
      }
      if (++this.ticks % SWEEP_EVERY === 0) this.sweepInline();
      this.ensureLast();
      this.flushInline();
    }
    this.schedulePoll();
  }

  // ---------- observacion ----------

  private observe(root: Root): void {
    this.observer?.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ATTRS });
  }

  private onMutations(recs: MutationRecord[]): void {
    if (this.stopped) return;
    let sweepSources = false;
    let moveOwn = false;
    for (const rec of recs) {
      const target = rec.target as Element;
      if (rec.type === 'attributes') {
        if (target.hasAttribute(MARK) && target.localName === 'style') continue;
        const attr = rec.attributeName!;
        if (target.localName === 'link' && (attr === 'rel' || attr === 'href' || attr === 'media' || attr === 'disabled')) {
          const src = this.sources.get(target as HTMLLinkElement);
          if (src) this.refresh(src);
          else if (isSheetNode(target)) this.addSource(target, target.getRootNode() as Root);
        } else if (attr !== 'rel' && attr !== 'href' && attr !== 'media' && attr !== 'disabled' && target.getRootNode() === document) {
          this.inlineOf(target);
        }
        continue;
      }
      if (isOwnNode(target)) continue;
      if (target.localName === 'style') {
        const src = this.sources.get(target as HTMLStyleElement);
        if (src) this.refresh(src);
      }
      if (target === document.documentElement) moveOwn = true;
      for (const n of rec.addedNodes) {
        if (n.nodeType === 1 && !isOwnNode(n)) this.added(n as Element, target.getRootNode() as Root);
      }
      for (const n of rec.removedNodes) if (n.nodeType === 1 && !isOwnNode(n)) sweepSources = true;
    }
    if (sweepSources) this.sweepSources();
    if (moveOwn) this.ensureLast();
    this.flushInline();
  }

  private added(el: Element, root: Root): void {
    if (isSheetNode(el)) this.addSource(el, root);
    if (root === document) this.inlineOf(el);
    if (el.localName.includes('-')) this.queueShadow(el);
    if (el.firstElementChild) {
      for (const s of el.querySelectorAll(SHEET_SEL)) if (isSheetNode(s)) this.addSource(s, root);
      if (root === document) for (const e of el.querySelectorAll(INLINE_SEL)) this.inlineOf(e);
    }
  }

  private scan(root: Root): void {
    for (const s of root.querySelectorAll(SHEET_SEL)) if (isSheetNode(s)) this.addSource(s, root);
    if (root === document) for (const e of root.querySelectorAll(INLINE_SEL)) this.inlineOf(e);
  }

  // ---------- shadow dom ----------

  private queueShadow(el: Element): void {
    if (this.shadowQueue.size === 0) {
      setTimeout(() => {
        for (const e of this.shadowQueue) this.attachShadow(e);
        this.shadowQueue.clear();
      }, 0);
    }
    this.shadowQueue.add(el);
  }

  private scanShadows(root: Root): void {
    if (this.stopped) return;
    const all = root.querySelectorAll('*');
    for (let i = 0; i < all.length; i++) if (all[i].shadowRoot) this.attachShadow(all[i]);
  }

  private attachShadow(el: Element): void {
    const sr = el.shadowRoot;
    if (!sr || this.shadows.has(sr) || this.stopped) return;
    this.shadows.add(sr);
    this.observe(sr);
    this.scan(sr);
    this.syncAdopted(sr);
    this.scanShadows(sr);
  }

  private dropRoot(sr: ShadowRoot): void {
    this.shadows.delete(sr);
    for (const src of this.order.get(sr) ?? []) this.removeSource(src);
    this.order.delete(sr);
  }

  // ---------- hojas de estilo ----------

  private sheetOf(src: Source): CSSStyleSheet | null {
    return src.owner instanceof CSSStyleSheet ? src.owner : (src.owner.sheet as CSSStyleSheet | null);
  }

  private syncAdopted(root: Root): void {
    let list: readonly CSSStyleSheet[];
    try {
      list = root.adoptedStyleSheets ?? [];
    } catch {
      return;
    }
    const live = new Set(list);
    for (const src of this.order.get(root) ?? []) {
      if (src.owner instanceof CSSStyleSheet && !live.has(src.owner)) this.removeSource(src);
    }
    for (const sheet of list) if (!this.sources.has(sheet)) this.addSource(sheet, root);
  }

  private addSource(owner: Owner, root: Root): void {
    if (this.sources.has(owner) || this.stopped) return;
    const src: Source = { owner, root, out: makeStyle('sheet'), count: -1, text: '' };
    this.sources.set(owner, src);
    this.insertOrdered(src);
    if (!(owner instanceof CSSStyleSheet) && owner.localName === 'link') {
      owner.addEventListener('load', this.onSheetLoad);
      owner.addEventListener('error', this.onSheetLoad);
    }
    this.refresh(src);
  }

  private readonly onSheetLoad = (e: Event) => {
    const src = this.sources.get(e.currentTarget as HTMLLinkElement);
    if (src) this.refresh(src);
  };

  private removeSource(src: Source): void {
    this.sources.delete(src.owner);
    src.out.remove();
    const list = this.order.get(src.root);
    if (list) list.splice(list.indexOf(src), 1);
  }

  private sweepSources(): void {
    for (const src of this.sources.values()) {
      if (!(src.owner instanceof CSSStyleSheet) && !src.owner.isConnected) this.removeSource(src);
    }
  }

  // el orden de las copias replica el de las hojas originales para conservar la cascada
  private insertOrdered(src: Source): void {
    let list = this.order.get(src.root);
    if (!list) this.order.set(src.root, (list = []));
    let idx = list.length;
    if (!(src.owner instanceof CSSStyleSheet)) {
      const node = src.owner;
      idx = list.findIndex(
        (o) => o.owner instanceof CSSStyleSheet || !!(node.compareDocumentPosition(o.owner) & Node.DOCUMENT_POSITION_FOLLOWING),
      );
      if (idx < 0) idx = list.length;
    }
    list.splice(idx, 0, src);
    const next = list[idx + 1]?.out;
    if (next?.parentNode) next.before(src.out);
    else if (src.root === document) this.inline.before(src.out);
    else src.root.append(src.out);
  }

  private refresh(src: Source, force = false): void {
    if (this.stopped || this.sources.get(src.owner) !== src) return;
    const sheet = this.sheetOf(src);
    const el = src.owner instanceof CSSStyleSheet ? null : src.owner;
    const href = el?.localName === 'link' ? (el as HTMLLinkElement).href : null;
    if (!sheet) {
      if (src.text && el && (!el.isConnected || !isSheetNode(el))) {
        src.text = src.raw = '';
        src.out.textContent = '';
      }
      return;
    }
    // origen preferente: el texto original (mas rapido que consultar el CSSOM)
    let raw: string | null = null;
    let rules: CSSRuleList | null = null;
    let count = 0;
    try {
      rules = sheet.cssRules;
      count = rules.length;
    } catch (e) {
      if (!href || (e as DOMException).name !== 'SecurityError') return; // aun cargando
      this.current = src;
      raw = this.fetchText(href) ?? null;
      this.current = null;
      if (raw === null) return; // descarga pendiente o fallida
    }
    if (raw === null && el?.localName === 'style' && !src.cssom) {
      const t = el.textContent ?? '';
      // mismo texto pero distinto numero de reglas: la hoja se modifica con insertRule
      if (t && t === src.raw && count !== src.count) src.cssom = true;
      else if (t) raw = t;
    }
    src.count = count;
    if (raw !== null) {
      if (raw === src.raw && !force) return;
      src.raw = raw;
    }
    const ctx = this.ctx;
    ctx.base = sheet.href || href || document.baseURI;
    ctx.important = src.owner instanceof CSSStyleSheet || src.root !== document;
    this.current = src;
    let text = '';
    try {
      text = raw !== null ? processText(raw, ctx) : processRules(rules!, ctx);
    } catch {
      text = '';
    }
    this.current = null;
    ctx.important = false;
    if (sheet.disabled) text = '';
    const media = el ? el.getAttribute('media') : (src.owner as CSSStyleSheet).media.mediaText;
    if (media && src.out.media !== media) src.out.media = media;
    if (text !== src.text) {
      src.text = text;
      src.out.textContent = text;
    }
    if (ctx.icons.size !== this.iconCount) {
      // se descubrio una fuente de iconos: se rehacen las hojas que aplicaron la fuente elegida
      this.iconCount = ctx.icons.size;
      const font = ctx.font;
      if (font) for (const other of this.sources.values()) if (other !== src && other.text.includes(font)) this.refresh(other, true);
    }
  }

  private fetchText(url: string): string | null | undefined {
    if (fetched.has(url)) return fetched.get(url);
    let set = this.waiting.get(url);
    if (!set) {
      this.waiting.set(url, (set = new Set()));
      this.pending++;
      const held = !this.loaded;
      if (held) this.holding++;
      this.updateHold();
      requestCss(url, () => {
        const list = this.waiting.get(url);
        this.waiting.delete(url);
        this.pending--;
        if (held) this.holding--;
        if (this.stopped) return;
        for (const s of list ?? []) this.refresh(s);
        this.updateHold();
        this.checkReady();
      });
    }
    if (this.current) set.add(this.current);
    return undefined;
  }

  // ---------- estilos en linea y atributos ----------

  private inlineOf(el: Element): void {
    if (!el.hasAttributes()) {
      if (this.inlineIds.has(el)) this.dropInline(el);
      return;
    }
    if (el.namespaceURI === SVG_NS) this.svgAttrs(el);
    else this.legacyAttrs(el);
    let rule = '';
    if (el.hasAttribute('style')) {
      const st = (el as HTMLElement).style as CSSStyleDeclaration | undefined;
      const css = st?.cssText;
      if (css) {
        const ctx = this.ctx;
        ctx.important = true;
        ctx.base = document.baseURI;
        rule = processDecls(css, ctx, () => st!);
        ctx.important = false;
      }
    }
    let id = this.inlineIds.get(el);
    if (rule) {
      if (!id) {
        id = this.nextId++;
        this.inlineIds.set(el, id);
      }
      if (el.getAttribute(MARK) !== String(id)) el.setAttribute(MARK, String(id));
      this.inlineRefs.set(id, new WeakRef(el));
      const full = `[${MARK}="${id}"]{${rule}}`;
      if (this.inlineRules.get(id) !== full) {
        this.inlineRules.set(id, full);
        this.inlineDirty = true;
      }
    } else if (id) this.dropInline(el);
  }

  private dropInline(el: Element): void {
    const id = this.inlineIds.get(el);
    if (id && this.inlineRules.delete(id)) {
      this.inlineRefs.delete(id);
      this.inlineDirty = true;
    }
  }

  private attrRule(key: string, rule: () => string | null): void {
    if (this.attrRules.has(key)) return;
    const r = rule();
    this.attrRules.set(key, r ?? '');
    if (r) this.inlineDirty = true;
  }

  private svgAttrs(el: Element): void {
    if (!el.hasAttribute('fill') && !el.hasAttribute('stroke')) return;
    for (const attr of ['fill', 'stroke'] as const) {
      const v = el.getAttribute(attr);
      if (!v) continue;
      this.attrRule(`${attr}|${v}`, () => {
        const c = attrColor(v, 'fg', this.ctx, true);
        const sel = `[${attr}="${CSS.escape(v)}"]`;
        return c ? `:where(svg ${sel},svg${sel}){${attr}:${c}}` : null;
      });
    }
  }

  private legacyAttrs(el: Element): void {
    const name = el.localName;
    if (name !== 'font' && name !== 'body' && !el.hasAttribute('bgcolor')) return;
    const bg = el.getAttribute('bgcolor');
    if (bg) {
      this.attrRule(`bgcolor|${bg}`, () => {
        const c = attrColor(bg, 'bg', this.ctx, false);
        return c ? `:where([bgcolor="${CSS.escape(bg)}"]){background-color:${c}}` : null;
      });
    }
    const fg = name === 'font' ? el.getAttribute('color') : name === 'body' ? el.getAttribute('text') : null;
    if (fg) {
      const attr = name === 'font' ? 'color' : 'text';
      this.attrRule(`${name}|${fg}`, () => {
        const c = attrColor(fg, 'fg', this.ctx, false);
        return c ? `:where(${name}[${attr}="${CSS.escape(fg)}"]){color:${c}}` : null;
      });
    }
  }

  private sweepInline(): void {
    for (const [id, ref] of this.inlineRefs) {
      const el = ref.deref();
      if (!el || !el.isConnected) {
        this.inlineRefs.delete(id);
        if (this.inlineRules.delete(id)) this.inlineDirty = true;
      }
    }
  }

  private flushInline(): void {
    if (!this.inlineDirty || this.stopped) return;
    this.inlineDirty = false;
    let text = '';
    for (const r of this.attrRules.values()) if (r) text += r + '\n';
    for (const r of this.inlineRules.values()) text += r + '\n';
    this.inline.textContent = text;
  }

  // nuestras hojas deben ser las ultimas del documento para ganar en la cascada
  private ensureLast(): void {
    if (this.stopped) return;
    const de = document.documentElement;
    if (!de) return;
    // la declaracion de nuestra capa va al principio; el resto de hojas propias, al final
    ensureLayerOrder();
    const own = [this.base, ...(this.order.get(document) ?? []).map((s) => s.out), this.inline];
    let ok = this.inline.parentNode === de && !this.inline.nextElementSibling;
    for (let i = 0; ok && i < own.length - 1; i++) ok = own[i].nextElementSibling === own[i + 1];
    if (!ok) de.append(...own);
  }
}
