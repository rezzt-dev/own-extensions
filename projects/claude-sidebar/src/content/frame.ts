// se inyecta en claude.ai pero solo actua dentro del panel: marco hijo directo de sidebar.html.
// informa al panel de la url actual (para «abrir en pestaña», «recargar» y reanudar el ultimo chat).
// en las pestañas normales de claude.ai sale en la primera linea y no deja nada en memoria.
import { type BgMessage, MSG_BG, MSG_PING, MSG_URL, type UrlMessage } from '../shared/claude';

(() => {
  if (window === window.top || window.parent !== window.top) return;

  // origen del panel, sin la barra final (chrome-extension://<id> o moz-extension://<uuid>)
  const panel = chrome.runtime.getURL('').replace(/\/$/, '');
  // chrome expone el origen de los antecesores: si el padre no es el panel, no se hace nada
  const ancestors = (location as { ancestorOrigins?: DOMStringList }).ancestorOrigins;
  if (ancestors?.length && ancestors[0] !== panel) return;

  let last = '';
  const report = (force = false) => {
    const url = location.href;
    if (!force && url === last) return;
    last = url;
    const msg: UrlMessage = { type: MSG_URL, url };
    try {
      window.parent.postMessage(msg, panel);
    } catch {
      // el panel se ha cerrado o ha navegado
    }
  };

  // fondo real de la pagina (cambia con el tema claro u oscuro de claude.ai): el panel lo copia en su barra
  let lastBg = '';
  const opaque = (c: string) => c && c !== 'transparent' && !/,\s*0\)$/.test(c) && !/\/\s*0\)$/.test(c);
  const reportBg = () => {
    const body = document.body ? getComputedStyle(document.body).backgroundColor : '';
    const bg = opaque(body) ? body : getComputedStyle(document.documentElement).backgroundColor;
    if (!opaque(bg) || bg === lastBg) return;
    lastBg = bg;
    const msg: BgMessage = { type: MSG_BG, bg };
    try {
      window.parent.postMessage(msg, panel);
    } catch {
      // el panel se ha cerrado o ha navegado
    }
  };

  report();
  reportBg();
  // el tema se aplica con clases o atributos en <html> y <body>; solo se vigilan esos atributos, sin subtree
  const themeWatch = new MutationObserver(reportBg);
  themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme', 'data-mode'] });
  if (document.body) themeWatch.observe(document.body, { attributes: true, attributeFilter: ['class', 'style', 'data-theme', 'data-mode'] });
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', reportBg);
  window.addEventListener('load', reportBg, { once: true });

  // claude.ai es una spa: la api navigation avisa de cada pushState; donde no existe, el cambio de <title>
  // acompaña a la navegacion. el observador vigila solo <head> y compara una cadena por lote de cambios
  const nav = (window as { navigation?: EventTarget }).navigation;
  if (nav) nav.addEventListener('currententrychange', () => report());
  else new MutationObserver(() => report()).observe(document.head, { childList: true, subtree: true, characterData: true });
  window.addEventListener('popstate', () => report());

  // el panel pide la url exacta antes de abrirla en una pestaña
  window.addEventListener('message', (e: MessageEvent) => {
    if (e.source === window.parent && e.origin === panel && (e.data as { type?: unknown })?.type === MSG_PING) {
      report(true);
      reportBg();
    }
  });
})();
