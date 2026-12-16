// entrada del menu contextual sobre la seleccion. chrome y firefox conservan las entradas creadas entre
// reinicios del fondo, asi que solo se rehacen al instalar o actualizar y cuando cambia el ajuste en el panel

export const MENU_ID = 'csb-ask';

export async function syncMenu(on: boolean): Promise<void> {
  await chrome.contextMenus.removeAll();
  if (!on) return;
  chrome.contextMenus.create(
    { id: MENU_ID, title: chrome.i18n.getMessage('menuAsk'), contexts: ['selection'] },
    () => void chrome.runtime.lastError,
  );
}
