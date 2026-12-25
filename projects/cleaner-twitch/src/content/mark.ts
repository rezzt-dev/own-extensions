import type { Settings } from '../shared/settings';

// marca con atributos propios (data-ct-*) los elementos de Twitch que twitch.css oculta o
// reordena. los selectores por atributo (data-a-target, clases semánticas) van en el css;
// aquí solo se resuelve lo que depende del texto o de la estructura (portada, panel lateral,
// barra superior, banners patrocinados, botones de donación y metas del streamer).
// un único MutationObserver hace como mucho una pasada por fotograma, sin setInterval, y
// ignora los cambios del chat, del reproductor y de los avisos flotantes.

type HideToken = 'top' | 'side' | 'home' | 'promo' | 'donation' | 'goal';

// zonas que cambian muchas veces por segundo y no contienen nada que marcar
const SKIP_SEL =
  '[data-a-target="chat-scroller"], .chat-scroller, [data-test-selector="chat-scroller"], ' +
  '[data-a-target="chat-room-component-layout"], .stream-chat, ' +
  '[data-a-target="video-player"], [data-test-selector="video-player"], .video-player, [role="tooltip"]';

const CARD_SEL =
  'a[data-a-target="preview-card-channel-link"], a[data-test-selector="preview-card"], [data-a-target="preview-card"]';
const HEADING_SEL = 'h1, h2, h3, h4, h5, [role="heading"]';
const HOME_TITLE_SEL = `${HEADING_SEL}, [class*="shelf" i] [class*="title" i], [data-a-target*="shelf" i] [class*="title" i], [data-test-selector*="shelf" i] [class*="title" i], [class*="shelf-title" i], [data-a-target*="shelf-title" i]`;

const KEEP_HOME_RE =
  /canales en directo que (?:podr[ií]an gustarte|te podr[ií]an gustar)|live channels we think you.?ll like/i;
// sin sesión iniciada la sección equivalente se titula de otra forma
const KEEP_HOME_GUEST_RE = /^(?:en directo en twitch|live on twitch)$/i;
const SIDE_HIDE_RE = /^(?:canales en directo|live channels|categor[ií]as recomendadas|recommended categories)\b/i;
const FOLLOWED_RE = /^(?:canales que sigo|canales seguidos|followed channels)\b/i;
const SHOW_MORE_RE = /^(?:mostrar|ver)\s+m[aá]s\b|^show\s+more\b/i;
const MAX_HOME_MORE = 4;
const MAX_SIDE_MORE = 2;
const SPONSOR_RE = /presentado por|patrocinado|sponsored by|sponsored|advertisement|publicidad/i;
const PROMO_ATTR_RE = /prime-offers|prime-sub-upsell|promo-banner|sponsored|sponsor|channel-skin/i;
const GOAL_TITLE_RE = /^(?:metas? de\b|metas? del canal\b|.{1,40}['’]s? (?:stream |channel )?goals?$|objetivo plus\b|stream goals?\b|channel goals?\b)/i;
// tarjetas y títulos de directos: su texto lo escribe el streamer y puede decir «subs» o «bits»
const STREAM_TEXT_SEL =
  '[data-ct-card], article, .shelf-card__impression-wrapper, [data-a-target="stream-title"], [data-a-target^="preview-card"]';
const DONATE_RE = /suscrib|suscrip|subscribe|subscription|regalar|gift|bits|cheer|dona|donat|subs\b/i;
const KEEP_CONTROL_RE = /seguir|siguiendo|follow|following|notific|compartir|share|guardar|save/i;

function parentOf(el: Element): Element | null {
  return el.parentElement;
}

function labelOf(el: Element): string {
  const aria = el.getAttribute('aria-label') || el.getAttribute('title') || '';
  const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
  return (aria || text).slice(0, 200);
}

function inSkip(node: Node | null): boolean {
  if (!node) return false;
  const el = node.nodeType === 1 ? (node as Element) : node.parentElement;
  if (!el) return false;
  try {
    return !!el.closest(SKIP_SEL);
  } catch {
    return false;
  }
}

function addHide(el: Element | null, token: HideToken): void {
  if (!el || el === document.body || el === document.documentElement) return;
  if (el.matches('html, body, #root, .root, main')) return;
  if (el.hasAttribute('data-ct-keep')) return;
  const cur = el.getAttribute('data-ct-hide') || '';
  if (!cur) {
    el.setAttribute('data-ct-hide', token);
    return;
  }
  const parts = cur.split(/\s+/);
  if (!parts.includes(token)) el.setAttribute('data-ct-hide', `${cur} ${token}`);
}

function clearHide(el: Element | null, token: HideToken): void {
  if (!el) return;
  const cur = el.getAttribute('data-ct-hide');
  if (!cur) return;
  const parts = cur.split(/\s+/).filter((p) => p && p !== token);
  if (parts.length) el.setAttribute('data-ct-hide', parts.join(' '));
  else el.removeAttribute('data-ct-hide');
}

// quita la marca de ocultar de un control conservado y de sus envoltorios hasta la barra
function revealTop(el: Element, nav: Element): void {
  let node: Element | null = el;
  while (node && node !== nav && node !== document.body && !node.matches('html, body, main')) {
    clearHide(node, 'top');
    if (node.querySelector('input, form, .top-nav__logo')) break;
    node = parentOf(node);
  }
}

// sube como mucho unos niveles si el padre solo rodea a este control
function wrapperFor(el: Element, scope: Element): Element {
  let node: Element = el;
  for (let i = 0; i < 3 && node.parentElement && node.parentElement !== scope && node.parentElement !== document.body; i++) {
    const p = node.parentElement;
    if (p.querySelector('img, input, form, .top-nav__logo')) break;
    if (p.querySelectorAll('a[href], button, [role="button"], [role="search"]').length > 1) break;
    node = p;
  }
  return node;
}

// ---------- barra superior ----------

function inSearch(el: Element): boolean {
  return !!el.closest(
    'form, .top-nav__search-container, .top-nav__search, .search-box, [role="search"], [data-a-target="search-input"], [data-test-selector="search-input"]',
  );
}

function hasAvatar(el: Element): boolean {
  return !!el.querySelector(
    'img[src*="jtv_user_pictures"], img[src*="profile_image-"], img[src*="user-default-pictures"], img[src*="jtvnw.net"], ' +
      'img[class*="avatar" i], [class*="avatar" i]',
  );
}

// controles de perfil o avatar aunque la imagen todavía no haya cargado o no tenga clase
function isProfileControl(el: Element): boolean {
  if (
    el.matches(
      '[data-a-target*="user-menu" i], [data-a-target*="avatar" i], [data-a-target*="profile" i], ' +
        '[data-test-selector*="user-menu" i], [data-test-selector*="avatar" i], [data-test-selector*="profile" i]',
    )
  ) {
    return true;
  }
  const txt = `${el.getAttribute('aria-label') || ''} ${el.getAttribute('title') || ''}`;
  return /perfil|profile|cuenta|account|men[uú] de usuario|user menu|avatar/i.test(txt);
}

function topKeep(el: Element): boolean {
  if (inSearch(el)) return true;
  if (el.closest('.top-nav__logo')) return true;
  if (el.matches('a[href="/"]') || el.closest('a[href="/"]')) return true;
  if (el.querySelector('input')) return true;
  if (hasAvatar(el) || isProfileControl(el)) return true;
  const href = el.getAttribute('href') || '';
  if (/\/(login|signup)(\/|$|\?)/i.test(href)) return true;
  return /^(?:iniciar sesi[oó]n|log in|registrarse|sign up)$/i.test(labelOf(el));
}

function markTopNav(): void {
  const nav = document.querySelector<HTMLElement>('.top-nav, [data-a-target="top-nav-container"]');
  if (!nav) return;
  const items = Array.from(nav.querySelectorAll<HTMLElement>('a[href], button, [role="button"]'));

  // el avatar es el control visible más a la derecha de la barra: se conserva siempre
  let rightmost: Element | null = null;
  let maxRight = -Infinity;
  for (const el of items) {
    if (inSearch(el) || el.closest('.top-nav__logo') || el.matches('a[href="/"]')) continue;
    const href = el.getAttribute('href') || '';
    const label = labelOf(el);
    if (/\/(login|signup)(\/|$|\?)/i.test(href) || /^(?:iniciar sesi[oó]n|log in|registrarse|sign up)$/i.test(label)) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (r.right > maxRight) {
      maxRight = r.right;
      rightmost = el;
    }
  }

  for (const el of items) {
    if (topKeep(el) || el === rightmost || (rightmost && el.contains(rightmost))) {
      revealTop(el, nav);
      if (rightmost && el.contains(rightmost) && rightmost !== el) revealTop(rightmost, nav);
      continue;
    }
    addHide(wrapperFor(el, nav), 'top');
  }
}

// ---------- panel lateral ----------

// pulsaciones de «Mostrar más»: se deduplican por botón y por sección, y no se repiten
// mientras no aumente el contenido de la sección (aunque Twitch cambie el botón por otro igual)
interface MoreState {
  path: string;
  clicks: number;
  count: number;
}

const clickedMore = new WeakSet<Element>();
const sideMore: MoreState = { path: '', clicks: 0, count: 0 };
const homeMore: MoreState = { path: '', clicks: 0, count: 0 };

function showMoreButtons(scope: Element): HTMLElement[] {
  const out: HTMLElement[] = [];
  for (const el of Array.from(scope.querySelectorAll<HTMLElement>('button, [role="button"], a'))) {
    if (el.closest('[data-ct-hide]')) continue;
    if (!SHOW_MORE_RE.test(labelOf(el))) continue;
    const href = el.getAttribute('href');
    if (el.tagName === 'A' && href && href !== '#' && !/^javascript:/i.test(href)) continue;
    out.push(el);
  }
  return out;
}

function clickShowMore(
  scope: Element,
  state: MoreState,
  limit: number,
  countItems: (scope: Element) => number,
  countScope: Element = scope,
): boolean {
  const path = location.pathname;
  if (state.path !== path) {
    state.path = path;
    state.clicks = 0;
    state.count = 0;
  }
  if (state.clicks >= limit) return false;
  const count = countItems(countScope);
  if (state.clicks > 0 && count <= state.count) return false;
  const btn = showMoreButtons(scope).find((el) => !clickedMore.has(el) && !el.hasAttribute('data-ct-clicked'));
  if (!btn) return false;
  clickedMore.add(btn);
  btn.setAttribute('data-ct-clicked', '');
  state.count = count;
  state.clicks++;
  if (state === homeMore) dropNextFocus(scope);
  btn.click();
  return true;
}

// al cargar más, Twitch mueve el foco a la primera tarjeta nueva: le dibuja un marco y desplaza la
// página. si la pulsación fue nuestra y el usuario no ha tocado nada, se deshacen las dos cosas
function dropNextFocus(scope: Element): void {
  const events = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const;
  const scrolls: [Element, number][] = [];
  for (let p: Element | null = scope; p; p = parentOf(p)) {
    if (p.scrollHeight > p.clientHeight) scrolls.push([p, p.scrollTop]);
  }
  const stop = () => {
    window.clearTimeout(timer);
    document.removeEventListener('focusin', onFocus, true);
    for (const name of events) document.removeEventListener(name, stop, true);
  };
  const onFocus = (e: FocusEvent) => {
    const el = e.target;
    stop();
    if (!(el instanceof HTMLElement) || !scope.contains(el)) return;
    el.blur();
    // el navegador desplaza la página después de este evento
    requestAnimationFrame(() => {
      for (const [box, top] of scrolls) box.scrollTop = top;
    });
  };
  const timer = window.setTimeout(stop, 3000);
  document.addEventListener('focusin', onFocus, true);
  for (const name of events) document.addEventListener(name, stop, true);
}

const countLinks = (scope: Element) => scope.querySelectorAll('a[href]').length;
const countCards = (scope: Element) => scope.querySelectorAll(CARD_SEL).length;

function sideContainer(heading: Element, nav: Element): Element | null {
  const direct = heading.closest('.side-nav-section, section');
  if (direct && direct !== nav && nav.contains(direct)) return direct;
  let node: Element | null = heading;
  while (node) {
    const p: Element | null = parentOf(node);
    if (!p || p === nav || p === document.body) break;
    if (p.parentElement === nav || p.matches('.side-nav-section, section')) return p;
    node = p;
  }
  return node && node !== nav ? node : null;
}

function markSideNav(): void {
  const nav = document.querySelector<HTMLElement>('.side-nav, [data-a-target="side-nav-bar"]');
  if (!nav) return;
  const heads = Array.from(nav.querySelectorAll<HTMLElement>(`${HEADING_SEL}, [class*="header" i], [class*="title" i]`));
  for (const h of heads) {
    if (!SIDE_HIDE_RE.test(labelOf(h))) continue;
    addHide(sideContainer(h, nav), 'side');
  }
  // si no queda ninguna sección visible (por ejemplo, sin sesión), el panel no reserva su hueco
  const sections = Array.from(nav.querySelectorAll('.side-nav-section'));
  nav.toggleAttribute('data-ct-empty', sections.length > 0 && sections.every((x) => !!x.closest('[data-ct-hide~="side"]')));

  // los canales seguidos se muestran todos, también los inactivos, sin tener que pulsar «Mostrar más»
  const followed = heads.find((h) => FOLLOWED_RE.test(labelOf(h)));
  if (followed) {
    const section = sideContainer(followed, nav) || nav;
    clickShowMore(nav, sideMore, MAX_SIDE_MORE, countLinks, section);
  }
}

// ---------- portada ----------

function hideTitle(title: Element, keep: Element): void {
  let head: Element = title;
  while (true) {
    const p: Element | null = parentOf(head);
    if (!p || p === keep || p === document.body) break;
    if (p.matches('main') || p.querySelector(CARD_SEL)) break;
    head = p;
  }
  head.setAttribute('data-ct-title', '');
}

function hideSiblingsUp(keep: Element, main: Element): void {
  let cur: Element | null = keep;
  while (cur && cur !== main) {
    const parent: Element | null = parentOf(cur);
    if (!parent || parent === document.body) break;
    for (const sib of Array.from(parent.children)) {
      if (sib === cur || !(sib instanceof HTMLElement)) continue;
      if (sib.matches('script, style, template, link')) continue;
      addHide(sib, 'home');
    }
    if (parent === main) break;
    cur = parent;
  }
}

function markGrid(keep: Element): void {
  const cards = Array.from(keep.querySelectorAll<Element>(CARD_SEL));
  if (!cards.length) return;
  // la fila de tarjetas de Twitch; si cambia de nombre, el ancestro común de todas ellas
  const tower = cards[0].closest('.tw-tower');
  if (!tower && cards.length < 3) return;
  let grid: Element | null = tower && keep.contains(tower) ? tower : cards[0];
  while (grid && !cards.every((c) => grid!.contains(c))) {
    const up: Element | null = parentOf(grid);
    if (!up || up === keep.parentElement) break;
    grid = up;
  }
  if (!grid) return;
  if (grid === keep) {
    const child = Array.from(keep.children).find((c) => cards.every((card) => c.contains(card)));
    if (child) grid = child;
  }
  // limpia marcas antiguas por si Twitch añade tarjetas en otro contenedor al cargar más
  for (const old of Array.from(keep.querySelectorAll('[data-ct-grid], [data-ct-gridwrap]'))) {
    old.removeAttribute('data-ct-grid');
    old.removeAttribute('data-ct-gridwrap');
  }
  grid.setAttribute('data-ct-grid', '');
  let node: Element | null = parentOf(grid);
  while (node && node !== keep.parentElement && node !== document.body && !node.matches('main, #root, .root')) {
    if (node.hasAttribute('data-ct-keep')) break;
    node.setAttribute('data-ct-gridwrap', '');
    if (node === keep) break;
    node = parentOf(node);
  }
}

function markHome(): void {
  const main = document.querySelector<HTMLElement>('main, [data-a-target="home-page"]');
  if (!main) return;
  const heads = Array.from(main.querySelectorAll<HTMLElement>(HOME_TITLE_SEL));
  const title =
    heads.find((h) => KEEP_HOME_RE.test(labelOf(h))) || heads.find((h) => KEEP_HOME_GUEST_RE.test(labelOf(h)));
  if (!title) return;

  // el primer ancestro con alguna tarjeta es la sección que se conserva. no se exige un mínimo:
  // con la sección a medio cargar se acabaría eligiendo el contenedor de todas las secciones
  let keep: Element = title;
  let node: Element | null = title;
  while (node) {
    const p: Element | null = parentOf(node);
    if (!p || p === main || p === document.body) break;
    if (p.querySelector(CARD_SEL)) {
      // la tarjeta es de otra sección: la nuestra aún no ha cargado las suyas
      if (Array.from(p.querySelectorAll(HEADING_SEL)).some((h) => h !== title && !h.closest(CARD_SEL) && !h.closest('article'))) return;
      keep = p;
      break;
    }
    node = p;
  }
  if (keep === title) return;

  const previous = document.querySelector('[data-ct-keep]');
  if (previous && previous !== keep) clearHome();

  keep.setAttribute('data-ct-keep', '');
  hideTitle(title, keep);
  hideSiblingsUp(keep, main);

  // carga más recomendaciones pulsando «Mostrar más» (como mucho 4 veces por navegación)
  clickShowMore(keep, homeMore, MAX_HOME_MORE, countCards);

  markGrid(keep);

  // por si la sección conservada comparte contenedor con otras: se ocultan las demás
  for (const h of heads) {
    if (h === title || keep.contains(h) || h.contains(title)) continue;
    if (h.closest(CARD_SEL)) continue;
    if (!h.matches(HEADING_SEL) && h.closest('[data-ct-title]')) continue;
    let box: Element | null = h;
    while (box) {
      const p: Element | null = parentOf(box);
      if (!p || p === main || p === document.body) break;
      box = p;
      if (p.querySelectorAll(CARD_SEL).length >= 1) break;
    }
    if (box && box !== main && box !== keep && !box.contains(keep)) addHide(box, 'home');
  }
}

// al salir de la portada se quitan sus marcas: Twitch no recarga la página y puede reutilizar nodos
function clearHome(): void {
  for (const el of Array.from(document.querySelectorAll('[data-ct-hide~="home"]'))) clearHide(el, 'home');
  for (const name of ['data-ct-title', 'data-ct-keep', 'data-ct-grid', 'data-ct-gridwrap']) {
    for (const el of Array.from(document.querySelectorAll(`[${name}]`))) el.removeAttribute(name);
  }
}

// ---------- tarjetas de directos: categoría y etiquetas ----------

function markCards(): void {
  const links = document.querySelectorAll<HTMLElement>('a[data-a-target="preview-card-channel-link"]');
  for (const link of Array.from(links)) {
    if (link.closest('[data-ct-card]')) continue;
    let root: HTMLElement | null = link.closest<HTMLElement>(
      'article, [data-a-target="preview-card"], [data-test-selector="preview-card"]',
    );
    if (root && root.querySelectorAll('a[data-a-target="preview-card-channel-link"]').length > 1) root = null;
    if (!root) {
      let node: HTMLElement | null = link.parentElement;
      while (node && node !== document.body && node !== document.documentElement && !node.matches('main, #root')) {
        if (node.querySelectorAll('a[data-a-target="preview-card-channel-link"]').length > 1) break;
        if (node.querySelector('a[data-a-target="preview-card-image-link"], img[src*="previews-ttv"]')) {
          root = node;
          break;
        }
        node = node.parentElement;
      }
    }
    if (root) root.setAttribute('data-ct-card', '');
  }
}

// ---------- banners patrocinados ----------

function promoMarker(el: Element): boolean {
  const attr = `${el.getAttribute('class') || ''} ${el.getAttribute('data-a-target') || ''} ${el.getAttribute('data-test-selector') || ''}`;
  return PROMO_ATTR_RE.test(attr);
}

function markPromos(): void {
  const sel =
    '[class*="banner" i], [data-a-target*="banner" i], [data-test-selector*="banner" i], ' +
    '[class*="promo" i], [data-a-target*="promo" i], [data-test-selector*="promo" i], ' +
    '[class*="sponsor" i], [data-a-target*="sponsor" i], [data-test-selector*="sponsor" i], ' +
    '.prime-offers, [data-a-target="prime-offers"], [data-test-selector="prime-sub-upsell"], [class*="channel-skin" i]';
  const list = new Set<HTMLElement>();
  try {
    for (const el of Array.from(document.querySelectorAll<HTMLElement>(sel))) list.add(el);
  } catch {
    return;
  }
  // banners sin clase semántica: bloques poco profundos de <main> con texto de patrocinio
  for (const el of Array.from(document.querySelectorAll<HTMLElement>('main > *, main > * > *'))) {
    if (list.size > 400) break;
    const text = el.textContent || '';
    if (text.length <= 900 && SPONSOR_RE.test(text)) list.add(el);
  }
  for (const el of Array.from(list)) {
    if (el === document.body || el === document.documentElement || el.matches('main, nav')) continue;
    if (inSkip(el) || el.closest('.top-nav, .side-nav, [data-ct-hide]')) continue;
    if (el.querySelector('main')) continue;
    const marker = promoMarker(el);
    const label = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 400);
    if (!marker && !SPONSOR_RE.test(label)) continue;
    if (el.querySelectorAll(CARD_SEL).length > 2) continue;
    if (el.querySelectorAll('a[href], button').length > 8) continue;
    const r = el.getBoundingClientRect();
    if (r.width > 0 && (r.width < 120 || r.height > 420)) continue;

    let target: Element = el;
    for (let i = 0; i < 2; i++) {
      const p: Element | null = parentOf(target);
      if (!p || p === document.body || p.matches('main, nav, body, html')) break;
      if (inSkip(p) || p.querySelector('main')) break;
      if (p.querySelectorAll(CARD_SEL).length > 2) break;
      if (p.querySelector('h1, h2, h3, h4, h5')) break;
      const pr = p.getBoundingClientRect();
      if (pr.width > 0 && (pr.width < 120 || pr.height > 420)) break;
      target = p;
    }
    addHide(target, 'promo');
  }
}

// ---------- canal: donaciones y metas ----------

function markDonations(): void {
  const scope = document.body;
  for (const el of Array.from(scope.querySelectorAll<HTMLElement>('a[href], button, [role="button"]'))) {
    if (el.closest('.top-nav, .side-nav')) continue;
    if (inSkip(el) || el.closest(STREAM_TEXT_SEL)) continue;
    const label = labelOf(el);
    if (!label || label.length > 90 || !DONATE_RE.test(label)) continue;
    if (KEEP_CONTROL_RE.test(label)) continue;
    addHide(wrapperFor(el, scope), 'donation');
  }
}

function markGoals(): void {
  const scope = document.querySelector<HTMLElement>('main') || document.body;
  const known = scope.querySelectorAll<HTMLElement>(
    '[data-a-target*="channel-goal" i], [data-test-selector*="channel-goal" i], ' +
      '[class*="channel-goal" i], [class*="goal-component" i], [class*="stream-goal" i]',
  );
  for (const el of Array.from(known)) {
    if (el === scope || el.matches('main') || inSkip(el)) continue;
    addHide(el, 'goal');
  }

  const heads = scope.querySelectorAll<HTMLElement>(`${HEADING_SEL}, [class*="title" i], [class*="header" i], strong`);
  for (const h of Array.from(heads)) {
    if (inSkip(h)) continue;
    const text = labelOf(h);
    if (text.length > 80 || !GOAL_TITLE_RE.test(text)) continue;
    // en «Acerca de» las metas van en una columna propia: se oculta solo su bloque
    const column = h.closest('.about-section__actions');
    if (column) {
      addHide(Array.from(column.children).find((c) => c.contains(h)) || null, 'goal');
      continue;
    }
    let box: Element = h;
    let node: Element | null = h;
    for (let i = 0; i < 6 && node; i++) {
      const p: Element | null = parentOf(node);
      if (!p || p === scope || p === document.body || p.querySelector('.about-section__panel')) break;
      box = p;
      if (p.querySelector('[role="progressbar"], progress, [class*="progress" i]')) break;
      node = p;
    }
    if (box === scope || box.matches('main')) continue;
    addHide(box, 'goal');
  }
}

// ---------- observador ----------

function isRelevant(rec: MutationRecord): boolean {
  if (inSkip(rec.target)) return false;
  for (const n of rec.addedNodes) if (!inSkip(n)) return true;
  for (const n of rec.removedNodes) if (!inSkip(n)) return true;
  return false;
}

export class Marker {
  private observer: MutationObserver | null = null;
  private raf = 0;
  private active = false;

  constructor(private readonly getSettings: () => Settings) {}

  start(): void {
    if (this.active) {
      this.schedule();
      return;
    }
    if (!document.documentElement) return;
    this.active = true;
    this.observer = new MutationObserver((recs) => {
      for (const rec of recs) {
        if (isRelevant(rec)) {
          this.schedule();
          break;
        }
      }
    });
    this.observer.observe(document.documentElement, { childList: true, subtree: true });
    window.addEventListener('popstate', this.onNav);
    document.addEventListener('visibilitychange', this.onVisibility);
    this.schedule();
  }

  stop(): void {
    if (!this.active) return;
    this.active = false;
    this.observer?.disconnect();
    this.observer = null;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    window.removeEventListener('popstate', this.onNav);
    document.removeEventListener('visibilitychange', this.onVisibility);
  }

  private readonly onNav = () => this.schedule();
  private readonly onVisibility = () => {
    if (document.visibilityState === 'visible') this.schedule();
  };

  private schedule(): void {
    if (!this.active || this.raf) return;
    this.raf = requestAnimationFrame(() => {
      this.raf = 0;
      if (!this.active || document.hidden) return;
      this.run();
    });
  }

  private run(): void {
    const s = this.getSettings();
    if (!s.enabled) return;
    if (s.topBar) markTopNav();
    if (s.sidebar) markSideNav();
    if (s.cardMeta) markCards();
    if (s.promos) markPromos();
    if (s.donations) markDonations();
    if (s.goals) markGoals();
    const path = location.pathname;
    if (path !== '/' && path !== '') clearHome();
    else if (s.homeOnly) markHome();
  }
}
