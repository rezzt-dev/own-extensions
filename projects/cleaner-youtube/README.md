# cleaner-youtube

> **Versión `0.1.5`, sin publicar / unreleased.** Selectores comprobados el 2026-12-21 sin navegador; pendiente de probar en vivo: ver [Estado](#estado). / Selectors checked on 2026-12-21 without a browser; live test pending: see [Status](#status).

## CASTELLANO

Extensión para Chrome y Firefox que **limpia YouTube** en el inicio y en la página del vídeo: oculta la barra lateral, la búsqueda por voz, el botón «Crear», las notificaciones, la lista de filtros de recomendados y los botones a la derecha de like y dislike; además quita el fondo que depende del vídeo y deja uno plano, y bloquea la telemetría, los anuncios y las peticiones de red sobrantes para que la página cargue antes.

### Qué elimina

| Elemento | Inicio | Vídeo | Interruptor |
| --- | --- | --- | --- |
| Barra lateral y botón que la muestra | Sí | Sí | Barra lateral y botón |
| Búsqueda por voz en la barra de búsqueda | Sí | Sí | Búsqueda por voz |
| Botón «+ Crear» de la cabecera | Sí | Sí | Botón Crear |
| Botón de notificaciones | Sí | Sí | Notificaciones |
| Lista de filtros (chips) de recomendados | Sí | Sí | Filtros de recomendados |
| Botones a la derecha de like y dislike (compartir, guardar, más…) | — | Sí | Botones junto a like |
| Fondo dependiente del vídeo | — | Sí | Fondo plano |
| Columnas de la portada (3 por defecto; 2, 3 o 4) | Sí | — | Columnas |
| Telemetría, anuncios y peticiones de red sobrantes | Sí | Sí | Bloquear telemetría y anuncios |

### Cómo funciona

```text
src/
├── content/
│   ├── youtube.css  estilos y selectores de YouTube; los aplica el navegador desde el manifiesto (≈2,5 kB)
│   └── index.ts     escribe data-cy en <html> con las piezas activas (≈1 kB)
├── rules.json       reglas estáticas de declarativeNetRequest que bloquean la red sobrante
├── popup/           interfaz (Preact) con el estilo Enki, igual que zreader
├── shared/          modelo de ajustes
├── _locales/        textos en castellano e inglés
└── icons/
```

- **CSS estático:** el navegador aplica `youtube.css` en `document_start`. El script solo escribe `data-cy` en `<html>` con los ajustes activos; no observa el DOM ni escucha eventos de navegación, porque las reglas no dependen de la ruta y YouTube navega sin recargar.
- **Todo bajo atributo:** cada regla empieza por `:root[data-cy~=...]`. Con la extensión apagada o un interruptor desactivado, YouTube se ve exactamente igual que sin ella.
- **Barra lateral:** además de ocultar la guía y el botón, pone a cero las variables de ancho de YouTube (`--ytd-guide-width`, `--ytd-mini-guide-width`, `--app-drawer-width`) y quita el margen de `ytd-page-manager`, para que el contenido ocupe todo el ancho.
- **Red:** `rules.json` es una hoja de reglas estáticas de `declarativeNetRequest`. Bloquea `youtubei/v1/log_event`, las métricas `api/stats` (`qoe`, `atr`, `ads`, `playback`, `delayplay`), `ptracking`, `pagead`, `get_midroll_info`, `csi_204`, `generate_204`, `error_204`, `play.google.com/log` y los dominios de anuncios y analítica (`doubleclick.net`, `googlesyndication.com`, `google-analytics.com`, `googletagmanager.com`). No bloquea `api/stats/watchtime`, que YouTube usa para el historial y para reanudar el vídeo. El popup activa o apaga la hoja con `updateEnabledRulesets`.
- **Sin sondeos ni fondo:** no hay `background`, ni `setInterval`, y la extensión no hace peticiones de red propias. Los selectores están en un único fichero (`youtube.css`) con la fecha de comprobación.

### Compatibilidad con zreader

- `youtube.css` no lo ve `zreader` (no está en `document.styleSheets` de la página) y no pinta colores, fuentes ni controles de YouTube: solo oculta elementos y quita el fondo dependiente del vídeo.
- El fondo plano usa la variable propia de YouTube (`--yt-spec-base-background`), así que sigue el tema claro, el oscuro y el que aplique `zreader`.
- El popup usa la misma paleta Better Dark Dev, tipografías, interruptores y botones que el de `zreader` ([`.docs/tema-diseno-estilo-enki.md`](../../.docs/tema-diseno-estilo-enki.md)).

### Permisos

| Permiso | Motivo |
| --- | --- |
| `storage` | Guardar los ajustes en `chrome.storage.local`. |
| `declarativeNetRequest` | Aplicar `rules.json` y activarla o apagarla desde el popup. |
| `https://www.youtube.com/*` | Aplicar `youtube.css`, el script y las reglas de red en YouTube, y que el popup sepa si la pestaña activa es YouTube. |
| `https://*.doubleclick.net/*`, `https://*.googlesyndication.com/*`, `https://*.google-analytics.com/*`, `https://*.googletagmanager.com/*`, `https://play.google.com/*` | Dominios de anuncios y analítica que carga YouTube; solo sirven para bloquear sus peticiones con `rules.json`. |

Sin página de fondo, sin telemetría propia y sin código remoto: la extensión no envía datos, solo bloquea peticiones que haría YouTube. En Firefox, `data_collection_permissions` declara `none`.

### Desarrollo

Requisitos: Node.js 20 o superior. Los scripts están en [`scripts/cleaner-youtube/`](../../scripts/cleaner-youtube/) y se ejecutan desde la raíz del repositorio.

| Acción | Linux | Windows |
| --- | --- | --- |
| Instalar dependencias | `scripts/cleaner-youtube/linux/setup.sh` | `scripts\cleaner-youtube\windows\setup.bat` |
| Compilar (ambos navegadores o uno) | `scripts/cleaner-youtube/linux/build.sh [chrome\|firefox]` | `scripts\cleaner-youtube\windows\build.bat [chrome\|firefox]` |
| Compilar al guardar cambios | `scripts/cleaner-youtube/linux/dev.sh [chrome\|firefox]` | `scripts\cleaner-youtube\windows\dev.bat [chrome\|firefox]` |
| Abrir un navegador de pruebas en YouTube | `scripts/cleaner-youtube/linux/run.sh [firefox\|chrome]` | `scripts\cleaner-youtube\windows\run.bat [firefox\|chrome]` |
| Generar los `.zip` en `releases/` | `scripts/cleaner-youtube/linux/package.sh` | `scripts\cleaner-youtube\windows\package.bat` |
| Firmar para Firefox (no listada) | `scripts/cleaner-youtube/linux/sign-firefox.sh` | `scripts\cleaner-youtube\windows\sign-firefox.bat` |
| Release completa | `scripts/cleaner-youtube/linux/release.sh` | `scripts\cleaner-youtube\windows\release.bat` |
| Borrar `dist/` y `web-ext-artifacts/` | `scripts/cleaner-youtube/linux/clean.sh` | `scripts\cleaner-youtube\windows\clean.bat` |

Desde esta carpeta también sirven `npm run build`, `npm run dev`, `npm run typecheck`, `npm run lint:firefox`, `npm run start:firefox` y `npm run package`. `run.sh` y `start:firefox` usan un perfil temporal de `web-ext` y abren `https://www.youtube.com/`.

- **Discos exFAT / FAT32:** los scripts lanzan `typescript` y `web-ext` con `node tools/bin.mjs`, igual que en `zreader`, para no depender de `node_modules/.bin`.
- **Firma:** copia [`projects/.env.example`](../.env.example) como `projects/.env` (ignorado en git, compartido por todos los proyectos) con las claves de la API de AMO.

### Estado

- Selectores escritos y revisados el 2026-12-21 contra la estructura conocida de YouTube, sin navegador. `TODO(owner)`: probar en un perfil temporal en inicio y en un vídeo, con y sin `zreader`, y anotar la fecha en [`src/content/youtube.css`](src/content/youtube.css).
- YouTube cambia los nombres de sus elementos a menudo: si algo no se oculta, el selector afectado está aislado en `youtube.css`.
- `package-lock.json` se crea con el primer `setup`; las versiones de desarrollo son las mismas que en `zreader`.

---

## ENGLISH

A Chrome and Firefox extension that **cleans up YouTube** on the home page and on the video page: it hides the sidebar, voice search, the Create button, notifications, the recommended filters and the buttons to the right of like and dislike; it also removes the video-dependent background and leaves a flat one, and blocks telemetry, ads and unnecessary network requests so the page loads faster.

### What it removes

| Element | Home | Video | Switch |
| --- | --- | --- | --- |
| Sidebar and the button that shows it | Yes | Yes | Sidebar and button |
| Voice search in the search bar | Yes | Yes | Voice search |
| Header Create button | Yes | Yes | Create button |
| Notifications button | Yes | Yes | Notifications |
| Recommended chips filter bar | Yes | Yes | Recommended filters |
| Buttons to the right of like and dislike (share, save, more…) | — | Yes | Buttons next to like |
| Video-dependent background | — | Yes | Flat background |
| Home page columns (3 by default; 2, 3 or 4) | Yes | — | Columns |
| Telemetry, ads and unnecessary network requests | Yes | Yes | Block telemetry and ads |

### How it works

```text
src/
├── content/
│   ├── youtube.css  YouTube styles and selectors; applied by the browser from the manifest (≈2.5 kB)
│   └── index.ts     writes data-cy on <html> with the active parts (≈1 kB)
├── rules.json       declarativeNetRequest static rules that block the extra network traffic
├── popup/           UI (Preact) in the Enki style, same as zreader
├── shared/          settings model
├── _locales/        Spanish and English strings
└── icons/
```

- **Static CSS:** the browser applies `youtube.css` at `document_start`. The script only writes `data-cy` on `<html>` with the active settings; it does not observe the DOM or listen to navigation events, because the rules do not depend on the route and YouTube navigates without reloading.
- **Everything behind an attribute:** every rule starts with `:root[data-cy~=...]`. With the extension off or a switch disabled, YouTube looks exactly as it does without it.
- **Sidebar:** besides hiding the guide and the button, it zeroes YouTube's width variables (`--ytd-guide-width`, `--ytd-mini-guide-width`, `--app-drawer-width`) and removes the `ytd-page-manager` margin, so the content uses the full width.
- **Network:** `rules.json` is a `declarativeNetRequest` static ruleset. It blocks `youtubei/v1/log_event`, the `api/stats` metrics (`qoe`, `atr`, `ads`, `playback`, `delayplay`), `ptracking`, `pagead`, `get_midroll_info`, `csi_204`, `generate_204`, `error_204`, `play.google.com/log` and the ads and analytics domains (`doubleclick.net`, `googlesyndication.com`, `google-analytics.com`, `googletagmanager.com`). It does not block `api/stats/watchtime`, which YouTube uses for watch history and resuming videos. The popup enables or disables the ruleset with `updateEnabledRulesets`.
- **No polling, no background:** no `background`, no `setInterval`, and the extension makes no network requests of its own. The selectors live in a single file (`youtube.css`) with the check date.

### Compatibility with zreader

- `youtube.css` is not visible to `zreader` (it is not in the page's `document.styleSheets`) and paints no YouTube colors, fonts or controls: it only hides elements and removes the video-dependent background.
- The flat background uses YouTube's own variable (`--yt-spec-base-background`), so it follows the light theme, the dark theme and whatever `zreader` applies.
- The popup uses the same Better Dark Dev palette, typefaces, switches and buttons as the `zreader` popup ([`.docs/tema-diseno-estilo-enki.md`](../../.docs/tema-diseno-estilo-enki.md)).

### Permissions

| Permission | Reason |
| --- | --- |
| `storage` | Store the settings in `chrome.storage.local`. |
| `declarativeNetRequest` | Apply `rules.json` and enable or disable it from the popup. |
| `https://www.youtube.com/*` | Apply `youtube.css`, the script and the network rules on YouTube, and let the popup know whether the active tab is YouTube. |
| `https://*.doubleclick.net/*`, `https://*.googlesyndication.com/*`, `https://*.google-analytics.com/*`, `https://*.googletagmanager.com/*`, `https://play.google.com/*` | Ads and analytics domains that YouTube loads; they are only used to block their requests with `rules.json`. |

No background page, no telemetry of its own and no remote code: the extension sends no data, it only blocks requests YouTube would make. On Firefox, `data_collection_permissions` declares `none`.

### Development

Requirements: Node.js 20 or later. The scripts live in [`scripts/cleaner-youtube/`](../../scripts/cleaner-youtube/) and run from the repository root; see the table in the Spanish section. From this folder, `npm run build`, `npm run dev`, `npm run typecheck`, `npm run lint:firefox`, `npm run start:firefox` and `npm run package` also work. `run.sh` and `start:firefox` use a temporary `web-ext` profile and open `https://www.youtube.com/`.

### Status

- Selectors written and reviewed on 2026-12-21 against YouTube's known structure, without a browser. `TODO(owner)`: test in a temporary profile on the home page and on a video, with and without `zreader`, and record the date in [`src/content/youtube.css`](src/content/youtube.css).
- YouTube changes its element names often: if something is not hidden, the affected selector is isolated in `youtube.css`.
- `package-lock.json` is created by the first `setup`; the development versions are the same as in `zreader`.
