# cleaner-twitch

> **Versión `0.1.7`, sin publicar / unreleased.** Comprobada el 2026-12-25 en Chromium con Twitch real sin sesión; pendiente con sesión iniciada y en Firefox: ver [Estado](#estado). / Checked on 2026-12-25 in Chromium against live Twitch, signed out; signed-in and Firefox tests pending: see [Status](#status).

## CASTELLANO

Extensión para Chrome y Firefox que **limpia Twitch**: quita los menús y botones sobrantes de la barra superior, deja en la portada solo la sección de canales en directo recomendados sin título y en tres columnas, limpia el panel lateral, oculta banners patrocinados, botones de suscripción y bits, metas del streamer y eventos del chat, separa los mensajes del chat con una línea, redondea los avatares en cuadrado, aplica un tema más oscuro a juego con `zreader` y bloquea telemetría y anuncios para que la página cargue antes.

### Qué elimina

| Elemento | Dónde | Interruptor |
| --- | --- | --- |
| Siguiendo, Explorar, menú de tres puntos y botones e iconos de la derecha (notificaciones, susurros, mensajes, bits, «sin anuncios» o Turbo…); se conservan el logo, el buscador y el avatar | Barra superior | Menús de la barra superior |
| Secciones «Canales en directo» y «Categorías recomendadas»; se muestran todos los canales que sigo aunque estén inactivos, sin pulsar «Mostrar más» | Panel lateral | Canales y categorías del panel |
| Categoría y etiquetas de las tarjetas de directos | Portada, directorio y búsqueda | Categoría y etiquetas |
| Todo lo demás de la portada; se conserva «Canales en directo que podrían gustarte», sin su título, en 3 columnas y con más recomendaciones cargadas al pulsar «Mostrar más» | Portada | Solo canales recomendados |
| Banners patrocinados, promociones y tarjetas patrocinadas | Toda la web | Banners patrocinados |
| Suscribirse, regalar una suscripción, comprar bits y los avisos de descuento de subs y bits | Página del canal | Botones de suscripción y bits |
| Metas del streamer y «objetivo plus» | Página del canal | Metas del streamer |
| Huecos y desajustes de la página del canal: «Acerca de» alineado con el avatar y a todo el ancho, etiqueta «En directo» del ancho del avatar y botones en el mismo borde | Página del canal | Proporciones del canal |
| Línea de separación entre cada mensaje | Chat | Separadores del chat |
| Avisos y eventos del chat: suscripciones, regalos, raids, anuncios, tren del hype y banners de eventos | Chat | Eventos y avisos del chat |
| Avatares redondos; pasan a cuadrados con las esquinas redondeadas | Toda la web | Avatares cuadrados |
| Esquinas redondeadas en las miniaturas de los directos | Toda la web | Miniaturas redondeadas |
| Colores de Twitch más oscuros y neutros, con la paleta Better Dark Dev de `zreader` | Toda la web | Tema oscuro zreader |
| Desenfoque de la cabecera, transiciones largas y pintado de tarjetas fuera de pantalla | Toda la web | Optimizar carga y animaciones |
| Telemetría de Twitch y dominios de anuncios y analítica | Red | Bloquear telemetría y anuncios |

### Cómo funciona

```text
src/
├── content/
│   ├── twitch.css  estilos y selectores de Twitch; los aplica el navegador desde el manifiesto
│   ├── light-base.css  variables oscuras de Twitch para las cuentas con tema claro
│   ├── mark.ts     marca con data-ct-* lo que depende del texto o de la estructura
│   └── index.ts    escribe data-ct en <html> con las piezas activas (≈1 kB)
├── rules.json      reglas estáticas de declarativeNetRequest que bloquean telemetría y anuncios
├── popup/          interfaz (Preact) con el estilo Enki, igual que zreader
├── shared/         modelo de ajustes
├── _locales/       textos en castellano e inglés
└── icons/
```

- **CSS estático:** el navegador aplica `twitch.css` en `document_start`. Las reglas van bajo `:root[data-ct~=...]`; con la extensión apagada o un interruptor desactivado, Twitch se ve exactamente igual.
- **Marcas mínimas:** solo se usa JavaScript para lo que no se puede resolver con selectores fijos: la sección de portada que se conserva, los títulos del panel lateral, los controles de la barra superior, los banners patrocinados, los botones de donación y las metas. `mark.ts` marca esos elementos con `data-ct-*` y el CSS hace el resto.
- **Portada:** `mark.ts` busca el título «Canales en directo que podrían gustarte» (o su equivalente en inglés), conserva su sección, oculta sus hermanas hasta `<main>`, quita el título con «Mostrar más» y convierte la fila de tarjetas en una rejilla de 3 columnas. Además pulsa hasta 4 veces su botón «Mostrar más» para cargar más recomendaciones; no repite la pulsación si Twitch cambia el botón por otro con la misma etiqueta y el número de tarjetas no aumenta. Las demás secciones, incluida «Seguir viendo» y los carruseles promocionados, quedan ocultas.
- **Barra superior:** se conservan el logo, el buscador, el avatar (el control visible más a la derecha) y los botones de sesión; se ocultan Siguiendo, Explorar, el menú de tres puntos y todos los iconos y promociones de la derecha (notificaciones, susurros, mensajes, bits, Turbo o «sin anuncios»).
- **Panel lateral:** se ocultan las secciones cuyo título es «Canales en directo» o «Categorías recomendadas» (y sus equivalentes en inglés), y se pulsa automáticamente «Mostrar más» en «Canales que sigo» para que aparezcan todos los canales seguidos, también los inactivos, con un máximo de 2 intentos y sin repetir si el botón se reemplaza sin cargar más canales.
- **Tarjetas de directos:** `mark.ts` marca cada tarjeta con `data-ct-card` a partir del enlace del canal (`preview-card-channel-link`); dentro de ella se ocultan la categoría (`preview-card-game-link` y enlaces a `/directory/game/` o `/directory/category/`) y las etiquetas (`tw-tag` y sus contenedores).
- **Chat:** cada línea de mensaje recibe un borde inferior y un pequeño margen; los avisos del sistema (`user-notice-line`), el tren del hype, los banners de eventos (`community-highlight`) y los anuncios se ocultan.
- **Avatares y miniaturas:** las imágenes de perfil (incluidas las de `jtv_user_pictures`, `profile_image-` y `user-default-pictures`) y sus envoltorios pasan de círculo a cuadrado con `border-radius: 7px`; las miniaturas de los directos (`previews-ttv`, tarjetas de vista previa y elementos `thumbnail`) llevan `border-radius: 8px`.
- **Tema oscuro:** se redefine la paleta de Twitch (`#080808`, `#0d0d0d`, `#101010`, `#181818`, texto `#eeeeee`/`#c4c4c4`/`#929292` y bordes de tinta al 10 %) con `!important`, y también las variables `--zrbg--*`, `--zrfg--*` y `--zrbd--*` que crea `zreader`, para que ambos temas coincidan. No se toca la fuente, ni las miniaturas, ni los badges, ni el reproductor.
- **Rendimiento:** un único `MutationObserver` sobre `<html>`, como mucho una pasada por fotograma, sin `setInterval`; ignora los cambios del chat, del reproductor y de los avisos flotantes. Además, el interruptor de rendimiento quita el `backdrop-filter` de la cabecera, acorta transiciones y usa `content-visibility: auto` en las tarjetas.
- **Red:** `rules.json` es una hoja de reglas estáticas de `declarativeNetRequest`. Bloquea la telemetría de Twitch (`spade.twitch.tv`, `countess.twitch.tv`, `client-event-reporter.twitch.tv`) y los dominios de anuncios y analítica (`amazon-adsystem.com`, `doubleclick.net`, `googlesyndication.com`). No bloquea los dominios de vídeo (`ttvnw.net`, `usher.ttvnw.net`, `playlist.ttvnw.net`, `hls.ttvnw.net`). Los anuncios insertados dentro del propio vídeo no se pueden quitar solo con bloqueo de red. El popup activa o apaga la hoja con `updateEnabledRulesets`.
- **Sin sondeos ni fondo:** no hay página de fondo, ni `setInterval`, y la extensión no hace peticiones de red propias. Los selectores están aislados por pieza en un único fichero (`twitch.css`) con la fecha de comprobación.

### Compatibilidad con zreader

- `twitch.css` no lo ve `zreader` (no está en `document.styleSheets` de la página).
- El tema oscuro usa la misma paleta Better Dark Dev que el popup y el tema de `zreader`, y reescribe tanto las variables de Twitch como las adaptadas por `zreader`; con `zreader` activo o apagado el resultado es el mismo tono oscuro.
- `zreader` sigue controlando la fuente, el trazo del texto y el resto de la página; esta extensión no cambia tipografías ni recolorea miniaturas, badges o controles del reproductor.
- El popup usa la misma paleta Better Dark Dev, tipografías, interruptores y botones que el de `zreader` ([`.docs/tema-diseno-estilo-enki.md`](../../.docs/tema-diseno-estilo-enki.md)).

### Permisos

| Permiso | Motivo |
| --- | --- |
| `storage` | Guardar los ajustes en `chrome.storage.local`. |
| `declarativeNetRequest` | Aplicar `rules.json` y activarla o apagarla desde el popup. |
| `https://www.twitch.tv/*` | Aplicar `twitch.css`, el script y las reglas de red en Twitch, y que el popup sepa si la pestaña activa es Twitch. |
| `https://spade.twitch.tv/*`, `https://countess.twitch.tv/*`, `https://client-event-reporter.twitch.tv/*` | Dominios de telemetría de Twitch; solo sirven para bloquear sus peticiones con `rules.json`. |
| `https://*.amazon-adsystem.com/*`, `https://*.doubleclick.net/*`, `https://*.googlesyndication.com/*` | Dominios de anuncios y analítica que carga Twitch; solo sirven para bloquear sus peticiones con `rules.json`. |

Sin página de fondo, sin telemetría propia y sin código remoto: la extensión no envía datos, solo bloquea peticiones que haría Twitch. En Firefox, `data_collection_permissions` declara `none`.

### Desarrollo

Requisitos: Node.js 20 o superior. Los scripts están en [`scripts/cleaner-twitch/`](../../scripts/cleaner-twitch/) y se ejecutan desde la raíz del repositorio.

| Acción | Linux | Windows |
| --- | --- | --- |
| Instalar dependencias | `scripts/cleaner-twitch/linux/setup.sh` | `scripts\cleaner-twitch\windows\setup.bat` |
| Compilar (ambos navegadores o uno) | `scripts/cleaner-twitch/linux/build.sh [chrome\|firefox]` | `scripts\cleaner-twitch\windows\build.bat [chrome\|firefox]` |
| Compilar al guardar cambios | `scripts/cleaner-twitch/linux/dev.sh [chrome\|firefox]` | `scripts\cleaner-twitch\windows\dev.bat [chrome\|firefox]` |
| Abrir un navegador de pruebas | `scripts/cleaner-twitch/linux/run.sh [firefox\|chrome]` | `scripts\cleaner-twitch\windows\run.bat [firefox\|chrome]` |
| Generar los `.zip` en `releases/` | `scripts/cleaner-twitch/linux/package.sh` | `scripts\cleaner-twitch\windows\package.bat` |
| Firmar para Firefox (no listada) | `scripts/cleaner-twitch/linux/sign-firefox.sh` | `scripts\cleaner-twitch\windows\sign-firefox.bat` |
| Release completa | `scripts/cleaner-twitch/linux/release.sh` | `scripts\cleaner-twitch\windows\release.bat` |
| Borrar `dist/` y `web-ext-artifacts/` | `scripts/cleaner-twitch/linux/clean.sh` | `scripts\cleaner-twitch\windows\clean.bat` |

Desde esta carpeta también sirven `npm run build`, `npm run dev`, `npm run typecheck`, `npm run lint:firefox`, `npm run start:firefox` y `npm run package`. `run.sh` y `start:firefox` usan un perfil temporal de `web-ext`; `start:firefox` y `start:chrome` abren `https://www.twitch.tv/`.

- **Discos exFAT / FAT32:** los scripts lanzan `typescript` y `web-ext` con `node tools/bin.mjs`, igual que en `zreader`, para no depender de `node_modules/.bin`.
- **Firma:** las claves `WEB_EXT_API_KEY` y `WEB_EXT_API_SECRET` se leen del entorno o de `projects/.env` (ignorado en git y compartido por todos los proyectos).

### Estado

- Comprobada el 2026-12-25 en Chromium con Twitch real, sin sesión y con los temas claro y oscuro de Twitch: portada, directorio, canal en directo y canal desconectado, entre 1150 y 1900 px de ancho. `TODO(owner)`: probar con sesión iniciada (canales seguidos, notificaciones), en Firefox y junto a `zreader`, y anotar la fecha en [`src/content/twitch.css`](src/content/twitch.css).
- Twitch cambia los nombres de sus elementos a menudo: si algo no se oculta, el bloque afectado está aislado en `twitch.css` o en su función de `mark.ts`.
- `package-lock.json` se crea con el primer `setup`; las versiones de desarrollo son las mismas que en `zreader` y `cleaner-youtube`.

---

## ENGLISH

A Chrome and Firefox extension that **cleans up Twitch**: it removes the extra menus and buttons from the top bar, leaves only the recommended live channels section on the home page without its title and in three columns, cleans up the side panel, hides sponsored banners, subscription and Bits buttons, streamer goals and chat events, separates chat messages with a line, squares the avatars with rounded corners, applies a darker theme matching `zreader` and blocks telemetry and ads so the page loads faster.

### What it removes

| Element | Where | Switch |
| --- | --- | --- |
| Following, Browse, the three-dot menu and the right-hand buttons and icons (notifications, whispers, messages, Bits, “No ads” or Turbo…); the logo, search box and avatar are kept | Top bar | Top bar menus |
| “Live channels” and “Recommended categories” sections; all followed channels are shown, including offline ones, without pressing “Show more” | Side panel | Side panel channels and categories |
| Category and tags on stream cards | Home page, directory and search | Category and tags |
| Everything else on the home page; “Live channels we think you'll like” is kept, without its title, in 3 columns and with more recommendations loaded by pressing “Show more” | Home page | Recommended channels only |
| Sponsored banners, promotions and sponsored cards | Whole site | Sponsored banners |
| Subscribe, gift a subscription, buy Bits and the subs and Bits discount notices | Channel page | Subscription and Bits buttons |
| Streamer goals and “Plus goal” | Channel page | Streamer goals |
| Gaps and misalignments on the channel page: “About” aligned with the avatar and at full width, “Live” label as wide as the avatar and buttons on the same edge | Channel page | Channel proportions |
| Separator line between each message | Chat | Chat dividers |
| Chat notices and events: subscriptions, gifts, raids, announcements, hype train and event banners | Chat | Chat events and notices |
| Round avatars; they become squares with rounded corners | Whole site | Square avatars |
| Rounded corners on stream thumbnails | Whole site | Rounded thumbnails |
| Darker, neutral Twitch colors with the `zreader` Better Dark Dev palette | Whole site | zreader dark theme |
| Header blur, long transitions and painting off-screen cards | Whole site | Optimise loading and animations |
| Twitch telemetry and ads and analytics domains | Network | Block telemetry and ads |

### How it works

```text
src/
├── content/
│   ├── twitch.css  Twitch styles and selectors; applied by the browser from the manifest
│   ├── light-base.css  Twitch's dark variables for accounts on the light theme
│   ├── mark.ts     marks elements that depend on text or structure with data-ct-*
│   └── index.ts    writes data-ct on <html> with the active parts (≈1 kB)
├── rules.json      declarativeNetRequest static rules that block telemetry and ads
├── popup/          UI (Preact) in the Enki style, same as zreader
├── shared/         settings model
├── _locales/       Spanish and English strings
└── icons/
```

- **Static CSS:** the browser applies `twitch.css` at `document_start`. Every rule is behind `:root[data-ct~=...]`; with the extension off or a switch disabled, Twitch looks exactly as it does without it.
- **Minimal marks:** JavaScript is only used for what fixed selectors cannot resolve: the home section to keep, the side panel titles, the top bar controls, sponsored banners, donation buttons and goals. `mark.ts` marks those elements with `data-ct-*` and CSS does the rest.
- **Home page:** `mark.ts` finds the “Live channels we think you'll like” title (or its Spanish equivalent), keeps its section, hides its siblings up to `<main>`, removes the title with “Show more” and turns the row of cards into a 3-column grid. It also presses its “Show more” button up to 4 times to load more recommendations; it does not press again if Twitch replaces the button with another one with the same label and the number of cards does not increase. All other sections, including “Continue watching” and promoted carousels, are hidden.
- **Top bar:** the logo, search box, avatar (the rightmost visible control) and session buttons are kept; Following, Browse, the three-dot menu and every icon and promotion on the right (notifications, whispers, messages, Bits, Turbo or “No ads”) are hidden.
- **Side panel:** sections titled “Live channels” or “Recommended categories” (and their Spanish equivalents) are hidden, and “Show more” in “Followed channels” is pressed automatically so every followed channel appears, including offline ones, with at most 2 attempts and no repeat if the button is replaced without loading more channels.
- **Stream cards:** `mark.ts` marks each card with `data-ct-card` from its channel link (`preview-card-channel-link`); inside it, the category (`preview-card-game-link` and links to `/directory/game/` or `/directory/category/`) and tags (`tw-tag` and their containers) are hidden.
- **Chat:** every message line gets a bottom border and a small margin; system notices (`user-notice-line`), the hype train, event banners (`community-highlight`) and announcements are hidden.
- **Avatars and thumbnails:** profile images (including `jtv_user_pictures`, `profile_image-` and `user-default-pictures`) and their wrappers go from circular to square with `border-radius: 7px`; stream thumbnails (`previews-ttv`, preview cards and `thumbnail` elements) use `border-radius: 8px`.
- **Dark theme:** Twitch's palette (`#080808`, `#0d0d0d`, `#101010`, `#181818`, text `#eeeeee`/`#c4c4c4`/`#929292` and 10 % ink borders) is overridden with `!important`, along with the `--zrbg--*`, `--zrfg--*` and `--zrbd--*` variables created by `zreader`, so both themes match. Font, thumbnails, badges and the player are not touched.
- **Performance:** a single `MutationObserver` on `<html>`, at most one pass per frame, no `setInterval`; it ignores chat, player and tooltip changes. In addition, the performance switch removes the header `backdrop-filter`, shortens transitions and uses `content-visibility: auto` on cards.
- **Network:** `rules.json` is a `declarativeNetRequest` static ruleset. It blocks Twitch telemetry (`spade.twitch.tv`, `countess.twitch.tv`, `client-event-reporter.twitch.tv`) and the ads and analytics domains (`amazon-adsystem.com`, `doubleclick.net`, `googlesyndication.com`). It does not block the video domains (`ttvnw.net`, `usher.ttvnw.net`, `playlist.ttvnw.net`, `hls.ttvnw.net`). Ads stitched into the video stream cannot be removed by network blocking alone. The popup enables or disables the ruleset with `updateEnabledRulesets`.
- **No polling, no background:** no background page, no `setInterval`, and the extension makes no network requests of its own. Selectors are isolated per feature in one file (`twitch.css`) with the check date.

### Compatibility with zreader

- `twitch.css` is not visible to `zreader` (it is not in the page's `document.styleSheets`).
- The dark theme uses the same Better Dark Dev palette as the popup and `zreader`'s theme, and overrides both Twitch's variables and the ones adapted by `zreader`; the result is the same dark tone with `zreader` on or off.
- `zreader` keeps control of the font, text stroke and the rest of the page; this extension changes no typefaces and does not recolor thumbnails, badges or player controls.
- The popup uses the same Better Dark Dev palette, typefaces, switches and buttons as the `zreader` popup ([`.docs/tema-diseno-estilo-enki.md`](../../.docs/tema-diseno-estilo-enki.md)).

### Permissions

| Permission | Reason |
| --- | --- |
| `storage` | Store the settings in `chrome.storage.local`. |
| `declarativeNetRequest` | Apply `rules.json` and enable or disable it from the popup. |
| `https://www.twitch.tv/*` | Apply `twitch.css`, the script and the network rules on Twitch, and let the popup know whether the active tab is Twitch. |
| `https://spade.twitch.tv/*`, `https://countess.twitch.tv/*`, `https://client-event-reporter.twitch.tv/*` | Twitch telemetry domains; they are only used to block their requests with `rules.json`. |
| `https://*.amazon-adsystem.com/*`, `https://*.doubleclick.net/*`, `https://*.googlesyndication.com/*` | Ads and analytics domains that Twitch loads; they are only used to block their requests with `rules.json`. |

No background page, no telemetry of its own and no remote code: the extension sends no data, it only blocks requests Twitch would make. On Firefox, `data_collection_permissions` declares `none`.

### Development

Requirements: Node.js 20 or later. The scripts live in [`scripts/cleaner-twitch/`](../../scripts/cleaner-twitch/) and run from the repository root; see the table in the Spanish section. From this folder, `npm run build`, `npm run dev`, `npm run typecheck`, `npm run lint:firefox`, `npm run start:firefox` and `npm run package` also work. `run.sh` and `start:firefox` use a temporary `web-ext` profile; `start:firefox` and `start:chrome` open `https://www.twitch.tv/`.

### Status

- Checked on 2026-12-25 in Chromium against live Twitch, signed out and with Twitch's light and dark themes: home page, directory, live channel and offline channel, between 1150 and 1900 px wide. `TODO(owner)`: test signed in (followed channels, notifications), on Firefox and next to `zreader`, and record the date in [`src/content/twitch.css`](src/content/twitch.css).
- Twitch changes its element names often: if something is not hidden, the affected block is isolated in `twitch.css` or in its `mark.ts` function.
- `package-lock.json` is created by the first `setup`; the development versions are the same as in `zreader` and `cleaner-youtube`.
