// localiza por geometria, no por nombre de clase, los contenedores que limitan el ancho de linkedin.
// linkedin genera sus clases (p. ej. «cvaki6») y cambian con cada despliegue; la estructura no:
//   main > ... > contenedor con max-width (~1128 px) > ... > rejilla de columnas fijas (24 × 24 px)
// el script solo pone marcas; quien ensancha es layout.css, y siempre bajo :root[data-lfw~=...]:
//   data-lfw-box="cap"   contenedor con tope de ancho        → ancho elegido en el popup
//   data-lfw-box="fill"  envoltorios intermedios del mismo ancho → 100 %
//   data-lfw-grid        rejilla de pistas fijas; --lfw-cols guarda su plantilla con la columna principal flexible
//   data-lfw-grow        en una fila flex, la columna mas ancha crece
//   data-lfw-nav         contenedor con tope de la barra superior
// no se borran marcas al apagar: sin el atributo de <html> el css no hace nada.

const MIN = 600; // por debajo no es un contenedor de pagina
const SLACK = 40; // diferencia minima con el padre para considerar que hay tope
const MAX_DEPTH = 14;
const MAX_LEVEL = 60;

const isElement = (n: Element | null): n is HTMLElement => !!n && n instanceof HTMLElement;
const width = (el: Element) => el.getBoundingClientRect().width;
const px = (v: string) => parseFloat(v) || 0;

/** padre que participa en la maquetacion (se saltan los display: contents) */
function layoutParent(el: Element): Element | null {
  let p = el.parentElement;
  while (p && getComputedStyle(p).display === 'contents') p = p.parentElement;
  return p;
}

function innerWidth(el: Element): number {
  const cs = getComputedStyle(el);
  return el.clientWidth - px(cs.paddingLeft) - px(cs.paddingRight);
}

/**
 * contenedor con tope: bastante mas estrecho que el hueco de su padre y centrado en el (margin: auto).
 * lo de centrado descarta elementos anchos pegados a un lado, como el buscador de la barra superior.
 */
function isCapped(el: Element): boolean {
  const p = layoutParent(el);
  if (!p) return false;
  const r = el.getBoundingClientRect();
  if (r.width < MIN) return false;
  const pcs = getComputedStyle(p);
  const pr = p.getBoundingClientRect();
  const left = r.left - (pr.left + p.clientLeft + px(pcs.paddingLeft));
  const right = pr.left + p.clientLeft + p.clientWidth - px(pcs.paddingRight) - r.right;
  return left + right > SLACK && Math.abs(left - right) <= SLACK;
}

/** hijos que ocupan sitio en la maquetacion (sin ocultos ni posicionados) */
function inFlow(el: Element): Element[] {
  return [...el.children].filter((c) => {
    if (width(c) === 0) return false;
    const pos = getComputedStyle(c).position;
    return pos !== 'absolute' && pos !== 'fixed';
  });
}

/** varias columnas de verdad (no una fila de iconos o botones): dos o mas hijos de al menos 150 px */
function isColumns(el: Element): boolean {
  const kids = inFlow(el);
  return kids.length > 1 && kids.every((c) => width(c) >= 150);
}

function widestChild(el: Element): Element | null {
  let best: Element | null = null;
  let bw = 0;
  for (const c of el.children) {
    const w = width(c);
    if (w > bw) {
      bw = w;
      best = c;
    }
  }
  return best;
}

/**
 * barra superior: el <header> pegado arriba de la pagina o, si no lo hay, el bloque alto que contiene
 * el enlace de «mi red». en el diseño nuevo no hay clases estables ni enlace «/mynetwork/» con barra final.
 */
function navRoot(): Element | null {
  for (const h of document.querySelectorAll('header')) {
    const r = h.getBoundingClientRect();
    if (r.top > -5 && r.top < 100 && r.height >= 30 && r.height <= 160 && r.width >= MIN) return h;
  }
  for (const a of document.querySelectorAll('a[href*="/mynetwork"]')) {
    const t = a.getBoundingClientRect().top;
    if (t < 0 || t >= 100) continue;
    let el: Element = a;
    while (el.parentElement && el.parentElement !== document.body && el.parentElement.getBoundingClientRect().height <= 160) el = el.parentElement;
    return el;
  }
  return null;
}

/**
 * recorrido en anchura desde root por las ramas anchas, recogiendo todos los contenedores con tope
 * (no se entra en ellos). en el perfil hay varios hermanos (cabecera, rejilla y pie) y en el feed
 * hay topes en distintos niveles. los display: contents miden 0 px pero se atraviesan, y se saltan
 * las capas fijas (dialogos, chats) y la barra superior, que se trata aparte.
 */
function findCaps(root: Element, exclude: Element | null): Element[] {
  const caps: Element[] = [];
  let level: Element[] = [root];
  for (let d = 0; d < MAX_DEPTH && level.length; d++) {
    const next: Element[] = [];
    const visit = (el: Element) => {
      for (const c of el.children) {
        if (exclude && (c === exclude || exclude.contains(c))) continue;
        const cs = getComputedStyle(c);
        if (cs.display === 'contents') {
          visit(c);
          continue;
        }
        if (cs.position === 'fixed' || width(c) < MIN) continue;
        if (c.getAttribute('data-lfw-box') === 'cap' || isCapped(c)) caps.push(c);
        else next.push(c);
      }
    };
    for (const el of level) visit(el);
    level = next.slice(0, MAX_LEVEL);
  }
  return caps;
}

/**
 * plantilla de columnas con la columna principal flexible: las pistas que ocupa el hijo mas ancho
 * pasan de «24px» a «minmax(0, 1fr)»; las laterales conservan su ancho. se mantienen los nombres de linea.
 */
function gridTemplate(grid: Element, cs: CSSStyleDeclaration): string | null {
  const raw = cs.gridTemplateColumns;
  const tokens = raw.match(/\[[^\]]*\]|[^\s[\]]+/g) ?? [];
  const tracks = tokens.filter((t) => !t.startsWith('['));
  if (tracks.length < 2 || !tracks.every((t) => /^[\d.]+px$/.test(t))) return null;
  const sizes = tracks.map(px);
  const gap = px(cs.columnGap);
  const total = sizes.reduce((a, b) => a + b, 0) + gap * (sizes.length - 1);
  const free = Math.max(0, innerWidth(grid) - total);
  const jc = cs.justifyContent;
  const offset = /center/.test(jc) ? free / 2 : /end|right/.test(jc) ? free : 0;
  const rect = grid.getBoundingClientRect();
  const x0 = rect.left + px(cs.borderLeftWidth) + px(cs.paddingLeft) + offset;
  const starts: number[] = [];
  let x = x0;
  for (const s of sizes) {
    starts.push(x);
    x += s + gap;
  }
  const ends = starts.map((s, i) => s + sizes[i]);
  const nearest = (list: number[], v: number) => list.reduce((bi, cur, i) => (Math.abs(cur - v) < Math.abs(list[bi] - v) ? i : bi), 0);

  const main = widestChild(grid);
  if (!main) return null;
  const r = main.getBoundingClientRect();
  const from = nearest(starts, r.left);
  const to = nearest(ends, r.right);
  if (to < from) return null;

  let i = 0;
  return tokens
    .map((t) => {
      if (t.startsWith('[')) return t;
      const k = i++;
      return k >= from && k <= to ? 'minmax(0, 1fr)' : t;
    })
    .join(' ');
}

function scanMain(nav: Element | null): boolean {
  // desde <body>: en el feed nuevo <main> envuelve toda la pagina, pero en mensajes es la columna interior
  const root = document.body;
  if (!root) return false;
  // pagina clasica scaffold-layout: layout.css ya ensancha su contenedor
  const classic = root.querySelector('.scaffold-layout__inner');
  const caps = classic ? [classic] : findCaps(root, nav);
  if (!caps.length) return false;
  // primero se mide todo con la maquetacion original y despues se marca
  const plans = caps.map(plan);
  caps.forEach((cap, i) => apply(cap, plans[i]));
  fillColumns(nav);
  return true;
}

/**
 * dentro de la columna principal ya ensanchada, los bloques centrados con ancho fijo (tarjetas de 555 px,
 * por ejemplo) se dejarian estrechos: pasan a ocupar toda la columna. solo la principal, no las laterales.
 */
function fillColumns(nav: Element | null): void {
  for (const g of document.querySelectorAll('[data-lfw-grid], [data-lfw-grow]')) {
    const col = g.hasAttribute('data-lfw-grid') ? widestChild(g) : g;
    if (!col) continue;
    for (const c of findCaps(col, nav)) if (!c.hasAttribute('data-lfw-box')) c.setAttribute('data-lfw-box', 'fill');
  }
}

interface Plan {
  fills: Element[];
  grids: { el: HTMLElement; cols: string }[];
  grows: Element[];
}

function plan(cap: Element): Plan {
  // se baja por el hijo mas ancho: envoltorios del mismo ancho que el tope («fill») y hasta dos
  // niveles de maquetacion (p. ej. mensajes: columnas de pagina y, dentro, lista + conversacion)
  const fills: Element[] = [];
  const grids: { el: HTMLElement; cols: string }[] = [];
  const grows: Element[] = [];
  let refW = width(cap);
  let inCap = true;
  let layouts = 0;
  let el: Element = cap;
  for (let d = 0; d < MAX_DEPTH; d++) {
    const cs = getComputedStyle(el);
    let handled = false;
    if (/grid/.test(cs.display) && isElement(el) && isColumns(el)) {
      if (el.hasAttribute('data-lfw-grid')) handled = true;
      else {
        const cols = gridTemplate(el, cs);
        if (cols) {
          grids.push({ el, cols });
          handled = true;
        }
      }
    } else if (/flex/.test(cs.display) && cs.flexDirection.startsWith('row') && isColumns(el)) {
      const g = widestChild(el);
      if (g) grows.push(g);
      handled = true;
    }
    const next = widestChild(el);
    if (!next) break;
    if (handled) {
      if (++layouts >= 2) break;
      inCap = false;
      refW = width(next);
      el = next;
      continue;
    }
    if (width(next) < refW - SLACK - 64) break;
    if (inCap && next !== cap && !next.hasAttribute('data-lfw-box')) fills.push(next);
    el = next;
  }

  return { fills, grids, grows };
}

function apply(cap: Element, p: Plan): void {
  cap.setAttribute('data-lfw-box', 'cap');
  for (const f of p.fills) f.setAttribute('data-lfw-box', 'fill');
  for (const g of p.grids) {
    g.el.style.setProperty('--lfw-cols', g.cols);
    g.el.setAttribute('data-lfw-grid', '');
  }
  for (const g of p.grows) g.setAttribute('data-lfw-grow', '');
}

function scanNav(nav: Element | null): boolean {
  if (!nav) return false;
  const caps = isCapped(nav) ? [nav] : findCaps(nav, null);
  for (const c of caps) c.setAttribute('data-lfw-nav', '');
  return caps.length > 0;
}

export interface FitOptions {
  main: boolean;
  nav: boolean;
}

/** busca y marca los contenedores (idempotente); devuelve true si encontro todo lo pedido */
export function fit(opts: FitOptions): boolean {
  // por debajo de 1200 px linkedin apila las columnas: no se mide nada
  if (window.innerWidth < 1200) return false;
  const nav = navRoot();
  const okNav = !opts.nav || scanNav(nav);
  const okMain = !opts.main || scanMain(nav);
  return okNav && okMain;
}
