# CHANGELOG

## SIN PUBLICAR / UNRELEASED

### CASTELLANO

#### NUEVO
- añadir `projects/zreader`, la extension de tema oscuro para chrome y firefox, con sus scripts en `scripts/zreader/`
- añadir `projects/linkedin-fullwidth`, la extension que pone todo linkedin a ancho completo (inicio, mensajes, perfiles, empleos, busqueda y mas) para chrome y firefox, con permisos solo de `storage` y `https://www.linkedin.com/*`
- añadir a `linkedin-fullwidth` un popup con el estilo de `zreader` para elegir el ancho maximo, las secciones afectadas, la barra superior y las ventanas de chat
- añadir `scripts/linkedin-fullwidth/` con los scripts de linux y windows (`setup`, `build`, `dev`, `run`, `package`, `sign-firefox` y `clean`) apuntando a `projects/linkedin-fullwidth`
- añadir `projects/github-suite`, la extension que pone github a ancho completo y muestra iconos material de ficheros y carpetas en la portada del repositorio, `/tree/` y `/blob/`, para chrome y firefox, con permisos solo de `storage` y `https://github.com/*`
- añadir a `github-suite` un popup con el estilo de `zreader` para elegir el ancho maximo y activar el ancho completo, los iconos de ficheros y los de carpetas
- añadir a `github-suite` la generacion en compilacion del mapa y los simbolos de `material-icon-theme` (mit), con los colores en clases para que `zreader` no los recoloree
- añadir a `github-suite` las funciones de enhanced github en el listado: tamaño de cada fichero (api de contenidos de github, con token opcional desde el popup), descarga y copia del contenido al portapapeles
- añadir a `github-suite` un ajuste, activado por defecto, que oculta el menu comercial de la cabecera de github sin sesion (`products`, `developers`, `businesses`, `resources` y `pricing`)
- añadir `scripts/github-suite/` con los scripts de linux y windows (`setup`, `build`, `dev`, `run`, `package`, `sign-firefox` y `clean`) apuntando a `projects/github-suite`
- añadir `projects/claude-sidebar`, la extension que muestra claude.ai en la barra lateral de firefox (`sidebar_action`) y chrome (`side_panel`), sin script de fondo permanente y con acceso solo a `https://claude.ai/*`
- añadir a `claude-sidebar` una regla de sesion de `declarativeNetRequest` que quita `x-frame-options` y la csp solo en el iframe del panel, para que claude.ai se pueda mostrar dentro
- añadir a `claude-sidebar` una barra con el estilo de `zreader` (chat nuevo, recargar, abrir en pestaña y ajustes), volver al ultimo chat, menu contextual «preguntar a claude» sobre la seleccion y el atajo `alt+shift+c`
- añadir `scripts/claude-sidebar/` con los mismos scripts de linux y windows que `zreader` (`setup`, `build`, `dev`, `run`, `package`, `release`, `sign-firefox` y `clean`) apuntando a `projects/claude-sidebar`
- añadir `scripts/claude-sidebar/{linux,windows}/firefox-hide-header.{sh,bat}`, opcional, que oculta la cabecera nativa de la barra lateral de firefox con `userChrome.css` en el perfil del usuario y se deshace con `--remove`
- añadir `.gitignore`, `license.md`, `readme.md` temporal y `security.md`
- añadir `agents.md` y las instrucciones de contexto del proyecto para agentes
- añadir las guias de gestion, el procedimiento de auditoria y la guia de diseño visual en `.docs/`
- añadir los recursos de referencia de `zreader` en `.docs/resources/`
- añadir `scripts/release.mjs`, compartido por las tres extensiones, que empaqueta y firma hacia `releases/<nombre>/v-<version>/` (chrome `.zip`, firefox `.zip` y `.xpi` firmado)
- añadir `scripts/bump-version.mjs` y el script `npm run bump` en cada extension para subir la version en `0.0.1` con acarreo a las cifras de 0 a 9
- añadir `release.sh` y `release.bat` en `scripts/<nombre>/{linux,windows}/` que encadenan `typecheck`, `lint:firefox`, `package` y `sign:firefox`; el de `zreader` sube antes la version si la actual ya esta publicada

#### CAMBIOS
- actualizar `readme.md`, `agents.md`, el fichero de instrucciones de la herramienta y `security.md` para listar `linkedin-fullwidth` como implementada
- usar `projects/.env` como unico `.env` de firma de firefox para todos los proyectos: los scripts `sign-firefox` de `zreader` y `linkedin-fullwidth` leen ahi las claves y `.env.example` pasa a `projects/.env.example`
- documentar el `.env` compartido en `agents.md`, en el fichero de instrucciones de la herramienta y en los readme de `zreader` y `linkedin-fullwidth`
- actualizar `readme.md`, `agents.md`, el fichero de instrucciones de la herramienta y `security.md` para listar `github-suite` como implementada
- actualizar `readme.md`, `agents.md`, el fichero de instrucciones de la herramienta y `security.md` para listar `claude-sidebar` como implementada
- mover la salida de `package` y `sign:firefox` de las tres extensiones a `releases/<nombre>/v-<version>/` en la raiz del repositorio
- dejar de borrar `releases/` en `clean` (`npm run clean` y los scripts `clean`), porque guarda los `.xpi` firmados que no se pueden regenerar
- corregir los scripts de `scripts/zreader/` para que apunten a `projects/zreader` en lugar de la ruta antigua `extension/`
- documentar en `agents.md` y en el fichero de instrucciones de la herramienta la estructura de `releases/` y la regla de versiones (cada cambio sube `0.0.1`)

### ENGLISH

#### ADDED
- add `projects/zreader`, the dark theme extension for Chrome and Firefox, with its scripts under `scripts/zreader/`
- add `projects/linkedin-fullwidth`, the extension that makes all of LinkedIn full width (feed, messaging, profiles, jobs, search and more) for Chrome and Firefox, with only the `storage` and `https://www.linkedin.com/*` permissions
- add a `zreader`-style popup to `linkedin-fullwidth` to choose the maximum width, the affected sections, the top bar and the chat windows
- add `scripts/linkedin-fullwidth/` with the Linux and Windows scripts (`setup`, `build`, `dev`, `run`, `package`, `sign-firefox` and `clean`) pointing to `projects/linkedin-fullwidth`
- add `projects/github-suite`, the extension that makes GitHub full width and shows Material icons for files and folders on the repository home, `/tree/` and `/blob/`, for Chrome and Firefox, with only the `storage` and `https://github.com/*` permissions
- add a `zreader`-style popup to `github-suite` to choose the maximum width and toggle full width, file icons and folder icons
- add to `github-suite` the build-time generation of the `material-icon-theme` (MIT) map and symbols, with colors as classes so `zreader` does not recolor them
- add the Enhanced GitHub features to the `github-suite` listing: size of each file (GitHub contents API, with an optional token from the popup), download and copy of the contents to the clipboard
- add a `github-suite` setting, on by default, that hides the GitHub signed-out header marketing menu (`products`, `developers`, `businesses`, `resources` and `pricing`)
- add `scripts/github-suite/` with the Linux and Windows scripts (`setup`, `build`, `dev`, `run`, `package`, `sign-firefox` and `clean`) pointing to `projects/github-suite`
- add `projects/claude-sidebar`, the extension that shows claude.ai in the Firefox (`sidebar_action`) and Chrome (`side_panel`) sidebar, with no persistent background script and access only to `https://claude.ai/*`
- add to `claude-sidebar` a `declarativeNetRequest` session rule that removes `x-frame-options` and the CSP only in the panel iframe, so claude.ai can be shown inside it
- add to `claude-sidebar` a `zreader`-style toolbar (new chat, reload, open in tab and settings), return to the last chat, an “ask Claude” context menu on the selection and the `alt+shift+c` shortcut
- add `scripts/claude-sidebar/` with the same Linux and Windows scripts as `zreader` (`setup`, `build`, `dev`, `run`, `package`, `release`, `sign-firefox` and `clean`) pointing to `projects/claude-sidebar`
- add `scripts/claude-sidebar/{linux,windows}/firefox-hide-header.{sh,bat}`, optional, which hides the native Firefox sidebar header through `userChrome.css` in the user profile and is undone with `--remove`
- add `.gitignore`, `license.md`, a temporary `readme.md` and `security.md`
- add `agents.md` and the project context instructions for agents
- add the management guides, the audit procedure and the visual design guide under `.docs/`
- add the `zreader` reference resources under `.docs/resources/`
- add `scripts/release.mjs`, shared by the three extensions, which packages and signs into `releases/<name>/v-<version>/` (Chrome `.zip`, Firefox `.zip` and signed `.xpi`)
- add `scripts/bump-version.mjs` and the `npm run bump` script in each extension to raise the version by `0.0.1`, carrying over digits from 0 to 9
- add `release.sh` and `release.bat` under `scripts/<name>/{linux,windows}/` chaining `typecheck`, `lint:firefox`, `package` and `sign:firefox`; the `zreader` one first raises the version if the current one is already published

#### CHANGED
- update `readme.md`, `agents.md`, the tool instructions file and `security.md` to list `linkedin-fullwidth` as implemented
- use `projects/.env` as the single Firefox signing `.env` for all projects: the `sign-firefox` scripts of `zreader` and `linkedin-fullwidth` read the keys from there and `.env.example` moves to `projects/.env.example`
- document the shared `.env` in `agents.md`, in the tool instructions file and in the `zreader` and `linkedin-fullwidth` readmes
- update `readme.md`, `agents.md`, the tool instructions file and `security.md` to list `github-suite` as implemented
- update `readme.md`, `agents.md`, the tool instructions file and `security.md` to list `claude-sidebar` as implemented
- move the `package` and `sign:firefox` output of the three extensions to `releases/<name>/v-<version>/` at the repository root
- stop `clean` (`npm run clean` and the `clean` scripts) from deleting `releases/`, since it holds the signed `.xpi` files that cannot be regenerated
- fix the `scripts/zreader/` scripts so they point to `projects/zreader` instead of the old `extension/` path
- document in `agents.md` and in the tool instructions file the `releases/` structure and the version rule (every change raises `0.0.1`)
