// fondo sin estado: pagina de evento en firefox y service worker en chrome. solo despierta para tres cosas:
// instalar o actualizar (crear el menu), pulsar el boton (firefox) y usar el menu contextual.
// la regla de red y la carga de claude.ai las hace el propio panel (sidebar/main.ts)
import { MAX_QUERY } from '../shared/claude';
import { MENU_ID, syncMenu } from '../shared/menu';
import { loadSettings, PENDING_KEY, type Pending } from '../shared/settings';

/** abre el panel; debe llamarse de forma sincrona dentro del manejador del gesto del usuario */
function openPanel(windowId: number): void {
  if (__TARGET__ === 'firefox') void browser.sidebarAction.open().catch(() => {});
  else void chrome.sidePanel.open({ windowId }).catch(() => {});
}

if (__TARGET__ === 'firefox') {
  chrome.action.onClicked.addListener(() => void browser.sidebarAction.toggle().catch(() => {}));
} else {
  // chrome abre y cierra el panel con el boton y con el atajo (_execute_action) sin despertar al fondo
  void chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
}

chrome.runtime.onInstalled.addListener(() => {
  void loadSettings().then((s) => syncMenu(s.menu));
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== MENU_ID || !tab || tab.windowId === undefined) return;
  const q = info.selectionText?.trim().slice(0, MAX_QUERY);
  if (!q) return;
  openPanel(tab.windowId);
  // el panel (recien abierto o ya abierto) la recoge de storage.session y la borra
  const pending: Pending = { q, w: tab.windowId, t: Date.now() };
  void chrome.storage.session.set({ [PENDING_KEY]: pending });
});
