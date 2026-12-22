import { loadSettings, sanitize, STORAGE_KEY, tokensFor, type Settings } from '../shared/settings';
import { markCount, startMarking } from './mark';

// todo el trabajo visual lo hace twitter.css, que el navegador aplica desde el manifiesto.
// este script escribe en <html> que piezas están activas (data-st) y reacciona a los cambios
// de ajustes. x.com navega sin recargar, pero el atributo vive en <html> y las reglas css no
// dependen de la ruta, así que no hace falta observar el árbol del dom ni escuchar eventos de
// navegación. solo se vigila el atributo data-st de <html>, porque x.com borra los atributos
// ajenos al hidratar y hay que volver a escribirlo.

function paint(s: Settings): void {
  const el = document.documentElement;
  if (!el) return;
  const tokens = tokensFor(s);
  if (!tokens) el.removeAttribute('data-st');
  else if (el.getAttribute('data-st') !== tokens) el.setAttribute('data-st', tokens);
}

// en document_start es posible que <html> aún no exista: se espera al primer hijo del documento
function whenRoot(cb: () => void): void {
  if (document.documentElement) {
    cb();
    return;
  }
  const mo = new MutationObserver(() => {
    if (!document.documentElement) return;
    mo.disconnect();
    cb();
  });
  mo.observe(document, { childList: true });
  document.addEventListener(
    'readystatechange',
    () => {
      if (!document.documentElement) return;
      mo.disconnect();
      cb();
    },
    { once: true },
  );
}

let current: Settings = sanitize({});
let watching = false;

function watchRoot(): void {
  if (watching || !document.documentElement) return;
  watching = true;
  new MutationObserver(() => {
    if (document.documentElement) paint(current);
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-st'] });
}

function apply(s: Settings): void {
  current = s;
  whenRoot(() => {
    paint(current);
    watchRoot();
  });
}

// se aplican los valores por defecto al momento y después los ajustes guardados
apply(current);
startMarking();
loadSettings().then(apply, () => apply(sanitize({})));
try {
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes[STORAGE_KEY]) apply(sanitize(changes[STORAGE_KEY].newValue));
  });
} catch {
  /* sin acceso a storage: se quedan los ajustes por defecto */
}

// diagnostico para el popup: permite saber si el script se ha inyectado en la pestaña
chrome.runtime.onMessage.addListener((msg: unknown, _sender, sendResponse) => {
  if (!msg || typeof msg !== 'object' || (msg as { type?: string }).type !== 'st-ping') return;
  sendResponse({
    href: location.href,
    attr: document.documentElement?.getAttribute('data-st') ?? null,
    wanted: tokensFor(current),
    root: !!document.documentElement,
    ready: document.readyState,
    app: document.documentElement?.hasAttribute('data-app-version') ? 'new' : 'classic',
    version: chrome.runtime.getManifest().version,
    marks: markCount(),
  });
  return false;
});
