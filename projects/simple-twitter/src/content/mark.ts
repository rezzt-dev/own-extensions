// marca elementos de x.com con atributos propios (data-st-*) para que twitter.css los pueda ocultar
// o ensanchar. funciona con la web clásica (data-testid) y con la nueva de 2026 (Tailwind, sin testids),
// donde solo hay pistas estables: nav, href, role=tab, article, div[id^="urt:"] y la posición.
// una sola pasada por fotograma como mucho, sin setInterval.

const MARK_ATTRS = [
  'data-st-main',
  'data-st-primary',
  'data-st-sidebar',
  'data-st-nav',
  'data-st-hide-nav',
  'data-st-hide-tab',
  'data-st-hide-float',
] as const;
type MarkAttr = (typeof MARK_ATTRS)[number];

const marked = new Map<MarkAttr, Set<Element>>();

const BAD_HREF = /(^|\/)(explore|connect_people|calls|grok|history|studio|articles|premium|verified|settings)(\/|$|[?])/i;
const BAD_LABEL = /^(explorar|explore|seguir|follow|llamadas|calls|grok|historia|history|estudio para crear.*|creator studio|studio|art[ií]culos|articles|premium|m[aá]s opciones|more options|more)$/i;
const HOME_TAB = /^(para ti|for you|siguiendo|following)$/i;
const SIDEBAR_TEXT = /suscr[ií]bete a premium|subscribe to premium|qu[eé] est[aá] pasando|what'?s happening|a qui[eé]n seguir|who to follow|tendencias|trending/i;

function labelOf(el: Element): string {
  const text = (el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent || '').replace(/\s+/g, ' ').trim();
  return text;
}

function findNav(): Element | null {
  const navs = Array.from(document.querySelectorAll('header[role="banner"], nav'));
  return (
    navs.find(
      (n) =>
        n.querySelector('a[href="/home"], a[href$="/home"], a[href^="/messages"], a[href^="/i/chat"], svg[data-icon="icon-person"]') ||
        n.querySelector('a[href*="explore"], a[href*="notifications"]'),
    ) ||
    navs[0] ||
    null
  );
}

function findPrimary(main: Element | null): Element | null {
  const classic = document.querySelector('[data-testid="primaryColumn"]');
  if (classic) return classic;
  const old = document.querySelector('[data-st-primary]');
  const start = document.querySelector('div[id^="urt:"]') || main?.querySelector('article');
  if (!start) return old;
  // en la web nueva (data-app-version) main es solo la columna de la cronología
  if (document.documentElement.hasAttribute('data-app-version')) {
    const ownMain = start.closest('main');
    if (ownMain) return ownMain;
  }
  let col: Element = start;
  while (col.parentElement && col.parentElement !== main && col.parentElement !== document.body) {
    const parent = col.parentElement;
    const hasPeer = Array.from(parent.children).some((c) => c !== col && c.getBoundingClientRect().width > 80);
    if (hasPeer) break;
    col = parent;
  }
  // si la cronología está oculta (showFeed apagado), su tamaño es 0 y no se puede medir
  if (col.getBoundingClientRect().width === 0 && old) return old;
  return col;
}

function sidebarLike(el: Element): boolean {
  if (el.matches('nav, header, main, body, html, script, style, template')) return false;
  // no se exige que sea visible: si la extensión ya lo ocultó, su tamaño es 0 pero su contenido sigue en el dom
  if (el.querySelector('form[role="search"], input[type="search"], input[role="combobox"], [role="search"]')) return true;
  const text = (el.textContent || '').slice(0, 4000);
  return SIDEBAR_TEXT.test(text);
}

function findSidebar(primary: Element | null, main: Element | null): Element[] {
  const out = new Set<Element>();
  const classic = document.querySelector('[data-testid="sidebarColumn"]');
  if (classic) out.add(classic);
  for (const old of Array.from(document.querySelectorAll('[data-st-sidebar]'))) {
    if (old.isConnected && sidebarLike(old)) out.add(old);
  }
  if (primary) {
    const parent = primary.parentElement;
    if (parent) {
      for (const sib of Array.from(parent.children)) {
        if (sib === primary || primary.contains(sib) || sib.contains(primary)) continue;
        if (sidebarLike(sib)) out.add(sib);
      }
    }
  }
  for (const el of Array.from(document.querySelectorAll('aside'))) {
    if (primary && (el.contains(primary) || primary.contains(el))) continue;
    if (sidebarLike(el)) out.add(el);
  }
  // si el panel derecho no es hermano directo de la cronología, se busca por su buscador o sus títulos
  const clues: Element[] = [];
  for (const el of Array.from(
    document.querySelectorAll('input[type="search"], input[role="combobox"], input[placeholder*="Buscar" i], input[placeholder*="Search" i], [role="search"]'),
  )) {
    clues.push(el);
  }
  for (const el of Array.from(document.querySelectorAll('h1, h2, h3, [role="heading"]'))) {
    if (SIDEBAR_TEXT.test(labelOf(el))) clues.push(el);
  }
  for (const clue of clues) {
    if (primary && (primary.contains(clue) || clue.contains(primary))) continue;
    const old = clue.closest('[data-st-sidebar]');
    if (old && sidebarLike(old)) {
      out.add(old);
      continue;
    }
    let node: Element | null = clue;
    let best: Element | null = null;
    for (let depth = 0; node && depth < 10 && node !== document.body && node !== main; depth++, node = node.parentElement) {
      if (primary && node.contains(primary)) break;
      const r = node.getBoundingClientRect();
      const hidden = r.width === 0 && r.height === 0;
      if (hidden || (r.width >= 180 && r.width <= 640 && r.height >= 24)) best = node;
    }
    if (best) out.add(best);
  }
  return Array.from(out);
}

function markNav(nav: Element | null, add: (a: MarkAttr, el: Element) => void): void {
  if (!nav) return;
  add('data-st-nav', nav);
  for (const item of Array.from(nav.querySelectorAll('a[href], button, [role="button"]'))) {
    const href = item.getAttribute('href') || '';
    const label = labelOf(item);
    if (BAD_HREF.test(href) || BAD_LABEL.test(label)) {
      const row = item.closest('li, [role="listitem"]') || item;
      add('data-st-hide-nav', row);
    }
  }
}

function markTabs(main: Element | null, primary: Element | null, add: (a: MarkAttr, el: Element) => void): void {
  const scope = primary || main || document;
  let tabs = Array.from(scope.querySelectorAll('[role="tab"]'));
  if (!tabs.length) tabs = Array.from(document.querySelectorAll('[role="tab"]'));
  const isHome =
    tabs.some((t) => HOME_TAB.test(labelOf(t))) ||
    location.pathname === '/home' ||
    !!document.querySelector('a[role="tab"][href^="/home"]');
  if (isHome) {
    for (const tab of tabs) {
      const label = labelOf(tab);
      if (HOME_TAB.test(label)) continue;
      // se oculta la fila entera de la pestaña, no solo el texto
      let row: Element = tab;
      for (let depth = 0; depth < 4; depth++) {
        const parent = row.parentElement;
        if (!parent || parent === document.body || parent === main) break;
        if (parent.querySelectorAll('[role="tab"]').length > 1) break;
        if (parent.getBoundingClientRect().height > 160) break;
        row = parent;
      }
      add('data-st-hide-tab', row);
    }
    // botón «+» o «añadir columna» junto a las pestañas
    const parents = new Set<Element>();
    for (const tab of tabs) if (tab.parentElement) parents.add(tab.parentElement);
    for (const parent of parents) {
      for (const el of Array.from(parent.querySelectorAll('button, a'))) {
        if (el.matches('[role="tab"]')) continue;
        const label = labelOf(el);
        const href = el.getAttribute('href') || '';
        if (label === '+' || label === '＋' || /add column|a[nñ]adir columna|home-feed-config/i.test(`${label} ${href}`)) {
          add('data-st-hide-tab', el);
        }
      }
    }
  }
  for (const el of Array.from(document.querySelectorAll('a[href*="home-feed-config"], button[data-testid="homeFeedConfig"], [data-testid="homeFeedConfig"]'))) {
    add('data-st-hide-tab', el);
  }
}

function fixedAncestor(el: Element): Element | null {
  let node: Element | null = el;
  for (let depth = 0; node && depth < 8 && node !== document.body; depth++, node = node.parentElement) {
    const style = getComputedStyle(node);
    if (style.position === 'fixed') {
      const r = node.getBoundingClientRect();
      return r.width < 320 && r.height < 320 ? node : el;
    }
  }
  return null;
}

function markFloating(nav: Element | null, add: (a: MarkAttr, el: Element) => void): void {
  const selectors = [
    '[data-testid="GrokDrawer"]',
    '[data-testid="DMDrawer"]',
    '[data-testid="chat-drawer-root"]',
    '[data-testid="chat-drawer-main"]',
    'button[aria-label*="Grok" i]',
    'button[aria-label*="Chat" i]',
    'button[aria-label*="Mensaje" i]',
    'button[aria-label*="Message" i]',
    'a[aria-label*="Grok" i]',
    'a[aria-label*="Chat" i]',
    'a[aria-label*="Mensaje" i]',
    'svg[data-icon*="grok" i]',
    'svg[data-icon*="chat" i]',
    'svg[data-icon*="message" i]',
  ];
  const candidates = new Set<Element>();
  for (const sel of selectors) for (const el of Array.from(document.querySelectorAll(sel))) candidates.add(el);
  let found = false;
  // si ya estaban marcados y ocultos, su tamaño es 0: se conserva la marca
  for (const old of Array.from(document.querySelectorAll('[data-st-hide-float]'))) {
    if (old.isConnected && getComputedStyle(old).position === 'fixed') {
      add('data-st-hide-float', old);
      found = true;
    }
  }
  for (const el of candidates) {
    if (nav && nav.contains(el)) continue;
    const clickable = el.closest('button, a, [role="button"]') || el;
    const already = clickable.closest('[data-st-hide-float]');
    if (already) {
      add('data-st-hide-float', already);
      found = true;
      continue;
    }
    const r = clickable.getBoundingClientRect();
    const fixed = fixedAncestor(clickable);
    if (fixed && r.right > innerWidth * 0.5 && r.bottom > innerHeight * 0.5) {
      add('data-st-hide-float', fixed);
      found = true;
    } else if (el.matches('[data-testid="GrokDrawer"], [data-testid="DMDrawer"], [data-testid="chat-drawer-root"]')) {
      add('data-st-hide-float', el);
      found = true;
    }
  }
  // si no tenían etiqueta reconocible, se oculta cualquier botón pequeño fijo de la esquina inferior derecha
  if (!found) {
    for (const btn of Array.from(document.querySelectorAll('button'))) {
      const r = btn.getBoundingClientRect();
      if (r.width < 120 && r.height < 120 && r.right > innerWidth - 160 && r.bottom > innerHeight - 160) {
        const fixed = fixedAncestor(btn);
        if (fixed) {
          add('data-st-hide-float', fixed);
          found = true;
        }
      }
    }
  }
}

function scan(): void {
  const next = new Map<MarkAttr, Set<Element>>();
  for (const attr of MARK_ATTRS) next.set(attr, new Set());
  const add = (attr: MarkAttr, el: Element | null) => {
    if (el) next.get(attr)!.add(el);
  };

  const main = document.querySelector('main[role="main"], main');
  add('data-st-main', main);
  const primary = findPrimary(main);
  add('data-st-primary', primary);
  for (const sib of findSidebar(primary, main)) add('data-st-sidebar', sib);
  const nav = findNav();
  markNav(nav, add);
  markTabs(main, primary, add);
  markFloating(nav, add);

  for (const attr of MARK_ATTRS) {
    const prev = marked.get(attr) || new Set<Element>();
    const now = next.get(attr)!;
    for (const el of prev) if (!now.has(el)) el.removeAttribute(attr);
    for (const el of now) if (!prev.has(el)) el.setAttribute(attr, '');
    marked.set(attr, now);
  }
}

let scheduled = false;
function schedule(): void {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(() => {
    scheduled = false;
    scan();
  });
}

export function markCount(): number {
  return document.querySelectorAll(
    '[data-st-main], [data-st-primary], [data-st-sidebar], [data-st-nav], [data-st-hide-nav], [data-st-hide-tab], [data-st-hide-float]',
  ).length;
}

export function startMarking(): void {
  const start = () => {
    scan();
    const observer = new MutationObserver(schedule);
    observer.observe(document.documentElement, { childList: true, subtree: true });
  };
  if (document.documentElement) start();
  else document.addEventListener('readystatechange', () => document.documentElement && start(), { once: true });
}
