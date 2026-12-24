import {
  DEFAULTS,
  effectiveSettings,
  hasEffect,
  isExcluded,
  loadSettings,
  sanitize,
  STORAGE_KEY,
  themeOf,
  type Settings,
} from '../shared/settings';
import { Engine } from './engine';
import { isTransparentOverlayFrame } from './site-compat';
import { buildFallback, dropLayerOrder, ensureLayerOrder } from './theme';

const isSubframe = (() => {
  try {
    return window.top !== window;
  } catch {
    return true;
  }
})();

// documentos que no se tocan: visores de imagen, video, audio y pdf
function eligible(): boolean {
  const ct = document.contentType || '';
  if (/^(image|video|audio)\//.test(ct) || ct === 'application/pdf') return false;
  const de = document.documentElement;
  return !de || de.namespaceURI === 'http://www.w3.org/1999/xhtml';
}

// en iframes se respeta tambien la exclusion y el perfil del sitio principal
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

// lista completa de origenes ancestros para detectar iframes anidados de extensiones (ej. Twitch)
function allFrameHosts(): string[] {
  const list = hosts();
  const anc = location.ancestorOrigins;
  if (anc?.length) {
    for (let i = 0; i < anc.length; i++) {
      try {
        const h = new URL(anc[i]).hostname;
        if (h && !list.includes(h)) list.push(h);
      } catch {
        /* sin origen valido */
      }
    }
  }
  return list;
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

if (eligible() && !isTransparentOverlayFrame(isSubframe, allFrameHosts(), document.referrer)) {
  let engine: Engine | null = null;
  let applied = '';
  // en subframes no se pinta fallback antes de conocer los ajustes para no tapar video con capas transparentes
  let fallback: HTMLStyleElement | null = isSubframe ? null : document.createElement('style');
  if (fallback) {
    fallback.setAttribute('data-zr', 'fallback');
    fallback.textContent = buildFallback(DEFAULTS.background);
  }

  const dropFallback = () => {
    fallback?.remove();
    fallback = null;
  };

  if (fallback) {
    whenRoot(() => {
      if (!fallback) return;
      ensureLayerOrder();
      document.documentElement.append(fallback);
    });
  }
  // red de seguridad por si alguna hoja externa no responde
  const guard = setTimeout(dropFallback, 4000);

  const apply = (s: Settings) => {
    const frameHosts = hosts();
    const effective = effectiveSettings(s, frameHosts);
    const on = s.enabled && hasEffect(effective) && !frameHosts.some((h) => isExcluded(h, s.excluded));
    if (!on) {
      engine?.stop();
      engine = null;
      applied = '';
      dropFallback();
      dropLayerOrder();
      return;
    }
    const key = JSON.stringify(themeOf(effective));
    if (engine && key === applied) return;
    applied = key;
    engine?.stop();
    // sin tema oscuro no hace falta tapar la pagina mientras carga
    if (!effective.colorsEnabled) dropFallback();
    whenRoot(() => {
      if (fallback) fallback.textContent = buildFallback(effective.background);
      engine = new Engine(effective, isSubframe);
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
