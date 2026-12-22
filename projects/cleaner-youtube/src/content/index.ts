import { loadSettings, sanitize, STORAGE_KEY, tokensFor, type Settings } from '../shared/settings';

// todo el trabajo visual lo hace youtube.css, que el navegador aplica desde el manifiesto.
// este script solo escribe en <html> que piezas estan activas (data-cy) y reacciona a los cambios
// de ajustes. youtube navega sin recargar, pero el atributo vive en <html> y las reglas css no
// dependen de la ruta, asi que no hace falta observar el dom ni escuchar eventos de navegacion.

function setTokens(tokens: string): void {
  const el = document.documentElement;
  if (!el) return;
  if (!tokens) el.removeAttribute('data-cy');
  else if (el.getAttribute('data-cy') !== tokens) el.setAttribute('data-cy', tokens);
}

function apply(s: Settings): void {
  setTokens(tokensFor(s));
}

loadSettings().then(apply, () => apply(sanitize({})));
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes[STORAGE_KEY]) apply(sanitize(changes[STORAGE_KEY].newValue));
});
