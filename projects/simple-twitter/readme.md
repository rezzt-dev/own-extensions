# simple-twitter

> **Versión `0.2.4`, sin publicar / unreleased.** Comprobada el 2026-12-22 en Chromium sobre `https://x.com/X` sin sesión; pendiente probar con sesión y con `zreader`: ver [Estado](#estado). / Checked on 2026-12-22 in Chromium on `https://x.com/X` logged out; logged-in and `zreader` tests pending: see [Status](#status).

## CASTELLANO

Extensión para Chrome y Firefox que **limpia X (Twitter)** y ajusta el ancho de la interfaz: permite elegir qué elementos de la barra lateral izquierda se muestran u ocultan, oculta por completo el panel lateral derecho, deja solo las pestañas «Para ti» y «Siguiendo» en la cabecera de inicio, permite mostrar u ocultar por separado la navegación y la cronología y lleva el ancho desde el valor por defecto de X hasta el ancho completo con un deslizante de 6 posiciones.

### Qué elimina y qué cambia

| Elemento | Control | Por defecto |
| --- | --- | --- |
| Cada elemento de la barra lateral izquierda (inicio, explorar, notificaciones, seguir, chat, llamadas, grok, historia, estudio para crear…, artículos, premium, perfil y más opciones) | Lista compacta «Barra lateral» con un interruptor por elemento | Visibles: inicio, notificaciones, chat y perfil; ocultos: el resto |
| Panel lateral derecho completo (tendencias, a quién seguir, pie…) | Ocultar panel derecho | Activado |
| Pestañas «NBA» y «+» de la cabecera de inicio (solo quedan «Para ti» y «Siguiendo») | Quitar pestañas sobrantes | Activado |
| Botones flotantes de la esquina inferior derecha (Grok y chat) | Ocultar botones flotantes | Activado |
| Avatares redondos; pasan a cuadrados con las esquinas redondeadas | Avatares cuadrados | Activado |
| Ancho de la interfaz, del ancho por defecto de X al ancho completo con 4 pasos intermedios | Deslizante de ancho (0 a 5) | Ancho completo (5) |
| Mostrar la barra de navegación izquierda | Mostrar navegación | Activado |
| Mostrar la cronología central | Mostrar cronología | Activado |

La navegación y la cronología son las dos secciones de la interfaz: se pueden dejar las dos visibles o solo una de ellas. Los ajustes anteriores con «Quitar elementos de la barra lateral» se migran automáticamente: si estaba activado se ocultan los elementos secundarios y si estaba desactivado se muestran todos.

### Cómo funciona

```text
src/
├── content/
│   ├── twitter.css  estilos y selectores de x.com; los aplica el navegador desde el manifiesto
│   ├── mark.ts      marca elementos de la web nueva y clásica de X (nav, pestañas, panel, flotantes)
│   └── index.ts     escribe data-st en <html> con las piezas activas
├── popup/           interfaz (Preact) con el estilo Enki, igual que zreader
├── shared/          modelo de ajustes
├── _locales/        textos en castellano e inglés
└── icons/
```

- **CSS estático:** el navegador aplica `twitter.css` en `document_start`. `index.ts` escribe `data-st` en `<html>` con los ajustes activos y vigila solo ese atributo para volver a escribirlo si X lo borra al hidratar. `mark.ts` marca los elementos de la web clásica y de la nueva por estructura, enlace, texto y posición (como mucho una pasada por fotograma, sin `setInterval`).
- **Todo bajo atributo:** cada regla empieza por `:root[data-st~=...]`. Cada elemento de la barra lateral tiene su propio token `nh-*` y su marca `data-st-nav-item`, así que se puede ocultar por separado. Con la extensión apagada, un interruptor desactivado o el deslizante de ancho en la posición 0, X se ve exactamente igual que sin ella.
- **Ancho por niveles:** el deslizante tiene 6 posiciones (`0` a `5`). La `0` no aplica ninguna regla de ancho y deja el ancho por defecto de X; la `5` es el ancho completo. Los niveles `1` a `4` calculan un marco centrado con la navegación, el panel derecho (si está visible) y una cronología que crece de forma proporcional entre los 600 px por defecto y el ancho disponible de la ventana; el panel conserva su anchura junto a la cronología y, con el panel oculto, la cronología llega hasta el borde derecho del marco. En la web clásica se ensancha `main[role='main']` y `[data-testid='primaryColumn']` con un tope creciente desde ~1265 px.
- **Web clásica y nueva de X:** X está desplegando una web nueva sin `data-testid` (Tailwind, `nav`, `role="tab"`, `div[id^="urt:"]`). `mark.ts` marca los elementos por estructura, enlace, texto y posición (una pasada por fotograma como mucho, sin `setInterval`), y `twitter.css` aplica las reglas a las dos versiones.
- **Sin sondeos ni fondo:** no hay `background`, ni peticiones de red, ni `setInterval`. Los selectores están en `twitter.css` y `mark.ts`, con la fecha de comprobación.

### Compatibilidad con zreader

- `twitter.css` no lo ve `zreader` (no está en `document.styleSheets` de la página) y no pinta colores, fuentes ni controles de X: solo oculta elementos, ajusta la maquetación (anchos, flex, alineación) y cambia la forma de los avatares.
- El popup usa la misma paleta Better Dark Dev, tipografías, interruptores, deslizante y botones que el de `zreader` ([`.docs/tema-diseno-estilo-enki.md`](../../.docs/tema-diseno-estilo-enki.md)).

### Permisos

| Permiso | Motivo |
| --- | --- |
| `storage` | Guardar los ajustes en `chrome.storage.local`. |
| `https://x.com/*` | Aplicar `twitter.css` y el script en X, y que el popup sepa si la pestaña activa es X. |
| `https://twitter.com/*` | Lo mismo en el dominio antiguo, que redirige a `x.com`. |

Sin página de fondo, sin peticiones de red, sin telemetría y sin código remoto. En Firefox, `data_collection_permissions` declara `none`.

### Desarrollo

Requisitos: Node.js 20 o superior. Los scripts están en [`scripts/simple-twitter/`](../../scripts/simple-twitter/) y se ejecutan desde la raíz del repositorio.

| Acción | Linux | Windows |
| --- | --- | --- |
| Instalar dependencias | `scripts/simple-twitter/linux/setup.sh` | `scripts\simple-twitter\windows\setup.bat` |
| Compilar (ambos navegadores o uno) | `scripts/simple-twitter/linux/build.sh [chrome\|firefox]` | `scripts\simple-twitter\windows\build.bat [chrome\|firefox]` |
| Compilar al guardar cambios | `scripts/simple-twitter/linux/dev.sh [chrome\|firefox]` | `scripts\simple-twitter\windows\dev.bat [chrome\|firefox]` |
| Abrir un navegador de pruebas en X | `scripts/simple-twitter/linux/run.sh [firefox\|chrome]` | `scripts\simple-twitter\windows\run.bat [firefox\|chrome]` |
| Generar los `.zip` en `releases/` | `scripts/simple-twitter/linux/package.sh` | `scripts\simple-twitter\windows\package.bat` |
| Firmar para Firefox (no listada) | `scripts/simple-twitter/linux/sign-firefox.sh` | `scripts\simple-twitter\windows\sign-firefox.bat` |
| Release completa | `scripts/simple-twitter/linux/release.sh` | `scripts\simple-twitter\windows\release.bat` |
| Borrar `dist/` y `web-ext-artifacts/` | `scripts/simple-twitter/linux/clean.sh` | `scripts\simple-twitter\windows\clean.bat` |

Desde esta carpeta también sirven `npm run build`, `npm run dev`, `npm run typecheck`, `npm run lint:firefox`, `npm run start:firefox` y `npm run package`. `run.sh` y `start:firefox` usan un perfil temporal de `web-ext` y abren `https://x.com/`.

- **Discos exFAT / FAT32:** los scripts lanzan `typescript` y `web-ext` con `node tools/bin.mjs`, igual que en `zreader`, para no depender de `node_modules/.bin`.
- **Firma:** las claves de la API de AMO se leen de `projects/.env` (ignorado en git, compartido por todos los proyectos).

### Estado

- X cambia los nombres de sus elementos a menudo: si algo no se oculta, el selector afectado está aislado en `twitter.css`.
- Comprobado el 2026-12-22 en Chromium con la extensión cargada sobre `https://x.com/X` (sin sesión): los niveles 0 a 5 con el panel derecho visible y oculto, la navegación visible y oculta y la reescritura de `data-st` tras la hidratación. `TODO(owner)`: probar con sesión, con `zreader` y la lista individual de la barra lateral en X.
- `package-lock.json` se crea con el primer `setup`; las versiones de desarrollo son las mismas que en `zreader`.

---

## ENGLISH

A Chrome and Firefox extension that **cleans up X (Twitter)** and adjusts the interface width: it lets you choose which items of the left sidebar are shown or hidden, hides the whole right sidebar, leaves only the “For you” and “Following” tabs in the home header, allows showing or hiding the navigation and the timeline separately and takes the width from X's default value to full width with a 6-position slider.

### What it removes and changes

| Element | Control | Default |
| --- | --- | --- |
| Each item of the left sidebar (home, explore, notifications, follow, chat, calls, grok, history, creator studio…, articles, premium, profile and more options) | Compact “Sidebar” list with one switch per item | Visible: home, notifications, chat and profile; hidden: the rest |
| Whole right sidebar (trends, who to follow, footer…) | Hide right panel | On |
| “NBA” and “+” tabs in the home header (only “For you” and “Following” remain) | Remove extra tabs | On |
| Floating buttons in the bottom-right corner (Grok and chat) | Hide floating buttons | On |
| Round avatars; they become squares with rounded corners | Square avatars | On |
| Interface width, from X's default width to full width with 4 intermediate steps | Width slider (0 to 5) | Full width (5) |
| Show the left navigation sidebar | Show navigation | On |
| Show the central timeline | Show timeline | On |

The navigation and the timeline are the two sections of the interface: both can stay visible, or only one of them. Previous settings with “Remove sidebar items” are migrated automatically: if it was on, the secondary items are hidden; if it was off, all of them are shown.

### How it works

```text
src/
├── content/
│   ├── twitter.css  X styles and selectors; applied by the browser from the manifest
│   ├── mark.ts      marks elements of the new and classic X web app (nav, tabs, panel, floating buttons)
│   └── index.ts     writes data-st on <html> with the active settings
├── popup/           UI (Preact) in the Enki style, same as zreader
├── shared/          settings model
├── _locales/        Spanish and English strings
└── icons/
```

- **Static CSS:** the browser applies `twitter.css` at `document_start`. The script writes `data-st` on `<html>` with the active settings and watches only that attribute to write it again if X removes it while hydrating. `mark.ts` marks elements of the classic and new X web app by structure, link, text and position (at most one pass per frame, no `setInterval`), and `twitter.css` applies the rules to both.
- **Everything behind an attribute:** every rule starts with `:root[data-st~=...]`. Each sidebar item has its own `nh-*` token and its `data-st-nav-item` mark, so it can be hidden separately. With the extension off, a switch disabled or the width slider at position 0, X looks exactly as it does without it.
- **Width by levels:** the slider has 6 positions (`0` to `5`). Position `0` applies no width rules and keeps X's default width; position `5` is full width. Levels `1` to `4` compute a centered frame with the navigation, the right panel (when visible) and a timeline that grows proportionally between the default 600 px and the available window width; the panel keeps its width next to the timeline and, with the panel hidden, the timeline reaches the right edge of the frame. On the classic web app it widens `main[role='main']` and `[data-testid='primaryColumn']` with a cap growing from ~1265 px.
- **No polling, no background:** no `background`, no network requests, no `setInterval`. The selectors live in a single file (`twitter.css`) with the check date.

### Compatibility with zreader

- `twitter.css` is not visible to `zreader` (it is not in the page's `document.styleSheets`) and paints no X colors, fonts or controls: it only hides elements, adjusts the layout (widths, flex, alignment) and changes the avatar shape.
- The popup uses the same Better Dark Dev palette, typefaces, switches, slider and buttons as the `zreader` popup ([`.docs/tema-diseno-estilo-enki.md`](../../.docs/tema-diseno-estilo-enki.md)).

### Permissions

| Permission | Reason |
| --- | --- |
| `storage` | Store the settings in `chrome.storage.local`. |
| `https://x.com/*` | Apply `twitter.css` and the script on X, and let the popup know whether the active tab is X. |
| `https://twitter.com/*` | The same on the old domain, which redirects to `x.com`. |

No background page, no network requests, no telemetry and no remote code. On Firefox, `data_collection_permissions` declares `none`.

### Development

Requirements: Node.js 20 or later. The scripts live in [`scripts/simple-twitter/`](../../scripts/simple-twitter/) and run from the repository root; see the table in the Spanish section. From this folder, `npm run build`, `npm run dev`, `npm run typecheck`, `npm run lint:firefox`, `npm run start:firefox` and `npm run package` also work. `run.sh` and `start:firefox` use a temporary `web-ext` profile and open `https://x.com/`.

### Status

- X changes its element names often: if something is not hidden, the affected selector is isolated in `twitter.css`.
- Checked on 2026-12-22 in Chromium with the extension loaded on `https://x.com/X` (logged out): levels 0 to 5 with the right panel shown and hidden, the navigation shown and hidden, and `data-st` rewritten after hydration. `TODO(owner)`: test while logged in, with `zreader` and the individual sidebar list on X.
- `package-lock.json` is created by the first `setup`; the development versions are the same as in `zreader`.
