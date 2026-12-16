import { DEFAULTS, hasEffect, isExcluded, loadSettings, sanitize, STORAGE_KEY, type Settings } from '../shared/settings';
import { Engine } from './engine';
import { buildFallback, dropLayerOrder, ensureLayerOrder } from './theme';

// documentos que no se tocan: visores de imagen, video, audio y pdf
function eligible(): boolean {
  const ct = document.contentType || '';
  if (/^(image|video|audio)\//.test(ct) || ct === 'application/pdf') return false;
  const de = document.documentElement;
  return !de || de.namespaceURI === 'http://www.w3.org/1999/xhtml';
}

// en iframes se respeta tambien la exclusion del sitio principal
function hosts(): string[] {
  const list = [location.hostname];
  try {
    if (window.top && window.top !== window) list.push(window.top.location.hostname);
  } catch {
    const anc = location.ancestorOrigins;
    if (anc?.length) {
      try {
        list.push(new URL(anc[anc.length - 1]).hostname);
      } catch {
        /* sin origen valido */
      }
    }
  }
  return list.filter(Boolean);
}

function whenRoot(cb: () => void): void {
  if (document.documentElement) return cb();
  const mo = new MutationObserver(() => {
    if (!document.documentElement) return;
    mo.disconnect();
    cb();
  });
  mo.observe(document, { childList: true });
}

if (eligible()) {
  let engine: Engine | null = null;
  let applied = '';
  let fallback: HTMLStyleElement | null = document.createElement('style');
  fallback.setAttribute('data-zr', 'fallback');
  fallback.textContent = buildFallback(DEFAULTS.background);

  const dropFallback = () => {
    fallback?.remove();
    fallback = null;
  };

  whenRoot(() => {
    if (!fallback) return;
    ensureLayerOrder();
    document.documentElement.append(fallback);
  });
  // red de seguridad por si alguna hoja externa no responde
  const guard = setTimeout(dropFallback, 4000);

  const apply = (s: Settings) => {
    const on = s.enabled && hasEffect(s) && !hosts().some((h) => isExcluded(h, s.excluded));
    if (!on) {
      engine?.stop();
      engine = null;
      applied = '';
      dropFallback();
      dropLayerOrder();
      return;
    }
    const key = JSON.stringify({ ...s, excluded: 0, enabled: 0 });
    if (engine && key === applied) return;
    applied = key;
    engine?.stop();
    // sin tema oscuro no hace falta tapar la pagina mientras carga
    if (!s.colorsEnabled) dropFallback();
    whenRoot(() => {
      if (fallback) fallback.textContent = buildFallback(s.background);
      engine = new Engine(s);
      engine.start(() => {
        clearTimeout(guard);
        dropFallback();
      });
    });
  };

  loadSettings().then(apply, () => apply(sanitize({})));
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes[STORAGE_KEY]) apply(sanitize(changes[STORAGE_KEY].newValue));
  });
}
