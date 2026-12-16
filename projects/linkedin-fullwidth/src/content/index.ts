import { loadSettings, sanitize, sectionOf, STORAGE_KEY, tokensFor, type Settings } from '../shared/settings';
import { fit } from './fit';

// el trabajo visual lo hace layout.css, que el navegador aplica desde el manifiesto.
// este script:
//   1. escribe en <html> que piezas estan activas, la seccion y el ancho (data-lfw, data-lfw-page, data-lfw-width);
//   2. localiza por geometria los contenedores que limitan el ancho y los marca (fit.ts),
//      porque linkedin genera sus nombres de clase y no hay selectores estables.
// se ejecuta tambien en los iframes de linkedin: mensajes y otras paginas clasicas se cargan en /preload/.
// no hay sondeos: solo se mide tras una navegacion, un cambio de tamaño o un cambio del dom, con limite de intentos.

// medidas tras cada navegacion: se sigue midiendo un rato aunque ya haya marcas, porque linkedin
// pinta bloques tarde (pie del perfil, columnas laterales); despues se para hasta la siguiente
const MAX_TRIES = 30;
const DELAY = 200;

let settings: Settings | null = null;
let path = '';
let tokens = '';
let tries = 0;
let timer = 0;

/** ruta de la pagina que ve el usuario: la del marco superior si es accesible (iframe /preload/) */
function currentPath(): string {
  try {
    return window.top?.location.pathname ?? location.pathname;
  } catch {
    return location.pathname;
  }
}

function setAttr(name: string, value: string): void {
  const el = document.documentElement;
  if (!el) return;
  if (!value) el.removeAttribute(name);
  else if (el.getAttribute(name) !== value) el.setAttribute(name, value);
}

function render(): void {
  if (!settings) return;
  path = currentPath();
  const section = sectionOf(path);
  tokens = tokensFor(settings, section);
  setAttr('data-lfw', tokens);
  setAttr('data-lfw-page', tokens ? section : '');
  setAttr('data-lfw-width', tokens ? settings.width : '');
  restart();
}

/** nueva oportunidad de medir: navegacion, cambio de tamaño o de ajustes */
function restart(): void {
  tries = 0;
  schedule();
}

function schedule(): void {
  if (!timer) timer = window.setTimeout(run, DELAY);
}

function run(): void {
  timer = 0;
  if (currentPath() !== path) return render();
  const main = /\bmain\b/.test(tokens);
  const nav = /\bnav\b/.test(tokens);
  if (!main && !nav) return;
  if (tries >= MAX_TRIES) return;
  tries++;
  fit({ main, nav });
}

function apply(s: Settings): void {
  settings = s;
  render();
}

loadSettings().then(apply, () => apply(sanitize({})));
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes[STORAGE_KEY]) apply(sanitize(changes[STORAGE_KEY].newValue));
});

// navegacion de la spa (pushState no emite eventos): popstate, la api navigation (chrome) y el propio dom.
// el observador solo programa una medida (como mucho una cada 200 ms); no recorre los cambios.
addEventListener('popstate', schedule);
(globalThis as { navigation?: EventTarget }).navigation?.addEventListener('navigatesuccess', schedule);
// al mostrarse el iframe /preload/ o cambiar el tamaño de la ventana cambia la geometria
addEventListener('resize', restart);
const watch = () => new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
if (document.documentElement) watch();
else document.addEventListener('readystatechange', watch, { once: true });
