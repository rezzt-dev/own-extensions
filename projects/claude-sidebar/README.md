# claude-sidebar

> **Versión `0.1.0`, sin publicar / unreleased.** Compilada y revisada con `web-ext lint` el 2026-12-16; todavía sin prueba en el navegador: ver [Estado](#estado). / Built and checked with `web-ext lint` on 2026-12-16; not yet tested in the browser: see [Status](#status).

## CASTELLANO

Extensión para Firefox y Chrome que muestra [claude.ai](https://claude.ai) en la barra lateral del navegador, junto a la página que estás leyendo. Sustituye a *Claude in Sidebar* y añade:

- **Barra propia** con chat nuevo, recargar, abrir la conversación actual en una pestaña y ajustes.
- **Volver al último chat** al abrir el panel (desactivable; con el ajuste apagado no se guarda ninguna URL).
- **Menú contextual «Preguntar a Claude»** sobre el texto seleccionado: abre el panel con un chat nuevo que ya lleva la selección (desactivable).
- **Atajo de teclado** `Alt+Shift+C` para abrir y cerrar el panel, modificable desde el navegador.
- **Avisos claros** cuando falta el permiso de sitio, cuando hay que iniciar sesión o cuando claude.ai no carga dentro del panel, con botón para resolverlo.
- **Diseño de `zreader`:** misma paleta Better Dark Dev, tipografías, interruptores y botones ([`.docs/tema-diseno-estilo-enki.md`](../../.docs/tema-diseno-estilo-enki.md)).

### Cómo evita el bloqueo del iframe

claude.ai responde con `X-Frame-Options: SAMEORIGIN` y una `Content-Security-Policy` (comprobado el 2026-12-16 con una petición sin sesión), así que el navegador se niega a mostrarlo dentro de una página ajena. La extensión registra una regla de sesión de `declarativeNetRequest` ([`src/shared/frame-rule.ts`](src/shared/frame-rule.ts)) que quita esas dos cabeceras **solo** cuando se cumplen las tres condiciones:

- la petición va a `claude.ai` (o a un subdominio);
- es un marco (`sub_frame`), no una página completa ni un recurso;
- no pertenece a ninguna pestaña (`tabIds: [-1]`): es el caso del iframe del panel lateral.

Las pestañas normales de claude.ai reciben sus cabeceras intactas. La regla la crea el propio panel justo antes de cargar el marco, por lo que no hace falta que el fondo esté vivo; las reglas de sesión se borran al cerrar el navegador.

Se quita la CSP completa porque `declarativeNetRequest` no puede editar solo la directiva `frame-ancestors`; dentro del panel, claude.ai pierde así esa capa de defensa. `TODO(owner)`: comprobar en el navegador si la CSP de la aplicación con sesión lleva `frame-ancestors`; si no la lleva, basta con quitar `X-Frame-Options` y la CSP puede conservarse.

### Cómo funciona

```text
src/
├── background/index.ts   fondo sin estado: botón (Firefox), menú contextual y creación del menú al instalar
├── content/frame.ts      dentro del panel, informa de la URL actual de claude.ai; en las pestañas sale sin hacer nada
├── sidebar/              panel: sidebar.html (barra e iconos estáticos), sidebar.css y main.ts, sin dependencias
├── shared/
│   ├── claude.ts         único módulo con datos de claude.ai: origen, rutas y mensajes panel ↔ marco
│   ├── frame-rule.ts     regla de red que permite el iframe
│   ├── menu.ts           entrada del menú contextual
│   └── settings.ts       ajustes, último chat y pregunta pendiente
├── _locales/             textos en castellano e inglés
└── icons/
tools/build.mjs           compila con esbuild en dist/chrome y dist/firefox, con un manifiesto por navegador
```

- **Firefox:** `sidebar_action` y una página de evento (`background.scripts`) que Firefox descarga sola. El botón de la barra de herramientas llama a `sidebarAction.toggle()`; el atajo usa `_execute_sidebar_action` y no despierta al fondo.
- **Chrome:** `side_panel` y un *service worker*. Con `setPanelBehavior({ openPanelOnActionClick: true })` el botón y el atajo (`_execute_action`) abren el panel sin pasar por el fondo.
- **El fondo solo despierta** al instalar o actualizar (crea el menú), al pulsar el botón en Firefox y al usar el menú contextual. No escucha cambios de `storage`: el panel actualiza el menú directamente al cambiar el ajuste.
- **URL actual:** el panel no puede leer la URL de un marco de otro origen. `frame.js` se inyecta en claude.ai, comprueba que es el hijo directo del panel (en Chrome, también con `location.ancestorOrigins`) y envía la URL por `postMessage` con el origen exacto del panel. Detecta las navegaciones de la SPA con la API `navigation` o, si no existe, observando solo `<head>`. Antes de abrir en una pestaña, el panel le pide la URL al momento.
- **Menú contextual:** el fondo abre el panel en el mismo gesto del usuario y deja la selección (hasta 2000 caracteres) en `storage.session` con el identificador de la ventana; el panel de esa ventana la recoge, la borra y carga `https://claude.ai/new?q=<texto>`. Las pendientes de más de un minuto se descartan.
- **Ligereza:** sin Preact ni otras dependencias en ejecución (el panel puede quedarse abierto horas). JavaScript total de unos 6,5 kB minificado; sin `setInterval`, sin sondeos y sin peticiones de red propias.

### Compatibilidad con zreader

- El panel es una página de la extensión (`moz-extension://` o `chrome-extension://`), donde `zreader` no actúa; ya usa la paleta oscura de `zreader`.
- claude.ai dentro del marco es una página web normal: si `zreader` está activo en claude.ai, también lo oscurece dentro del panel, igual que en una pestaña.

### Permisos

| Permiso | Motivo |
| --- | --- |
| `https://claude.ai/*` | Cargar claude.ai en el panel e inyectar `frame.js`. Es el único sitio al que accede. |
| `declarativeNetRequestWithHostAccess` | Quitar `X-Frame-Options` y la CSP solo en el iframe del panel. Solo actúa donde ya hay permiso de sitio y no muestra aviso al instalar. |
| `storage` | Ajustes y último chat (`storage.local`); pregunta pendiente del menú contextual (`storage.session`). |
| `contextMenus` | Entrada «Preguntar a Claude» sobre la selección. |
| `sidePanel` (solo Chrome) | Panel lateral de Chrome. |

Sin telemetría, sin código remoto y sin servicios de terceros. Los datos se quedan en el navegador.

### Compilar y probar

```bash
cd projects/claude-sidebar
npm install --no-audit --no-fund   # o scripts/claude-sidebar/linux/setup.sh
npm run build                      # dist/chrome y dist/firefox
npm run typecheck
npm run lint:firefox
npm run start:firefox              # perfil temporal de Firefox
npm run package                    # .zip en releases/claude-sidebar/v-<version>/
```

Los scripts de `scripts/claude-sidebar/{linux,windows}/` son los mismos que los de `zreader` (`setup`, `build`, `dev`, `run`, `package`, `release`, `sign-firefox` y `clean`). `sign:firefox` y `release` leen las claves de `projects/.env`.

### Ocultar la cabecera de Firefox (opcional)

Firefox pinta sobre el panel su propia cabecera, con el título y una X. Es parte del navegador: ninguna extensión puede quitarla ni cambiar su estilo. Quien quiera ocultarla en su Firefox puede usar `scripts/claude-sidebar/linux/firefox-hide-header.sh` (Linux, Flatpak, Snap y macOS) o `scripts/claude-sidebar/windows/firefox-hide-header.bat`:

- añade a `chrome/userChrome.css` del perfil por defecto las reglas que ocultan `#sidebar-panel-header` (barra lateral nueva) y `#sidebar-header` (clásica), y activa `toolkit.legacyUserProfileCustomizations.stylesheets` en `user.js`;
- solo toca las líneas que lleva la marca `claude-sidebar:hide-header`; el resto del fichero se conserva y se puede ejecutar varias veces;
- `--remove` (`remove` en Windows) lo deshace, y `--profile <carpeta>` (en Windows, la carpeta como argumento) elige otro perfil, el que indica `about:support`;
- afecta a todas las barras laterales (marcadores, historial y otras extensiones), no solo a esta, y hay que reiniciar Firefox. Sin la X, el panel se cierra con el icono de la extensión o con el atajo.

Probado en Firefox 161 en Linux. El `.bat` solo se ha probado en parte con wine, cuyo `findstr` no admite `/b`, `/v` ni `/n`; falta comprobarlo en Windows (`TODO(owner)`).

### Estado

Hecho: código, manifiestos de Chrome y Firefox, `tsc --noEmit` sin errores y `web-ext lint` sin errores (2 avisos, los mismos que el resto de extensiones por `data_collection_permissions` con Firefox 128). Comprobado sin navegador, con dependencias prestadas de otro proyecto.

Pendiente (`TODO(owner)`), en un perfil temporal y con sesión iniciada:

- que claude.ai cargue en el panel en Firefox y en Chrome, y que la sesión de las pestañas sirva dentro del panel (cookies de terceros, *Total Cookie Protection* en Firefox);
- la comprobación de seguridad de Cloudflare dentro del marco;
- el inicio de sesión dentro del panel (con Google probablemente no funcione en un iframe: el aviso lleva a una pestaña);
- `https://claude.ai/new?q=<texto>`: que rellene el chat nuevo con la selección;
- si la CSP necesita quitarse (ver arriba) y si los artefactos de claude.ai, servidos desde otros dominios, se ven en el panel;
- dictado por micrófono y botones de copiar dentro del marco (`allow` del iframe);
- nombre definitivo: el nombre de la carpeta contiene el de una herramienta de IA (`agents.md`, sección 8).

---

## ENGLISH

Firefox and Chrome extension that shows [claude.ai](https://claude.ai) in the browser sidebar, next to the page you are reading. It replaces *Claude in Sidebar* and adds:

- **Own toolbar** with new chat, reload, open the current conversation in a tab, and settings.
- **Return to the last chat** when opening the panel (can be turned off; with the setting off no URL is stored).
- **“Ask Claude” context menu** on selected text: opens the panel with a new chat that already holds the selection (can be turned off).
- **Keyboard shortcut** `Alt+Shift+C` to open and close the panel, changeable from the browser.
- **Clear notices** when the site permission is missing, when you need to sign in or when claude.ai does not load inside the panel, with a button to fix it.
- **`zreader` design:** same Better Dark Dev palette, fonts, switches and buttons ([`.docs/tema-diseno-estilo-enki.md`](../../.docs/tema-diseno-estilo-enki.md)).

### How it gets around the iframe block

claude.ai responds with `X-Frame-Options: SAMEORIGIN` and a `Content-Security-Policy` (checked on 2026-12-16 with a signed-out request), so the browser refuses to show it inside another page. The extension registers a `declarativeNetRequest` session rule ([`src/shared/frame-rule.ts`](src/shared/frame-rule.ts)) that removes those two headers **only** when all three conditions hold:

- the request goes to `claude.ai` (or a subdomain);
- it is a frame (`sub_frame`), not a full page or a resource;
- it belongs to no tab (`tabIds: [-1]`): that is the sidebar iframe.

Regular claude.ai tabs get their headers untouched. The panel itself creates the rule right before loading the frame, so the background does not need to be alive; session rules are cleared when the browser closes.

The whole CSP is removed because `declarativeNetRequest` cannot edit just the `frame-ancestors` directive; inside the panel, claude.ai loses that defense layer. `TODO(owner)`: check in the browser whether the signed-in app CSP contains `frame-ancestors`; if it does not, removing `X-Frame-Options` is enough and the CSP can be kept.

### How it works

- **Firefox:** `sidebar_action` and an event page (`background.scripts`) that Firefox unloads on its own. The toolbar button calls `sidebarAction.toggle()`; the shortcut uses `_execute_sidebar_action` and does not wake the background.
- **Chrome:** `side_panel` and a service worker. With `setPanelBehavior({ openPanelOnActionClick: true })` the button and the shortcut (`_execute_action`) open the panel without going through the background.
- **The background only wakes up** on install or update (creates the menu), on a button click in Firefox and on a context menu click. It does not listen to `storage` changes: the panel updates the menu directly when the setting changes.
- **Current URL:** the panel cannot read the URL of a cross-origin frame. `frame.js` is injected into claude.ai, checks that it is the panel's direct child (in Chrome, also with `location.ancestorOrigins`) and sends the URL via `postMessage` to the panel's exact origin. It detects SPA navigations with the `navigation` API or, where missing, by observing `<head>` only. Before opening in a tab, the panel asks for the URL on the spot.
- **Context menu:** the background opens the panel within the user gesture and stores the selection (up to 2000 characters) in `storage.session` with the window id; that window's panel picks it up, deletes it and loads `https://claude.ai/new?q=<text>`. Pending items older than one minute are discarded.
- **Lightweight:** no Preact or other runtime dependencies (the panel may stay open for hours). About 6.5 kB of minified JavaScript in total; no `setInterval`, no polling and no network requests of its own.

### Compatibility with zreader

- The panel is an extension page (`moz-extension://` or `chrome-extension://`), where `zreader` does not act; it already uses the `zreader` dark palette.
- claude.ai inside the frame is a regular web page: if `zreader` is active on claude.ai, it darkens it inside the panel too, just like in a tab.

### Permissions

| Permission | Reason |
| --- | --- |
| `https://claude.ai/*` | Load claude.ai in the panel and inject `frame.js`. It is the only site it accesses. |
| `declarativeNetRequestWithHostAccess` | Remove `X-Frame-Options` and the CSP only in the panel iframe. It only acts where there is already a site permission and shows no install warning. |
| `storage` | Settings and last chat (`storage.local`); pending context menu question (`storage.session`). |
| `contextMenus` | “Ask Claude” entry on the selection. |
| `sidePanel` (Chrome only) | Chrome side panel. |

No telemetry, no remote code and no third-party services. Data stays in the browser.

### Build and test

See the commands in the Spanish section. The `scripts/claude-sidebar/{linux,windows}/` scripts are the same as the `zreader` ones (`setup`, `build`, `dev`, `run`, `package`, `release`, `sign-firefox` and `clean`). `sign:firefox` and `release` read the keys from `projects/.env`.

### Hiding the Firefox header (optional)

Firefox draws its own header, with the title and an X, above the panel. It is part of the browser: no extension can remove it or change its style. Anyone who wants to hide it in their Firefox can run `scripts/claude-sidebar/linux/firefox-hide-header.sh` (Linux, Flatpak, Snap and macOS) or `scripts/claude-sidebar/windows/firefox-hide-header.bat`:

- it adds the rules that hide `#sidebar-panel-header` (new sidebar) and `#sidebar-header` (classic) to `chrome/userChrome.css` in the default profile, and turns on `toolkit.legacyUserProfileCustomizations.stylesheets` in `user.js`;
- it only touches lines carrying the `claude-sidebar:hide-header` mark; the rest of the file is kept and it can be run more than once;
- `--remove` (`remove` on Windows) undoes it, and `--profile <folder>` (on Windows, the folder as an argument) picks another profile, the one shown in `about:support`;
- it affects every sidebar (bookmarks, history and other extensions), not only this one, and Firefox must be restarted. Without the X, close the panel with the extension icon or the shortcut.

Tested on Firefox 161 on Linux. The `.bat` was only partly tested under wine, whose `findstr` does not support `/b`, `/v` or `/n`; it still needs checking on Windows (`TODO(owner)`).

### Status

Done: code, Chrome and Firefox manifests, `tsc --noEmit` with no errors and `web-ext lint` with no errors (2 warnings, the same as the other extensions, about `data_collection_permissions` with Firefox 128). Checked without a browser, using dependencies borrowed from another project.

Pending (`TODO(owner)`), in a temporary profile and signed in:

- that claude.ai loads in the panel in Firefox and Chrome, and that the tab session works inside the panel (third-party cookies, Total Cookie Protection in Firefox);
- the Cloudflare security check inside the frame;
- signing in inside the panel (Google sign-in will probably not work in an iframe: the notice leads to a tab);
- `https://claude.ai/new?q=<text>`: that it fills the new chat with the selection;
- whether the CSP needs removing (see above) and whether claude.ai artifacts, served from other domains, show in the panel;
- microphone dictation and copy buttons inside the frame (iframe `allow`);
- final name: the folder name contains the name of an AI tool (`agents.md`, section 8).
