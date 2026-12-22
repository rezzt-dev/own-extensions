# github-suite

> **Versión `0.1.0`, sin publicar / unreleased.** Estructura de GitHub comprobada el 2026-12-16 contra el HTML y el CSS que sirve GitHub, todavía sin prueba en el navegador: ver [Estado](#estado). / GitHub structure checked on 2026-12-16 against the HTML and CSS GitHub serves, not yet tested in the browser: see [Status](#status).

## CASTELLANO

Extensión para Chrome y Firefox que reúne en una sola, más ligera, lo que hacían cuatro:

- **Ancho completo** en todo GitHub, con tope opcional de 1920, 1600 o 1440 px. Sustituye a *Wide GitHub*.
- **Cabecera sin menú comercial:** sin sesión iniciada, oculta *Products*, *Developers*, *Businesses*, *Resources* y *Pricing*; el buscador y los botones de iniciar sesión y registrarse se quedan.
- **Iconos de ficheros** del tema Material Icon Theme en el listado de la portada del repositorio, en `/tree/` y en el árbol lateral de `/tree/` y `/blob/`. Sustituye a *Material Icons for GitHub*.
- **Iconos de carpetas**, cerradas y abiertas (las desplegadas en el árbol lateral usan su variante abierta). Sustituye a *GitHub Folders*.
- **Herramientas de fichero** en el listado: tamaño de cada fichero, botón para descargarlo y botón para copiar su contenido al portapapeles (también los Markdown). Sustituye a *Enhanced GitHub*.

### Qué aporta frente a las cuatro extensiones originales

- **Una sola extensión** con un solo juego de permisos: `storage` y `https://github.com/*`.
- **Ancho elegible:** 100 % o un tope de 1920, 1600 o 1440 px, sin estirar los formularios estrechos.
- **Script de contenido ligero:** no lleva el tema de iconos (≈1,1 MB); el fondo entrega solo los iconos que usa la página.
- **Activo solo donde hace falta:** los iconos se buscan únicamente en la portada del repositorio, `/tree/` y `/blob/`; en el resto de GitHub solo actúa el CSS de ancho.
- **Sin sondeos:** un único `MutationObserver` acotado al contenedor del repositorio, reenganchado en `turbo:render`; sin `setInterval`.
- **Temas claros:** variantes `_light` del tema cuando GitHub está en modo claro, salvo con `zreader` activo.
- **Sin permisos para la API:** los tamaños vienen de la API pública de GitHub, que admite peticiones de cualquier origen; el token es opcional y solo sube el límite o abre los repositorios privados.
- **Ajustes:** popup con interruptor general, ancho, iconos de ficheros y de carpetas, tamaños, botones y token, con el mismo diseño que `zreader`.

### Cómo funciona

```text
src/
├── content/
│   ├── github.css  hoja del manifiesto: importa wide.css e icons.css; la compilación añade las clases de color
│   ├── wide.css    ancho completo (contenedores de Primer CSS y PageLayout de Primer React)
│   ├── icons.css   oculta el octicon sustituido, muestra el icono propio y elige la variante clara u oscura
│   ├── tools.css   tamaño y botones de cada fichero, sin colores propios (currentColor)
│   ├── header.css  oculta el menú comercial de la cabecera sin sesión
│   ├── github.ts   único módulo con selectores de GitHub y fecha de la última comprobación
│   ├── watch.ts    el único observador: programa las pasadas de los dos pintores
│   ├── icons.ts    pintor de iconos: sprite y sustitución de octicons
│   ├── files.ts    pintor de herramientas de fichero: tamaño, descarga y copia
│   └── index.ts    marca <html> (data-ghs, data-ghs-width) y decide en qué páginas se engancha el observador
├── background/     resuelve nombre → icono y entrega los símbolos; consulta los tamaños (sizes.ts)
├── popup/          interfaz (Preact) con el estilo Enki, igual que zreader y linkedin-fullwidth
├── shared/         modelo de ajustes, detección de páginas y protocolo de mensajes
├── _locales/       textos en castellano e inglés
└── icons/
tools/
├── build.mjs       compila con esbuild en dist/chrome y dist/firefox
└── icons.mjs       genera el mapa y los símbolos desde material-icon-theme
```

- **Ancho:** GitHub limita el contenido con `.container-xl` (1280 px), `.container-lg` (1012 px) y el `PageLayout` de Primer React (`data-width="large"` o `"xlarge"`). `wide.css` cambia ese tope por el elegido. Se respetan los formularios estrechos (`data-width="medium"`) y los rellenos laterales de GitHub.
- **Mapa precalculado:** `tools/icons.mjs` lee `material-icon-theme` (dependencia de desarrollo, versión fijada) al compilar y escribe en `material/` un `map.json` (≈130 kB: nombres de fichero, extensiones y carpetas, sin las variantes `.src`, `_src`, `-src` y `__src__`, que se resuelven al vuelo) y un JSON por icono, ya convertido en `<symbol>`. Los colores de los SVG pasan a clases (`.ghs-f*`, `.ghs-s*`, `.ghs-t*`) que se añaden a `github.css`.
- **Resolución con las reglas del tema:** nombre exacto; después extensiones de la más larga a la más corta (`app.spec.ts` → `spec.ts` → `ts`); carpetas por nombre o sin prefijo, con la abierta en `<id>-open`.
- **Sprite bajo demanda:** el script de contenido pide al fondo los nombres que ve en pantalla; el fondo responde con los ids y solo los símbolos que la página aún no tiene. Se insertan en un `<svg>` oculto, hijo de `<html>` (fuera de `<body>`, así sobrevive a `turbo:render`). Cada fila recibe un `<svg class="ghs-icon">` con `<use>` hacia el sprite.
- **Sin pelear con React:** el octicon de GitHub no se borra; se marca con `data-ghs-hide` y `icons.css` lo oculta. Si React lo sustituye, el icono huérfano se retira en la siguiente pasada. La primera pasada tras cada enganche espera a que la página esté ociosa para no interferir con la hidratación.
- **Coste acotado:** un solo `MutationObserver` sobre `main#js-repo-pjax-container`, solo en las páginas de código; cada cambio programa como mucho una pasada por fotograma de los dos pintores (iconos y herramientas de fichero). Las navegaciones (`turbo:render`, `turbo:load`, `soft-nav:*`, `popstate`, `pageshow`) solo deciden si se engancha o se suelta.
- **Todo bajo atributo:** las reglas empiezan por `:root[data-ghs~=...]`. Con la extensión apagada, GitHub se ve exactamente igual que sin ella; al apagar una pieza, el octicon original reaparece al instante.
- **Seguridad:** los símbolos se construyen con `createElementNS` a partir del JSON generado, con lista cerrada de etiquetas y atributos (sin `innerHTML` ni manejadores). El fondo solo atiende mensajes de su propio script de contenido en `https://github.com/`, valida tamaños y tipos, y solo lee ficheros del paquete.

### Tamaños, descarga y copia

- **Tamaño:** el fondo consulta `GET https://api.github.com/repos/<owner>/<repo>/contents/<ruta>?ref=<ref>`, una vez por carpeta, y guarda la respuesta 5 minutos. Una rama con `/` (`feature/x`) es ambigua en la URL: se prueba primero la referencia de un solo segmento y, si no existe, la siguiente partición (como mucho cuatro). Sin token: 60 consultas por hora por IP y solo repositorios públicos. Con un token de solo lectura: 5000 por hora y los repositorios privados a los que dé acceso. Si se agota el límite, no se vuelve a llamar hasta la hora que indica la API, y el tamaño vacío explica el motivo al pasar el ratón.
- **Token:** se guarda en `chrome.storage.local` de este navegador (no se sincroniza), el popup nunca lo muestra y solo el fondo lo envía, en la cabecera `Authorization`, a `api.github.com`. Basta un token *fine-grained* con permiso de solo lectura sobre *Contents*.
- **Descargar y copiar:** usan la URL `raw` de github.com (`/<owner>/<repo>/raw/<ref>/<ruta>`), que sigue la sesión de GitHub y redirige a `raw.githubusercontent.com`. Descargar crea un enlace temporal con el nombre del fichero; si el script no puede leerlo, lo abre en una pestaña nueva. Copiar descarta los binarios (byte nulo en los primeros 8 kB) y los ficheros de más de 5 MB; a diferencia de Enhanced GitHub, funciona también con Markdown porque copia el fuente.
- **Dónde:** en cada fila de fichero del listado (portada y `/tree/`); no en carpetas, submódulos ni enlaces simbólicos. En escritorio los botones aparecen al pasar por la fila o con el foco del teclado; el tamaño se ve siempre. En `/blob/` GitHub ya trae «Copy raw file» y «Download raw file», así que no se duplican.

### Compatibilidad con zreader

- `github.css` llega desde el manifiesto, así que `zreader` no la ve ni la reescribe, y no cambia colores, fondos, bordes ni fuentes de GitHub: el tema oscuro y la fuente de `zreader` se aplican igual con las dos extensiones activas.
- `zreader` recolorea los atributos `fill` y `stroke` de los SVG y los estilos en línea. Por eso el sprite no lleva colores en atributos ni en `style`: los colores son clases de `github.css`. Los iconos conservan sus colores originales con o sin `zreader`.
- Con GitHub en modo claro, se usan las variantes claras del tema, salvo si `zreader` está oscureciendo la página (detectado por el `<style data-zr="base">` que deja en `<html>`): entonces van mejor los iconos normales.
- El popup usa la misma paleta Better Dark Dev, tipografías, interruptores, selector segmentado y botones que el de `zreader` ([`.docs/tema-diseno-estilo-enki.md`](../../.docs/tema-diseno-estilo-enki.md)).

### Permisos

| Permiso | Motivo |
| --- | --- |
| `storage` | Guardar los ajustes en `chrome.storage.local`. |
| `https://github.com/*` | Aplicar `github.css` y el script en GitHub, y que el popup sepa qué repositorio hay en la pestaña activa. Es el único sitio al que accede. |

Peticiones de red: solo a GitHub y solo para las herramientas de fichero (la API de contenidos para los tamaños; `github.com/.../raw/...` y `raw.githubusercontent.com` al pulsar descargar o copiar). Las dos admiten CORS, por eso no hace falta ningún permiso de sitio más allá de `github.com`. Sin telemetría, sin servicios de terceros y sin código remoto. Los iconos salen del propio paquete con `chrome.runtime.getURL`; no hay `web_accessible_resources`, así que la página no puede detectar la extensión por sus ficheros. En Firefox, `data_collection_permissions` declara `none`.

### Terceros

Los iconos proceden de [Material Icon Theme](https://github.com/material-extensions/vscode-material-icon-theme) (paquete npm `material-icon-theme`, versión fijada en `package.json`), con licencia MIT. La compilación copia su aviso a `material/LICENSE.txt` dentro del paquete. Los iconos no se versionan en este repositorio: se generan desde `node_modules/` al compilar.

### Desarrollo

Requisitos: Node.js 20 o superior. Los scripts están en [`scripts/github-suite/`](../../scripts/github-suite/) y se ejecutan desde la raíz del repositorio.

| Acción | Linux | Windows |
| --- | --- | --- |
| Instalar dependencias | `scripts/github-suite/linux/setup.sh` | `scripts\github-suite\windows\setup.bat` |
| Compilar (ambos navegadores o uno) | `scripts/github-suite/linux/build.sh [chrome\|firefox]` | `scripts\github-suite\windows\build.bat [chrome\|firefox]` |
| Compilar al guardar cambios | `scripts/github-suite/linux/dev.sh [chrome\|firefox]` | `scripts\github-suite\windows\dev.bat [chrome\|firefox]` |
| Abrir un navegador de pruebas en GitHub | `scripts/github-suite/linux/run.sh [firefox\|chrome]` | `scripts\github-suite\windows\run.bat [firefox\|chrome]` |
| Generar los `.zip` en `releases/` | `scripts/github-suite/linux/package.sh` | `scripts\github-suite\windows\package.bat` |
| Firmar para Firefox (no listada) | `scripts/github-suite/linux/sign-firefox.sh` | `scripts\github-suite\windows\sign-firefox.bat` |
| Borrar `dist/` y `releases/` | `scripts/github-suite/linux/clean.sh` | `scripts\github-suite\windows\clean.bat` |

Desde esta carpeta también sirven `npm run build`, `npm run dev`, `npm run typecheck`, `npm run lint:firefox`, `npm run start:firefox` y `npm run package`. `run.sh` y `start:firefox` usan un perfil temporal de `web-ext`; no hace falta iniciar sesión para ver repositorios públicos.

- **Discos exFAT / FAT32:** [`.npmrc`](.npmrc) instala con `bin-links=false` y los scripts lanzan `typescript` y `web-ext` con `node tools/bin.mjs`, igual que en `zreader`.
- **Firma:** copia [`projects/.env.example`](../.env.example) como `projects/.env` (ignorado en git, compartido por todos los proyectos) con las claves de la API de AMO.

### Estado

- Comprobado el 2026-12-16 sin navegador: el listado de ficheros (`tr.react-directory-row`, octicons y nombre en `a[title]`), el contenedor `main#js-repo-pjax-container`, las reglas de ancho de Primer y las clases del árbol de Primer React, contra el HTML y el CSS que sirve GitHub. El generador de iconos se ha probado con `material-icon-theme` 5.41.0 (1261 iconos) y la resolución de nombres con casos reales; la consulta de tamaños, contra la API real (portada, `/tree/`, rama inexistente, ruta que es un fichero y caché); el código pasa la comprobación de tipos.
- `TODO(owner)`: instalar dependencias, compilar, pasar `npm run lint:firefox` y probar en un perfil temporal: portada, `/tree/`, `/blob/` con el árbol lateral (carpetas abiertas y cerradas), modo claro y oscuro, con y sin `zreader`, el ancho en issues, pull requests y perfil, descargar y copiar en un repositorio público y en uno privado (en Firefox, comprobar que la sesión llega a `raw` en los privados), y la cabecera sin sesión en escritorio y con el menú móvil. Anotar la fecha en [`src/content/github.ts`](src/content/github.ts) y [`src/content/wide.css`](src/content/wide.css).
- Fuera de alcance por ahora: los iconos y herramientas en la lista de ficheros de las pull requests (`TODO(owner)`).
- `package-lock.json` se crea con el primer `setup`; las versiones de desarrollo son las mismas que en `zreader`, más `material-icon-theme`.

---

## ENGLISH

A Chrome and Firefox extension that bundles into a single, lighter one what four used to do:

- **Full width** across GitHub, with an optional cap of 1920, 1600 or 1440 px. Replaces *Wide GitHub*.
- **Header without the marketing menu:** when signed out, hides *Products*, *Developers*, *Businesses*, *Resources* and *Pricing*; search and the sign-in and sign-up buttons stay.
- **File icons** from Material Icon Theme in the repository home listing, in `/tree/` and in the side file tree of `/tree/` and `/blob/`. Replaces *Material Icons for GitHub*.
- **Folder icons**, closed and open (folders expanded in the side tree use their open variant). Replaces *GitHub Folders*.
- **File tools** in the listing: size of each file, a button to download it and a button to copy its contents to the clipboard (Markdown included). Replaces *Enhanced GitHub*.

### What it adds over the four original extensions

- **A single extension** with a single set of permissions: `storage` and `https://github.com/*`.
- **Selectable width:** 100% or a cap of 1920, 1600 or 1440 px, without stretching narrow forms.
- **Lightweight content script:** it does not carry the icon theme (≈1.1 MB); the background hands over only the icons the page uses.
- **Active only where needed:** icons are only looked for on the repository home, `/tree/` and `/blob/`; on the rest of GitHub only the width CSS applies.
- **No polling:** a single `MutationObserver` scoped to the repository container, re-hooked on `turbo:render`; no `setInterval`.
- **Light themes:** the theme's `_light` variants when GitHub is in light mode, unless `zreader` is active.
- **No permissions for the API:** sizes come from GitHub's public API, which accepts requests from any origin; the token is optional and only raises the limit or opens private repositories.
- **Settings:** popup with a main switch, width, file and folder icons, sizes, buttons and token, with the same design as `zreader`.

### How it works

```text
src/
├── content/
│   ├── github.css  manifest stylesheet: imports wide.css and icons.css; the build appends the color classes
│   ├── wide.css    full width (Primer CSS containers and the Primer React PageLayout)
│   ├── icons.css   hides the replaced octicon, shows the own icon and picks the light or dark variant
│   ├── tools.css   size and buttons of each file, with no own colors (currentColor)
│   ├── header.css  hides the signed-out header marketing menu
│   ├── github.ts   the only module with GitHub selectors and the date of the last check
│   ├── watch.ts    the only observer: schedules the passes of both painters
│   ├── icons.ts    icon painter: sprite and octicon replacement
│   ├── files.ts    file tools painter: size, download and copy
│   └── index.ts    tags <html> (data-ghs, data-ghs-width) and decides on which pages the observer is hooked
├── background/     resolves name → icon and hands over the symbols; queries the sizes (sizes.ts)
├── popup/          UI (Preact) in the Enki style, same as zreader and linkedin-fullwidth
├── shared/         settings model, page detection and message protocol
├── _locales/       Spanish and English strings
└── icons/
tools/
├── build.mjs       builds with esbuild into dist/chrome and dist/firefox
└── icons.mjs       generates the map and the symbols from material-icon-theme
```

- **Width:** GitHub caps the content with `.container-xl` (1280 px), `.container-lg` (1012 px) and the Primer React `PageLayout` (`data-width="large"` or `"xlarge"`). `wide.css` swaps that cap for the chosen one. Narrow forms (`data-width="medium"`) and GitHub's side padding are left alone.
- **Precomputed map:** at build time `tools/icons.mjs` reads `material-icon-theme` (a development dependency with a pinned version) and writes to `material/` a `map.json` (≈130 kB: file names, extensions and folders, without the `.src`, `_src`, `-src` and `__src__` variants, which are resolved on the fly) and one JSON per icon, already turned into a `<symbol>`. SVG colors become classes (`.ghs-f*`, `.ghs-s*`, `.ghs-t*`) appended to `github.css`.
- **Resolution with the theme's rules:** exact name; then extensions from longest to shortest (`app.spec.ts` → `spec.ts` → `ts`); folders by name or without the prefix, with the open one at `<id>-open`.
- **On-demand sprite:** the content script asks the background for the names it sees on screen; the background answers with the ids and only the symbols the page does not have yet. They go into a hidden `<svg>` that is a child of `<html>` (outside `<body>`, so it survives `turbo:render`). Each row gets an `<svg class="ghs-icon">` with a `<use>` pointing to the sprite.
- **No fighting React:** GitHub's octicon is not deleted; it is tagged with `data-ghs-hide` and `icons.css` hides it. If React replaces it, the orphan icon is removed on the next pass. The first pass after each hook waits for the page to be idle so it does not interfere with hydration.
- **Bounded cost:** a single `MutationObserver` on `main#js-repo-pjax-container`, only on code pages; each change schedules at most one pass per frame of both painters (icons and file tools). Navigations (`turbo:render`, `turbo:load`, `soft-nav:*`, `popstate`, `pageshow`) only decide whether to hook or unhook.
- **Everything behind an attribute:** rules start with `:root[data-ghs~=...]`. With the extension off, GitHub looks exactly as it does without it; when a piece is turned off, the original octicon comes back instantly.
- **Security:** symbols are built with `createElementNS` from the generated JSON, with a closed list of tags and attributes (no `innerHTML`, no handlers). The background only answers messages from its own content script on `https://github.com/`, validates sizes and types, and only reads files from the package.

### Sizes, download and copy

- **Size:** the background queries `GET https://api.github.com/repos/<owner>/<repo>/contents/<path>?ref=<ref>`, once per folder, and keeps the answer for 5 minutes. A branch with `/` (`feature/x`) is ambiguous in the URL: the single-segment ref is tried first and, if it does not exist, the next split (up to four). Without a token: 60 requests per hour per IP and only public repositories. With a read-only token: 5000 per hour and the private repositories it grants access to. When the limit is reached, no more calls are made until the time the API reports, and the empty size explains why on hover.
- **Token:** stored in this browser's `chrome.storage.local` (not synced), never shown by the popup and only sent by the background, in the `Authorization` header, to `api.github.com`. A fine-grained token with read-only access to *Contents* is enough.
- **Download and copy:** they use github.com's `raw` URL (`/<owner>/<repo>/raw/<ref>/<path>`), which follows the GitHub session and redirects to `raw.githubusercontent.com`. Download creates a temporary link with the file name; if the script cannot read it, it opens it in a new tab. Copy skips binaries (a null byte in the first 8 kB) and files over 5 MB; unlike Enhanced GitHub, it also works with Markdown because it copies the source.
- **Where:** on every file row of the listing (home and `/tree/`); not on folders, submodules or symlinks. On desktop the buttons show when hovering the row or with keyboard focus; the size is always visible. On `/blob/` GitHub already offers "Copy raw file" and "Download raw file", so they are not duplicated.

### Compatibility with zreader

- `github.css` comes from the manifest, so `zreader` neither sees nor rewrites it, and it does not change GitHub's colors, backgrounds, borders or fonts: the `zreader` dark theme and font apply the same with both extensions enabled.
- `zreader` recolors the `fill` and `stroke` attributes of SVGs and inline styles. That is why the sprite carries no colors in attributes or `style`: colors are classes in `github.css`. The icons keep their original colors with or without `zreader`.
- With GitHub in light mode, the theme's light variants are used, unless `zreader` is darkening the page (detected through the `<style data-zr="base">` it leaves on `<html>`): then the regular icons fit better.
- The popup uses the same Better Dark Dev palette, typefaces, switches, segmented control and buttons as the `zreader` popup ([`.docs/tema-diseno-estilo-enki.md`](../../.docs/tema-diseno-estilo-enki.md)).

### Permissions

| Permission | Reason |
| --- | --- |
| `storage` | Store the settings in `chrome.storage.local`. |
| `https://github.com/*` | Apply `github.css` and the script on GitHub, and let the popup know which repository the active tab is on. It is the only site it accesses. |

Network requests: only to GitHub and only for the file tools (the contents API for sizes; `github.com/.../raw/...` and `raw.githubusercontent.com` when download or copy is pressed). Both allow CORS, so no site permission beyond `github.com` is needed. No telemetry, no third-party services and no remote code. The icons come from the package itself through `chrome.runtime.getURL`; there are no `web_accessible_resources`, so the page cannot detect the extension through its files. On Firefox, `data_collection_permissions` declares `none`.

### Third parties

The icons come from [Material Icon Theme](https://github.com/material-extensions/vscode-material-icon-theme) (npm package `material-icon-theme`, version pinned in `package.json`), under the MIT license. The build copies its notice to `material/LICENSE.txt` inside the package. The icons are not versioned in this repository: they are generated from `node_modules/` at build time.

### Development

Requirements: Node.js 20 or later. The scripts live in [`scripts/github-suite/`](../../scripts/github-suite/) and run from the repository root; see the table in the Spanish section. From this folder, `npm run build`, `npm run dev`, `npm run typecheck`, `npm run lint:firefox`, `npm run start:firefox` and `npm run package` also work. `run.sh` and `start:firefox` use a temporary `web-ext` profile; there is no need to sign in to view public repositories.

### Status

- Checked on 2026-12-16 without a browser: the file listing (`tr.react-directory-row`, octicons and the name in `a[title]`), the `main#js-repo-pjax-container` container, Primer's width rules and the Primer React tree classes, against the HTML and CSS GitHub serves. The icon generator was tested with `material-icon-theme` 5.41.0 (1261 icons) and name resolution with real cases; the size query, against the real API (home, `/tree/`, missing branch, a path that is a file and the cache); the code passes the type check.
- `TODO(owner)`: install the dependencies, build, run `npm run lint:firefox` and test in a temporary profile: home, `/tree/`, `/blob/` with the side tree (open and closed folders), light and dark mode, with and without `zreader`, the width on issues, pull requests and profiles, download and copy on a public and a private repository (on Firefox, check that the session reaches `raw` for private ones), and the signed-out header on desktop and with the mobile menu. Record the date in [`src/content/github.ts`](src/content/github.ts) and [`src/content/wide.css`](src/content/wide.css).
- Out of scope for now: icons and tools in the pull request file list (`TODO(owner)`).
- `package-lock.json` is created by the first `setup`; the development versions are the same as in `zreader`, plus `material-icon-theme`.
