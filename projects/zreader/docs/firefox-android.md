# zreader para Firefox para Android

Esta guía explica cómo adaptar, probar e instalar zreader en Firefox para Android. La versión de escritorio (Chrome 120+ y Firefox 128+) es la base: Android reutiliza el mismo código y el mismo build de Firefox, con unos pocos cambios en el manifiesto y en el popup.

> Estado: pendiente. Ninguno de los cambios de esta guía está aplicado todavía en el código.

Las rutas de esta guía (`src/`, `tools/`, `dist/`, `releases/`, `package.json`) son relativas a la carpeta `extension/`. Los scripts de bash y batch están en `scripts/`, en la raíz del repositorio.

## 1. Qué funciona igual y qué cambia

| Pieza | En Android |
| --- | --- |
| Content script (motor de colores y fuente) | Funciona sin cambios. El motor no usa ninguna API exclusiva de escritorio. |
| Background (descarga de hojas de otros orígenes) | Funciona sin cambios. Firefox para Android usa también una página de eventos (`background.scripts`). |
| `storage.local`, `tabs`, `permissions`, `i18n` | Disponibles. |
| Popup | No se abre como ventana flotante: el botón de la extensión, en el menú ⋮ → Extensiones, abre `popup.html` como una página a pantalla completa. |
| Lista de fuentes | Firefox no tiene `fontSettings` en ninguna plataforma. Se usa la misma detección por lienzo que en escritorio, pero Android trae muy pocas fuentes (Roboto, Noto, Droid…). Una fuente como Gilroy no estará instalada y se usará la del sistema. |
| Importar ajustes | El selector de archivos funciona en la página del popup, que en Android ya es una pestaña. |

## 2. Cambios necesarios en el código

### 2.1. Manifiesto

En `tools/build.mjs`, dentro de la rama de Firefox, añadir la clave `gecko_android` para declarar la compatibilidad con Android:

```js
m.browser_specific_settings = {
  gecko: {
    id: 'zreader@rezzt.dev',
    strict_min_version: '128.0',
    data_collection_permissions: { required: ['none'] },
  },
  gecko_android: {
    strict_min_version: '128.0',
  },
};
```

Sin `gecko_android`, AMO no marca la extensión como compatible con Android. El resto del manifiesto no cambia.

### 2.2. Popup adaptable

El popup tiene un ancho fijo de 340 px (`.app` en `src/popup/popup.css`). En Android ocupa toda la pantalla, así que conviene que se adapte:

```css
@media (pointer: coarse) {
  .app {
    width: 100%;
    max-width: 520px;
    margin: 0 auto;
  }

  /* objetivos táctiles de al menos 44 px */
  .pill,
  .icon-btn,
  .field,
  .swatch {
    min-height: 44px;
  }

  .icon-btn,
  .swatch {
    width: 44px;
  }

  .switch {
    width: 48px;
    height: 26px;
  }

  .switch[aria-checked='true'] .knob {
    transform: translateX(22px);
  }
}
```

Los estados `:hover` no hacen daño en pantallas táctiles, pero el estado activo debe seguir viéndose sin puntero: los interruptores y el selector segmentado ya marcan la selección por inversión de color.

### 2.3. Sitio actual

En Android, cuando el popup se abre como pestaña, `chrome.tabs.query({ active: true, currentWindow: true })` puede devolver la propia pestaña del popup en lugar de la web que se estaba viendo. Si ocurre, la fila «Sitio actual» mostrará «Esta página no se puede modificar». La solución es buscar la última pestaña activa que no sea de la extensión:

```ts
const tabs = await chrome.tabs.query({ currentWindow: true });
const own = chrome.runtime.getURL('');
const target = tabs
  .filter((t) => t.url && !t.url.startsWith(own))
  .sort((a, b) => (b.lastAccessed ?? 0) - (a.lastAccessed ?? 0))[0];
```

Comprueba antes en un dispositivo real si hace falta.

### 2.4. Script de prueba

Añadir a `package.json`:

```json
"start:android": "web-ext run -t firefox-android -s dist/firefox"
```

Y, si se quiere, `scripts/linux/run-android.sh` y `scripts/windows/run-android.bat` que llamen a ese script con el dispositivo y el paquete como parámetros (ver la sección 3).

## 3. Probar en un dispositivo

La vía recomendada por Mozilla es `web-ext run` con el destino `firefox-android`, que instala la extensión de forma temporal en el móvil y la recarga al recompilar.

1. Instala Android Platform Tools (`adb`) en el ordenador.
2. En el móvil, activa las opciones de desarrollador y la depuración USB, y conéctalo por cable.
3. En Firefox para Android: Ajustes → Depuración remota mediante USB → activado.
4. Comprueba que el dispositivo aparece:

   ```bash
   adb devices
   ```

5. Compila y lanza:

   ```bash
   scripts/linux/build.sh firefox
   cd extension
   npx web-ext run -t firefox-android -s dist/firefox \
     --adb-device <id-del-dispositivo> \
     --firefox-apk org.mozilla.fenix
   ```

   El paquete depende de la edición de Firefox instalada:

   | Edición | `--firefox-apk` |
   | --- | --- |
   | Nightly | `org.mozilla.fenix` |
   | Beta | `org.mozilla.firefox_beta` |
   | Estable | `org.mozilla.firefox` |

6. Para inspeccionar la consola y el DOM, abre `about:debugging` en el Firefox del ordenador, conecta el dispositivo por USB y depura la extensión desde ahí.

## 4. Instalar de forma permanente

Firefox para Android solo instala de forma permanente extensiones firmadas por Mozilla. Hay dos caminos:

### 4.1. Archivo firmado (uso personal)

1. Aplica los cambios de la sección 2 (sobre todo `gecko_android`).
2. Firma la extensión como no listada con el script que ya existe:

   ```bash
   scripts/linux/sign-firefox.sh
   ```

   El `.xpi` firmado queda en `extension/releases/`.
3. Copia el `.xpi` al móvil.
4. En Firefox para Android, activa el menú de depuración: Ajustes → Acerca de Firefox → toca el logotipo varias veces hasta que aparezca el aviso.
5. Ve a Ajustes → Instalar complemento desde archivo y elige el `.xpi`.

> La opción «Instalar complemento desde archivo» ha cambiado entre versiones y ediciones: durante un tiempo solo estuvo en Nightly. Comprueba que aparece en tu edición antes de contar con ella; si no aparece, usa Firefox Nightly o la vía 4.2.

### 4.2. Publicación en AMO

Si se publica en addons.mozilla.org como listada y compatible con Android (gracias a `gecko_android`), se instala desde el catálogo de complementos de Firefox para Android como cualquier otra extensión. Hace falta preparar la ficha: descripción, capturas, política de privacidad (zreader no recoge datos) e iconos.

## 5. Lista de comprobación

- [ ] `gecko_android` añadido en `tools/build.mjs`.
- [ ] Popup adaptable con objetivos táctiles de 44 px.
- [ ] «Sitio actual» detecta bien la pestaña en Android.
- [ ] Probado con `web-ext run -t firefox-android` en un dispositivo real.
- [ ] Verificado: tema aplicado, exclusión por sitio, cambio de colores y de fuente, importar y exportar.
- [ ] `web-ext lint -s dist/firefox` sin errores.
- [ ] Firmado e instalado de forma permanente.

## 6. Referencias

- [Developing extensions for Firefox for Android (Extension Workshop)](https://extensionworkshop.com/documentation/develop/developing-extensions-for-firefox-for-android)
- [Firefox Nightly for Android lets you install add-ons from files (gHacks)](https://www.ghacks.net/2023/12/18/firefox-nightly-for-android-lets-you-install-add-ons-from-files)
- [Install xpi extension in firefox android (Mozilla Discourse)](https://discourse.mozilla.org/t/install-xpi-extension-in-firefox-android/111957)
