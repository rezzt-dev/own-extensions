# CHANGELOG

## SIN PUBLICAR / UNRELEASED

### CASTELLANO

#### NUEVO
- añadir a `cleaner-twitch` el ajuste «proporciones del canal», activado por defecto: «acerca de» ocupa todo el ancho alineado con el avatar, la etiqueta «en directo» mide lo mismo que el avatar, los botones y contadores comparten borde y, en pantallas anchas, los datos del directo se mantienen en una linea
- añadir a `zreader` perfiles por web: cada dominio puede tener sus propios ajustes de tema (fondo, texto, fuente, contraste, seleccion, barra de desplazamiento y demas), que se crean, editan, eliminan o igualan a los globales desde el popup y se heredan al dominio padre mas especifico; los sitios sin perfil usan la configuracion global
- añadir al popup de `zreader` el selector de ambito (global o este sitio), la lista de perfiles con muestra de color, el aviso de perfil propio activo y la indicacion de cuando se usa el perfil de un dominio padre
- subir la version de `zreader` a `0.2.3` por los perfiles por web y la compatibilidad con marcos superpuestos
- añadir `projects/cleaner-twitch`, la extensión que limpia Twitch para Chrome y Firefox: quita los menús y botones sobrantes de la barra superior, deja en la portada solo la sección de canales en directo recomendados sin título y en tres columnas, quita canales en directo y categorías recomendadas del panel lateral, oculta banners patrocinados, botones de suscripción y bits, metas del streamer y avisos y eventos del chat, separa los mensajes del chat con una línea, redondea los avatares en cuadrado, aplica un tema más oscuro a juego con `zreader` y bloquea telemetría y anuncios con una hoja de reglas estáticas de `declarativeNetRequest`
- añadir a `cleaner-twitch` un popup con el estilo de `zreader` para activar cada limpieza por separado
- añadir `scripts/cleaner-twitch/` con los scripts de Linux y Windows (`setup`, `build`, `dev`, `run`, `package`, `release`, `sign-firefox` y `clean`) apuntando a `projects/cleaner-twitch`
- añadir `scripts/release-all.sh`, que genera la release firmada de todas las extensiones o de las indicadas: sube la version si la actual ya esta publicada, comprueba tipos, pasa `lint:firefox`, empaqueta y firma
- añadir `scripts/package-all.sh` para generar los `.zip` sin firmar de todas las extensiones o de las indicadas en `releases/<nombre>/v-<version>/`, con `--chrome` para generar solo el de Chrome
- añadir `scripts/sign-all.sh` y `scripts/sign-chrome.mjs` para firmar las versiones actuales: Firefox en addons.mozilla.org y Chrome subiendo el `.zip` y publicandolo en Chrome Web Store con la API v2 (OAuth), con `--firefox`, `--chrome` y nombres de extension
- añadir las capturas de referencia de `cleaner-youtube`, `simple-twitter` y `cleaner-twitch` en `.docs/resources/`
- añadir a `cleaner-youtube` el bloqueo de telemetria, anuncios y peticiones de red sobrantes de youtube con una hoja de reglas estaticas de `declarativeNetRequest` y un interruptor en el popup
- añadir a `simple-twitter` un ajuste para ocultar los botones flotantes de la esquina inferior derecha de X (Grok y chat)
- añadir `projects/simple-twitter`, la extensión que limpia X (Twitter) para Chrome y Firefox: oculta los elementos sobrantes de la barra lateral izquierda y el panel derecho, deja solo «Para ti» y «Siguiendo», pone la interfaz a ancho completo y permite mostrar u ocultar la navegación y la cronología por separado, con permisos solo de `storage`, `https://x.com/*` y `https://twitter.com/*`
- añadir `scripts/simple-twitter/` con los scripts de Linux y Windows (`setup`, `build`, `dev`, `run`, `package`, `release`, `sign-firefox` y `clean`) apuntando a `projects/simple-twitter`
- añadir `projects/zreader`, la extension de tema oscuro para chrome y firefox, con sus scripts en `scripts/zreader/`
- añadir `projects/cleaner-youtube`, la extensión que limpia YouTube en inicio y en la página del vídeo (barra lateral, búsqueda por voz, botón Crear, notificaciones, filtros de recomendados, botones junto a like y fondo plano) para Chrome y Firefox, con permisos solo de `storage` y `https://www.youtube.com/*`
- añadir a `cleaner-youtube` un popup con el estilo de `zreader` para activar cada limpieza por separado
- añadir `scripts/cleaner-youtube/` con los scripts de Linux y Windows (`setup`, `build`, `dev`, `run`, `package`, `release`, `sign-firefox` y `clean`) apuntando a `projects/cleaner-youtube`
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

#### CORREGIDO
- corregir en `cleaner-twitch` la portada: ya no se encoge ni se desplaza sola al cargar mas canales, las filas tienen la misma altura, tambien funciona sin sesion iniciada y sus marcas se retiran al navegar a otra pagina
- corregir en `cleaner-twitch` el tema oscuro: textos secundarios legibles, bordes de los campos sin cortes y compatibilidad con el tema claro de twitch
- corregir en `cleaner-twitch` las metas del canal que no se ocultaban, el avatar recortado de los canales desconectados, el hueco del panel lateral vacio, el primer titulo del panel tapado por la flecha de plegar y los directos ocultos por llevar «subs» o «bits» en el titulo
- corregir en `zreader` los iframes superpuestos de extensiones de Twitch (`*.ext-twitch.tv`): no se inyecta el estilo de respaldo ni el tema en marcos transparentes y se fuerza fondo transparente y esquema de color normal en los iframes de superposicion, para no tapar el video con capas negras o grises; en subframes el fallback solo se aplica tras conocer los ajustes
- corregir en `cleaner-twitch` el tema oscuro para que las variables se apliquen tambien en `.tw-root--theme-dark`, rellene el fondo de la barra superior con `--zrbg--color-fill-base` y aplique el fondo al `body` en lugar de a `html`
- corregir el diseño de los niveles intermedios de ancho de `simple-twitter`: la cronología crece de forma proporcional entre los 600 px por defecto y el ancho disponible, el conjunto queda centrado y el panel derecho conserva su anchura a su lado en lugar de estirarse y dejar huecos
- volver a escribir `data-st` en `<html>` en `simple-twitter` si X lo borra al hidratar la página
- corregir en `cleaner-twitch` el avatar de la barra superior: se conserva siempre el control de perfil visible más a la derecha aunque la imagen aún no haya cargado ni tenga clase de avatar
- quitar de `simple-twitter` las reglas de ancho de la `0.1.6` que aplastaban el texto de los posts en la web nueva de X
- pegar la navegación al borde izquierdo y hacer que la cronología de `simple-twitter` ocupe todo el ancho libre en la web nueva de X, aunque la página use un contenedor centrado o una rejilla con columnas
- corregir en `simple-twitter` las marcas que desaparecían al ocultarse: ahora el panel derecho y los botones flotantes se reconocen aunque su tamaño sea 0, y las marcas existentes se conservan en las siguientes pasadas
- reforzar `simple-twitter` en la web nueva de X: detecta las pestañas aunque no haya `role="tablist"`, busca el panel derecho por su buscador o sus títulos y el diagnóstico del popup muestra la versión y el número de elementos marcados
- hacer que `simple-twitter` funcione también en la nueva web de X (sin `data-testid`): `mark.ts` marca la navegación, las pestañas, el panel derecho y los botones flotantes por estructura, enlace, texto y posición, y `twitter.css` aplica las reglas a las dos versiones
- corregir `simple-twitter` para que aplique los cambios: el script de contenido espera a que exista `<html>` en `document_start` antes de escribir `data-st` y refuerza los selectores de la barra lateral, el panel derecho, las pestañas y el ancho completo

#### CAMBIOS
- subir la version de `cleaner-twitch` a `0.1.7` y ocultar tambien la tabla de mayores donantes del chat con el ajuste de suscripcion y bits
- actualizar `readme.md`, `agents.md` y el readme de `cleaner-twitch` con la version `0.1.7`, el ajuste nuevo y el estado de las pruebas
- añadir `scripts/check-env.mjs` para cargar y validar las variables de `projects/.env` sin sobrescribir el entorno ni imprimir valores, y usarlo en `scripts/release.mjs`, `scripts/sign-chrome.mjs`, `scripts/release-all.sh`, `scripts/sign-all.sh` y en los scripts `release` y `sign-firefox` de cada extension
- normalizar los scripts de linux y windows de todas las extensiones: mensajes en castellano con sus tildes, `set -euo pipefail` en bash, `chcp 65001` y saltos de linea CRLF en windows, comprobacion de la version de node y de que `esbuild`, `typescript` y `web-ext` estan instalados, lectura de la version con node y ejecucion de `build` en las release
- corregir la deteccion de ejecucion principal de `scripts/bump-version.mjs` y `scripts/check-env.mjs` para que las rutas de windows no distingan mayusculas
- unificar los iconos de `linkedin-fullwidth`, `simple-twitter`, `github-suite`, `claude-sidebar`, `cleaner-youtube` y `cleaner-twitch` en un mismo estilo minimalista de icono material: fondo oscuro con esquinas redondeadas y el simbolo monocromo de cada plataforma, sin elementos añadidos
- subir la version de `linkedin-fullwidth` y `github-suite` a `0.1.2`, la de `claude-sidebar` a `0.1.3`, la de `cleaner-youtube` y `cleaner-twitch` a `0.1.6` y la de `simple-twitter` a `0.2.3` por el cambio de iconos
- actualizar `readme.md`, `agents.md` y los readmes de `cleaner-youtube` y `simple-twitter` con las versiones nuevas
- cambiar en `simple-twitter` el interruptor unico de la barra lateral por una lista compacta con los trece elementos (inicio, explorar, notificaciones, seguir, chat, llamadas, grok, historia, estudio para crear, articulos, premium, perfil y mas opciones), con visibilidad individual por elemento mediante los tokens `nh-*` y las marcas `data-st-nav-item`, y migrar `hideNavItems` para conservar la visibilidad anterior
- subir la version de `simple-twitter` a `0.2.2` y actualizar `readme.md`, `agents.md` y su readme para documentar la lista compacta de la barra lateral
- sustituir el interruptor de ancho completo de `simple-twitter` por un deslizante de 6 posiciones (de `0` = ancho por defecto de X a `5` = ancho completo, con 4 pasos intermedios que ensanchan la cronología de forma proporcional y centrada, manteniendo el panel derecho a su lado) y migrar el ajuste anterior `fullWidth` a los nuevos niveles
- actualizar `readme.md`, `agents.md` y el readme de `simple-twitter` para documentar el deslizante de ancho, la versión `0.2.1` y la prueba en Chromium
- renovar `readme.md` con una presentacion de las extensiones, la privacidad y la instalacion manual en castellano e ingles, y la informacion tecnica resumida en desplegables, con los scripts `scripts/package-all.sh`, `scripts/sign-all.sh` y `scripts/sign-chrome.mjs`
- renombrar `README.md` a `readme.md` en los siete proyectos y actualizar los enlaces de `readme.md` y `agents.md`
- igualar en `cleaner-twitch` el fondo del panel lateral con el de la zona de directos en el tema oscuro y mantener el fondo de la barra superior
- evitar en `cleaner-twitch` que el auto-clic de «Mostrar más» se repita cuando Twitch reemplaza el botón por otro con la misma etiqueta y limitar los intentos también en el panel lateral
- quitar en `cleaner-twitch` la categoría y las etiquetas de las tarjetas de los directos con un ajuste nuevo
- mostrar en `cleaner-twitch` todos los canales seguidos del panel lateral aunque estén inactivos, cargar más canales recomendados en la portada pulsando automáticamente «Mostrar más» y redondear las esquinas de las miniaturas de los directos con un ajuste nuevo
- rediseñar los iconos de `linkedin-fullwidth`, `simple-twitter`, `github-suite` y `claude-sidebar` para que sean identificativos de cada plataforma y de la función de la extensión
- subir la version de `zreader` a `0.2.2`, la de `linkedin-fullwidth` y `github-suite` a `0.1.1` y la de `claude-sidebar` a `0.1.2` por el rediseño de iconos
- actualizar `readme.md` y `agents.md` para documentar `cleaner-youtube`, `simple-twitter` y `cleaner-twitch`, sus scripts y sus ajustes
- añadir 35 px de margen interior a cada lado de la cronología de `simple-twitter` en la web nueva de X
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
- add the “channel proportions” setting to `cleaner-twitch`, on by default: “about” takes the full width aligned with the avatar, the “live” label is as wide as the avatar, buttons and counters share the same edge and, on wide screens, the stream details stay on one line
- add per-site profiles to `zreader`: each domain can have its own theme settings (background, text, font, contrast, selection, scrollbar and the rest), which can be created, edited, deleted or matched to the global ones from the popup and are inherited by the most specific parent domain; sites without a profile use the global settings
- add to the `zreader` popup a scope selector (global or this site), the profile list with a color swatch, the active custom profile notice and an indication when a parent domain profile is used
- raise the `zreader` version to `0.2.3` for the per-site profiles and the overlay frame compatibility
- add `projects/cleaner-twitch`, the extension that cleans up Twitch for Chrome and Firefox: it removes the extra menus and buttons from the top bar, leaves only the recommended live channels section on the home page without its title and in three columns, removes live channels and recommended categories from the side panel, hides sponsored banners, subscription and Bits buttons, streamer goals and chat notices and events, separates chat messages with a line, squares the avatars with rounded corners, applies a darker theme matching `zreader` and blocks telemetry and ads with a `declarativeNetRequest` static ruleset
- add a `zreader`-style popup to `cleaner-twitch` to toggle each cleanup separately
- add `scripts/cleaner-twitch/` with the Linux and Windows scripts (`setup`, `build`, `dev`, `run`, `package`, `release`, `sign-firefox` and `clean`) pointing to `projects/cleaner-twitch`
- add `scripts/release-all.sh`, which generates the signed release of every extension or of the given ones: it raises the version if the current one is already published, checks types, runs `lint:firefox`, packages and signs
- add `scripts/package-all.sh` to generate the unsigned `.zip` files of every extension or of the given ones in `releases/<name>/v-<version>/`, with `--chrome` to generate only the Chrome one
- add `scripts/sign-all.sh` and `scripts/sign-chrome.mjs` to sign the current versions: Firefox on addons.mozilla.org and Chrome by uploading the `.zip` and publishing it to the Chrome Web Store with the v2 API (OAuth), with `--firefox`, `--chrome` and extension names
- add the reference screenshots of `cleaner-youtube`, `simple-twitter` and `cleaner-twitch` under `.docs/resources/`
- add to `cleaner-youtube` the blocking of YouTube telemetry, ads and unnecessary network requests with a `declarativeNetRequest` static ruleset and a switch in the popup
- add to `simple-twitter` a setting to hide the floating buttons in the bottom-right corner of X (Grok and chat)
- add `projects/simple-twitter`, the extension that cleans up X (Twitter) for Chrome and Firefox: it hides the extra items from the left sidebar and the right panel, leaves only “For you” and “Following”, makes the interface full width and allows showing or hiding the navigation and the timeline separately, with only the `storage`, `https://x.com/*` and `https://twitter.com/*` permissions
- add `scripts/simple-twitter/` with the Linux and Windows scripts (`setup`, `build`, `dev`, `run`, `package`, `release`, `sign-firefox` and `clean`) pointing to `projects/simple-twitter`
- add `projects/zreader`, the dark theme extension for Chrome and Firefox, with its scripts under `scripts/zreader/`
- add `projects/cleaner-youtube`, the extension that cleans up YouTube on the home page and on the video page (sidebar, voice search, Create button, notifications, recommended filters, buttons next to like and flat background) for Chrome and Firefox, with only the `storage` and `https://www.youtube.com/*` permissions
- add a `zreader`-style popup to `cleaner-youtube` to toggle each cleanup separately
- add `scripts/cleaner-youtube/` with the Linux and Windows scripts (`setup`, `build`, `dev`, `run`, `package`, `release`, `sign-firefox` and `clean`) pointing to `projects/cleaner-youtube`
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

#### FIXED
- fix the `cleaner-twitch` home page: it no longer shrinks or scrolls by itself when loading more channels, rows have the same height, it also works signed out and its marks are removed when navigating to another page
- fix the `cleaner-twitch` dark theme: readable secondary text, unbroken input borders and support for twitch's light theme
- fix in `cleaner-twitch` the channel goals that were not hidden, the clipped avatar on offline channels, the gap left by an empty side panel, the first panel heading covered by the collapse arrow, and streams hidden for having “subs” or “bits” in their title
- fix in `zreader` the overlay iframes of Twitch extensions (`*.ext-twitch.tv`): the fallback style and the theme are not injected into transparent frames, and transparent background and normal color scheme are forced on the overlay iframes so they do not cover the video with black or grey layers; in subframes the fallback is only applied once the settings are known
- fix in `cleaner-twitch` the dark theme so the variables also apply to `.tw-root--theme-dark`, fill the top bar background with `--zrbg--color-fill-base` and apply the background to `body` instead of `html`
- fix the intermediate width levels of `simple-twitter`: the timeline grows proportionally between the default 600 px and the available width, the whole layout stays centered and the right panel keeps its width next to it instead of stretching and leaving gaps
- reapply `data-st` on `<html>` in `simple-twitter` when X removes it while hydrating the page
- fix in `cleaner-twitch` the top bar avatar: the rightmost visible profile control is always kept, even before the image has loaded or when it has no avatar class
- remove from `simple-twitter` the `0.1.6` width rules that squashed post text on X's new web app
- pin the navigation to the left edge and make the `simple-twitter` timeline fill all the free width on X's new web app, even when the page uses a centered container or a column grid
- fix in `simple-twitter` the marks that disappeared once hidden: the right panel and floating buttons are now recognized even when their size is 0, and existing marks are kept on later passes
- harden `simple-twitter` on X's new web app: it finds the tabs even without `role="tablist"`, finds the right panel by its search box or headings, and the popup diagnostic shows the version and the number of marked elements
- make `simple-twitter` work on X's new web app (no `data-testid`) too: `mark.ts` marks the navigation, tabs, right panel and floating buttons by structure, link, text and position, and `twitter.css` applies the rules to both versions
- fix `simple-twitter` so the changes apply: the content script waits for `<html>` to exist at `document_start` before writing `data-st`, and the sidebar, right panel, tab and full-width selectors are stronger

#### CHANGED
- raise the version of `cleaner-twitch` to `0.1.7` and also hide the top gifters board in the chat with the subscription and bits setting
- update `readme.md`, `agents.md` and the `cleaner-twitch` readme with version `0.1.7`, the new setting and the testing status
- add `scripts/check-env.mjs` to load and validate the variables from `projects/.env` without overriding the environment or printing values, and use it in `scripts/release.mjs`, `scripts/sign-chrome.mjs`, `scripts/release-all.sh`, `scripts/sign-all.sh` and in the `release` and `sign-firefox` scripts of every extension
- normalize the Linux and Windows scripts of every extension: Spanish messages with their accents, `set -euo pipefail` in bash, `chcp 65001` and CRLF line endings on Windows, checks for the Node version and for `esbuild`, `typescript` and `web-ext` being installed, version reading through Node and running `build` in the releases
- fix the main-script detection in `scripts/bump-version.mjs` and `scripts/check-env.mjs` so Windows paths are matched case-insensitively
- unify the icons of `linkedin-fullwidth`, `simple-twitter`, `github-suite`, `claude-sidebar`, `cleaner-youtube` and `cleaner-twitch` in the same minimalist Material icon style: dark rounded background and the monochrome symbol of each platform, with no added elements
- raise the version of `linkedin-fullwidth` and `github-suite` to `0.1.2`, `claude-sidebar` to `0.1.3`, `cleaner-youtube` and `cleaner-twitch` to `0.1.6` and `simple-twitter` to `0.2.3` for the icon change
- update `readme.md`, `agents.md` and the `cleaner-youtube` and `simple-twitter` readmes with the new versions
- replace the single `simple-twitter` sidebar switch with a compact list of all thirteen items (home, explore, notifications, follow, chat, calls, grok, history, creator studio, articles, premium, profile and more options), with individual visibility per item through the `nh-*` tokens and the `data-st-nav-item` marks, and migrate `hideNavItems` to keep the previous visibility
- raise the version of `simple-twitter` to `0.2.2` and update `readme.md`, `agents.md` and its readme to document the compact sidebar list
- replace the `simple-twitter` full-width switch with a 6-position slider (`0` = X's default width to `5` = full width, with 4 intermediate steps that widen the timeline proportionally and centered, keeping the right panel next to it) and migrate the previous `fullWidth` setting to the new levels
- update `readme.md`, `agents.md` and the `simple-twitter` readme to document the width slider, version `0.2.1` and the Chromium test
- overhaul `readme.md` with a presentation of the extensions, privacy and manual install in Spanish and English, and the summarized technical information in collapsible sections, with the `scripts/package-all.sh`, `scripts/sign-all.sh` and `scripts/sign-chrome.mjs` scripts
- rename `README.md` to `readme.md` in the seven projects and update the links in `readme.md` and `agents.md`
- match the `cleaner-twitch` side panel background to the streams area background in the dark theme and keep the top bar background
- stop the `cleaner-twitch` “Show more” auto-click from repeating when Twitch replaces the button with another one with the same label, and limit the attempts in the side panel too
- remove the category and tags from stream cards in `cleaner-twitch` with a new setting
- show all followed channels in the `cleaner-twitch` side panel even when offline, load more recommended channels on the home page by pressing “Show more” automatically, and round the corners of stream thumbnails with a new setting
- redesign the icons of `linkedin-fullwidth`, `simple-twitter`, `github-suite` and `claude-sidebar` so they identify each platform and the extension function
- raise the version of `zreader` to `0.2.2`, `linkedin-fullwidth` and `github-suite` to `0.1.1` and `claude-sidebar` to `0.1.2` for the icon redesign
- update `readme.md` and `agents.md` to document `cleaner-youtube`, `simple-twitter` and `cleaner-twitch`, their scripts and their settings
- add 35 px of inner padding on each side of the `simple-twitter` timeline on X's new web app
- update `readme.md`, `agents.md`, the tool instructions file and `security.md` to list `linkedin-fullwidth` as implemented
- use `projects/.env` as the single Firefox signing `.env` for all projects: the `sign-firefox` scripts of `zreader` and `linkedin-fullwidth` read the keys from there and `.env.example` moves to `projects/.env.example`
- document the shared `.env` in `agents.md`, in the tool instructions file and in the `zreader` and `linkedin-fullwidth` readmes
- update `readme.md`, `agents.md`, the tool instructions file and `security.md` to list `github-suite` as implemented
- update `readme.md`, `agents.md`, the tool instructions file and `security.md` to list `claude-sidebar` as implemented
- move the `package` and `sign:firefox` output of the three extensions to `releases/<name>/v-<version>/` at the repository root
- stop `clean` (`npm run clean` and the `clean` scripts) from deleting `releases/`, since it holds the signed `.xpi` files that cannot be regenerated
- fix the `scripts/zreader/` scripts so they point to `projects/zreader` instead of the old `extension/` path
- document in `agents.md` and in the tool instructions file the `releases/` structure and the version rule (every change raises `0.0.1`)
