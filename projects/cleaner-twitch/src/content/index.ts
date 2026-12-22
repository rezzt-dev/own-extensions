import { loadSettings, needsMarks, sanitize, STORAGE_KEY, tokensFor, type Settings } from '../shared/settings';
import { Marker } from './mark';

// todo el trabajo visual lo hace twitch.css, que el navegador aplica desde el manifiesto.
// este script escribe en <html> qué piezas están activas (data-ct) y, solo cuando algún ajuste
// depende del texto o de la estructura de Twitch, marca los elementos con data-ct-*.

function paint(s: Settings): void {
  const el = document.documentElement;
  if (!el) return;
  const tokens = tokensFor(s);
  if (!tokens) el.removeAttribute('data-ct');
  else if (el.getAttribute('data-ct') !== tokens) el.setAttribute('data-ct', tokens);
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
const marker = new Marker(() => current);

function syncMarker(s: Settings): void {
  if (s.enabled && needsMarks(s)) marker.start();
  else marker.stop();
}

function apply(s: Settings): void {
  current = s;
  whenRoot(() => {
    paint(current);
    syncMarker(current);
  });
}

// se aplican los valores por defecto al momento y después los ajustes guardados
apply(current);
loadSettings().then(apply, () => apply(sanitize({})));
try {
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes[STORAGE_KEY]) apply(sanitize(changes[STORAGE_KEY].newValue));
  });
} catch {
  /* sin acceso a storage: se quedan los ajustes por defecto */
}
