// panel lateral: barra de herramientas, ajustes y el marco con claude.ai. sin dependencias en ejecucion:
// el panel puede quedarse abierto horas, asi que solo hay manejadores de eventos (ni temporizadores fijos ni sondeos)
import { askUrl, HOST_PATTERN, isAuthPage, isClaudeUrl, isCssColor, MSG_BG, MSG_PING, MSG_URL, NEW_CHAT, ORIGIN } from '../shared/claude';
import { allowFraming } from '../shared/frame-rule';
import { syncMenu } from '../shared/menu';
import {
  isPending,
  LAST_KEY,
  lastChat,
  loadSettings,
  PENDING_KEY,
  saveSettings,
  type Settings,
} from '../shared/settings';
import './sidebar.css';

const t = (key: string) => chrome.i18n.getMessage(key) || key;
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

const frame = $<HTMLIFrameElement>('frame');
const sheet = $('sheet');
const gear = $('gear');
const notice = $('notice');

/** tiempo que se espera a frame.js tras cargar el marco antes de suponer que claude.ai no se ha podido mostrar */
const SILENCE_MS = 6000;

let settings: Settings;
let windowId = -1;
/** ultima url conocida del marco (la informa frame.js) */
let current = NEW_CHAT;
/** frame.js ha respondido desde la ultima navegacion */
let heard = false;
let silence = 0;
let started = false;

// ---------- textos ----------

document.documentElement.lang = chrome.i18n.getUILanguage();
for (const el of document.querySelectorAll<HTMLElement>('[data-i18n]')) el.textContent = t(el.dataset.i18n!);
for (const el of document.querySelectorAll<HTMLElement>('[data-i18n-title]')) {
  const label = t(el.dataset.i18nTitle!);
  el.title = label;
  el.setAttribute('aria-label', label);
}
$('version').textContent = `v${chrome.runtime.getManifest().version}`;

// ---------- avisos ----------

type Action = { label: string; run: () => void };

function showNotice(text: string, main: Action, alt?: Action): void {
  $('notice-text').textContent = text;
  const [a, b] = [$('notice-main'), $('notice-alt')];
  a.textContent = main.label;
  a.onclick = main.run;
  b.hidden = !alt;
  if (alt) {
    b.textContent = alt.label;
    b.onclick = alt.run;
  }
  notice.hidden = false;
}

const hideNotice = () => (notice.hidden = true);

// ---------- marco ----------

function navigate(url: string): void {
  current = url;
  heard = false;
  window.clearTimeout(silence);
  hideNotice();
  document.body.classList.add('is-loading');
  frame.src = url; // asignar la misma url tambien recarga
}

frame.addEventListener('load', () => {
  document.body.classList.remove('is-loading');
  if (!started || heard) return;
  // sin respuesta de frame.js: el navegador ha bloqueado el marco o claude.ai no ha cargado
  window.clearTimeout(silence);
  silence = window.setTimeout(() => {
    if (!heard) showNotice(t('blocked'), { label: t('retry'), run: () => navigate(current) }, { label: t('openTab'), run: () => openTab(current) });
  }, SILENCE_MS);
});

/** copia el fondo de claude.ai en el panel y elige tinta clara u oscura segun su luminosidad */
function paintSurface(bg: string): void {
  const [r = 0, g = 0, b = 0] = (bg.match(/[\d.]+/g) ?? []).map(Number);
  const light = 0.2126 * r + 0.7152 * g + 0.0722 * b > 140;
  const root = document.documentElement;
  root.style.setProperty('--surface', bg);
  root.dataset.tone = light ? 'light' : 'dark';
  root.style.colorScheme = light ? 'light' : 'dark';
}

window.addEventListener('message', (e: MessageEvent) => {
  if (e.source !== frame.contentWindow || e.origin !== ORIGIN) return;
  const data = e.data as { type?: unknown; url?: unknown; bg?: unknown } | null;
  if (data?.type === MSG_BG) {
    if (isCssColor(data.bg)) paintSurface(data.bg);
    return;
  }
  if (data?.type !== MSG_URL || !isClaudeUrl(data.url)) return;
  const url = data.url;
  if (!heard) {
    heard = true;
    window.clearTimeout(silence);
  }
  current = url;
  if (isAuthPage(url)) {
    showNotice(t('signIn'), { label: t('signInTab'), run: () => openTab(`${ORIGIN}/login`) }, { label: t('reload'), run: () => navigate(NEW_CHAT) });
    return;
  }
  hideNotice();
  if (settings.restore) void chrome.storage.local.set({ [LAST_KEY]: url });
});

function openTab(url: string): void {
  void chrome.tabs.create({ url: isClaudeUrl(url) ? url : NEW_CHAT, windowId: windowId >= 0 ? windowId : undefined });
}

/** pide a frame.js la url exacta (la de una conversacion recien creada puede no haber llegado aun) y la abre */
function openCurrentInTab(): void {
  frame.contentWindow?.postMessage({ type: MSG_PING }, ORIGIN);
  window.setTimeout(() => openTab(current), 120);
}

// ---------- preguntas del menu contextual ----------

/** recoge la pregunta pendiente de esta ventana, si la hay, y la borra */
async function takePending(): Promise<string | null> {
  const data = await chrome.storage.session.get(PENDING_KEY);
  const p = data[PENDING_KEY];
  if (!isPending(p) || p.w !== windowId) return null;
  await chrome.storage.session.remove(PENDING_KEY);
  return p.q;
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'session' && changes[PENDING_KEY]?.newValue && started) {
    void takePending().then((q) => q && navigate(askUrl(q)));
  }
});

// ---------- ajustes ----------

function paintSettings(): void {
  $('restore').setAttribute('aria-checked', String(settings.restore));
  $('menu').setAttribute('aria-checked', String(settings.menu));
}

function update(patch: Partial<Settings>): void {
  settings = { ...settings, ...patch };
  paintSettings();
  void saveSettings(settings);
  if ('menu' in patch) void syncMenu(settings.menu);
  // sin reanudar no se guarda el ultimo chat
  if (patch.restore === false) void chrome.storage.local.remove(LAST_KEY);
  else if (patch.restore && !isAuthPage(current)) void chrome.storage.local.set({ [LAST_KEY]: current });
}

$('restore').addEventListener('click', () => update({ restore: !settings.restore }));
$('menu').addEventListener('click', () => update({ menu: !settings.menu }));

function toggleSheet(open = sheet.hidden): void {
  sheet.hidden = !open;
  gear.setAttribute('aria-expanded', String(open));
}

gear.addEventListener('click', () => toggleSheet());
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !sheet.hidden) {
    toggleSheet(false);
    gear.focus();
  }
});

async function paintShortcut(): Promise<void> {
  const name = __TARGET__ === 'firefox' ? '_execute_sidebar_action' : '_execute_action';
  const cmd = (await chrome.commands.getAll()).find((c) => c.name === name);
  $('shortcut').textContent = cmd?.shortcut || t('shortcutNone');
  $('shortcut-hint').textContent = t(__TARGET__ === 'firefox' ? 'shortcutHintFirefox' : 'shortcutHintChrome');
}

// ---------- barra ----------

$('new').addEventListener('click', () => navigate(NEW_CHAT));
$('reload').addEventListener('click', () => navigate(current));
$('tab').addEventListener('click', openCurrentInTab);

// ---------- arranque ----------

async function start(): Promise<void> {
  if (started) return;
  started = true;
  hideNotice();
  await allowFraming();
  const [q, data] = await Promise.all([takePending(), chrome.storage.local.get(LAST_KEY)]);
  const last = settings.restore ? lastChat(data[LAST_KEY]) : null;
  navigate(q ? askUrl(q) : (last ?? NEW_CHAT));
}

function askPermission(): void {
  document.body.classList.remove('is-loading');
  showNotice(t('permissionMissing'), {
    label: t('permissionGrant'),
    // permissions.request exige el gesto del usuario: se llama directamente en el clic
    run: () =>
      void chrome.permissions.request({ origins: [HOST_PATTERN] }).then((ok) => {
        if (ok) void start();
      }),
  });
}

// si el permiso se concede desde la pagina de complementos o desde otra ventana, el panel arranca solo
chrome.permissions.onAdded.addListener((p) => {
  if (p.origins?.includes(HOST_PATTERN)) void start();
});

async function init(): Promise<void> {
  const [s, granted, win] = await Promise.all([
    loadSettings(),
    chrome.permissions.contains({ origins: [HOST_PATTERN] }),
    chrome.windows.getCurrent(),
  ]);
  settings = s;
  windowId = win.id ?? -1;
  paintSettings();
  void paintShortcut();
  if (granted) await start();
  else askPermission();
}

void init();
