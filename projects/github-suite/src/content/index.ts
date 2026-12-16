import { isCodePage, loadSettings, sanitize, STORAGE_KEY, TOKEN_KEY, tokensFor, type Settings } from '../shared/settings';
import { FileTools } from './files';
import { Icons } from './icons';
import { Watcher } from './watch';

// el ancho completo lo hace github.css, que el navegador aplica desde el manifiesto. este script:
//   1. escribe en <html> que piezas estan activas y el ancho elegido (data-ghs, data-ghs-width);
//   2. solo en las paginas de codigo (portada del repositorio, /tree/ y /blob/) engancha el observador,
//      que da pasadas a los iconos y a las herramientas de fichero (tamaño, descarga, copia).
// github navega sin recargar (turbo y la navegacion de sus vistas react): tras cada navegacion se decide
// de nuevo si hace falta y se reengancha el observador al contenedor nuevo. sin sondeos.

let settings: Settings | null = null;
const watcher = new Watcher();
const icons = new Icons(watcher.schedule);
const tools = new FileTools(watcher.schedule);
watcher.add(icons);
watcher.add(tools);

function setAttr(name: string, value: string): void {
  const el = document.documentElement;
  if (!el) return;
  if (!value) el.removeAttribute(name);
  else if (el.getAttribute(name) !== value) el.setAttribute(name, value);
}

/** reacciona a la carga, a cada navegacion y a cada cambio de ajustes */
function update(): void {
  if (!settings) return;
  const s = settings;
  setAttr('data-ghs', tokensFor(s));
  setAttr('data-ghs-width', s.enabled && s.wide ? s.width : '');
  const iconOpts = { files: s.enabled && s.files, folders: s.enabled && s.folders };
  const toolOpts = { sizes: s.enabled && s.sizes, tools: s.enabled && s.tools };
  icons.setOptions(iconOpts);
  tools.setOptions(toolOpts);
  if (!iconOpts.files && !iconOpts.folders) icons.clean();
  if (!toolOpts.sizes && !toolOpts.tools) tools.clean();
  const wanted = iconOpts.files || iconOpts.folders || toolOpts.sizes || toolOpts.tools;
  if (!wanted || !isCodePage(location.pathname)) {
    watcher.detach();
    return;
  }
  icons.reset();
  if (document.readyState !== 'loading') watcher.attach();
}

function apply(s: Settings): void {
  settings = s;
  update();
}

loadSettings().then(apply, () => apply(sanitize({})));
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  if (changes[TOKEN_KEY]) {
    tools.refresh();
    watcher.schedule();
  }
  if (changes[STORAGE_KEY]) apply(sanitize(changes[STORAGE_KEY].newValue));
});

// turbo:render sustituye <body>: el contenedor observado cambia y hay que reengancharse.
// soft-nav:* son los eventos de navegacion de las vistas react de github; popstate y pageshow cubren
// el historial y la cache de paginas. cada evento solo llama a update(), que es barato.
document.addEventListener('DOMContentLoaded', update, { once: true });
for (const ev of ['turbo:render', 'turbo:load', 'soft-nav:end', 'soft-nav:render']) document.addEventListener(ev, update);
addEventListener('popstate', update);
addEventListener('pageshow', update);
