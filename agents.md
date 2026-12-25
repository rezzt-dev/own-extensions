# AGENTS: CONTEXTO DEL PROYECTO

## ESPAÑOL DE ESPAÑA: USO OBLIGATORIO DE Ñ

- todo texto en castellano debe usar español de españa (`es-ES`) y su ortografia, tambien en commits, changelog, pull requests, merges y documentacion
- escribir siempre `ñ` en las palabras que la llevan y `Ñ` cuando corresponda la mayuscula; nunca sustituirlas por `n` o `N`
- conservar literalmente rutas, urls, nombres de archivo e identificadores tecnicos
- antes de entregar texto en castellano, revisar que ninguna palabra haya perdido su `ñ`

> punto de entrada para cualquier agente de ia o herramienta automatica. este
> fichero recoge que es el proyecto, en que estado esta y que reglas se aplican.
> las herramientas con fichero propio (`claude.md`) lo leen y añaden solo lo
> especifico. distinguir siempre lo implementado de lo planificado.

---

## 1. PROYECTO

coleccion de extensiones propias para navegador, ligeras y con permisos minimos, que sustituyen a extensiones de terceros mas pesadas o con mas permisos de los necesarios. el objetivo es consumir menos recursos, usar tecnologia actual y dejar extensiones limpias y profesionales.

| dato | valor |
| --- | --- |
| remoto | `origin` → `https://github.com/rezzt-dev/own-extensions` |
| rama por defecto | `main` (aun sin commits) |
| estado a 2026-12-16 | cuatro extensiones con codigo (`zreader`, migrada desde otro repositorio, `linkedin-fullwidth`, `github-suite` y `claude-sidebar`) |
| navegadores | firefox (128 o superior) como objetivo principal; chrome (120 o superior) en `zreader`, `linkedin-fullwidth`, `github-suite` y `claude-sidebar` |
| licencia | mit, ver `license.md` |
| contacto publico | `contacto@rezzt.dev` |

---

## 2. EXTENSIONES

| carpeta | estado | que hace | sustituye a |
| --- | --- | --- | --- |
| `projects/zreader` | implementada, version `0.2.4` en `package.json` y manifiesto | tema oscuro para cualquier web (colores, fuente, contraste) para chrome y firefox | dark reader |
| `projects/github-suite` | implementada, version `0.1.0`, sin probar en el navegador | github a ancho completo, iconos material de ficheros y carpetas, y tamaño, descarga y copia de cada fichero del listado | wide github, material icons for github, github folders, enhanced github |
| `projects/linkedin-fullwidth` | implementada, version `0.1.0`, comprobada en feed y mensajes | todo linkedin a ancho completo (mensajes, inicio, perfiles, empleos...), css estatico con ajustes por seccion | fullwidth messaging for linkedin |
| `projects/claude-sidebar` | implementada, version `0.1.0`, sin probar en el navegador | el sitio web del asistente en la barra lateral (`sidebar_action` en firefox, `side_panel` en chrome), con barra propia, ultimo chat, menu contextual y atajo | claude in sidebar |
| `projects/cleaner-youtube` | implementada, version `0.1.9`, avatares y apertura de canales probados en firefox sin sesion; el resto pendiente | limpia youtube en inicio y en la pagina del video (barra lateral, busqueda por voz, boton crear, notificaciones, filtros de recomendados, botones junto a like y fondo plano), quita los shorts, muestra los avatares cuadrados con las esquinas redondeadas, abre los canales en la pestaña videos, con css estatico, y bloquea telemetria, anuncios y peticiones de red sobrantes con reglas estaticas de `declarativeNetRequest` | extensiones para limpiar youtube |
| `projects/simple-twitter` | implementada, versión `0.2.4`, probada en la web nueva de X | limpia x (twitter): permite elegir qué elementos de la barra lateral se muestran u ocultan, quita el panel derecho, deja solo «para ti» y «siguiendo», ajusta el ancho con un deslizante de 6 posiciones y separa navegación y cronología, con css estático y un adaptador para la web nueva | extensiones para limpiar twitter |
| `projects/cleaner-twitch` | implementada, versión `0.1.7`, probada en chromium sin sesión; pendiente con sesión y en firefox | limpia twitch: quita menús y botones de la barra superior, deja solo los canales recomendados de la portada en 3 columnas, limpia el panel lateral, oculta banners patrocinados, donaciones, metas y eventos del chat, redondea los avatares, aplica un tema oscuro a juego con `zreader` y bloquea telemetría y anuncios | extensiones para limpiar twitch |

las extensiones nuevas que se planifiquen tendran su carpeta en `projects/<nombre>/`, `scripts/<nombre>/` y `.docs/resources/<nombre>-src/`. git no versiona directorios vacios.

fuera de alcance, por decision de viabilidad: adblock plus (sustituir por ublock origin), i still don't care about cookies (usar las listas de avisos de cookies de ublock origin), 7tv, betterttv y plasma integration (necesita el *native host* de kde).

### 2.1. ZREADER (LO VERIFICADO EN EL CODIGO)

- `src/content/` se inyecta en todas las paginas (`<all_urls>`, `document_start`, todos los frames) y reescribe color y fuente de las hojas de estilo con un parser propio y un ajuste de contraste minimo de 4,5:1.
- `src/background/index.ts` descarga hojas de estilo de otros origenes (cors) a peticion del content script; limita tamaño y numero de entradas en cache.
- `src/popup/` es la interfaz (preact) con el estilo descrito en `.docs/tema-diseno-estilo-enki.md`; `src/shared/settings.ts` es el modelo de ajustes; textos en castellano e ingles en `src/_locales/`.
- `tools/build.mjs` (esbuild) genera `dist/chrome` y `dist/firefox`; los paquetes y el `.xpi` firmado van a `releases/zreader/v-<version>/` en la raiz del repositorio (seccion 5.1). `dist/` y `releases/` no se versionan.
- permisos: `storage` y acceso a todos los sitios. `data_collection_permissions` declara `none` para firefox.
- pendiente segun su propia documentacion: firefox para android (`projects/zreader/docs/firefox-android.md`, estado «pendiente»).
- problemas conocidos de referencia: controles mal pintados en x (capturas en `.docs/resources/zreader-src/`, ignoradas en git). la ficha de dark reader en esas capturas es solo comparacion visual.
- alcance de `github-suite` confirmado por el propietario: ancho, iconos de ficheros y de carpetas y las funciones de enhanced github (tamaño, descarga y copia de cada fichero).

### 2.2. LINKEDIN-FULLWIDTH (LO VERIFICADO EN EL CODIGO)

- `src/content/layout.css` lo aplica el navegador desde el manifiesto (`https://www.linkedin.com/*`, `document_start`, todos los marcos: mensajes se carga en un iframe `/preload/`). solo contiene maquetacion (anchos, rejillas, margenes), nunca colores ni fuentes, para convivir con `zreader`.
- el feed nuevo de linkedin usa clases generadas: `src/content/fit.ts` localiza por geometria el contenedor con tope (~1128 px) y sus rejillas de columnas fijas y los marca (`data-lfw-box`, `data-lfw-grid` con la variable `--lfw-cols`, `data-lfw-grow`, `data-lfw-nav`). las paginas clasicas (`scaffold-layout*`) se ensanchan ademas por clase.
- `src/content/index.ts` escribe `data-lfw`, `data-lfw-page` y `data-lfw-width` en `<html>` (seccion tomada del marco superior) y mide tras navegacion, cambio de tamaño o cambio del dom: como mucho cada 200 ms y 25 intentos por navegacion, sin `setInterval`.
- `src/popup/` (preact) reutiliza la paleta y los componentes del popup de `zreader`; `src/shared/settings.ts` es el modelo de ajustes (interruptor general, ancho maximo, nueve secciones, barra superior y ventanas de chat) y la deteccion de seccion por ruta.
- permisos: `storage` y `https://www.linkedin.com/*`. sin pagina de fondo ni peticiones de red. `data_collection_permissions` declara `none` para firefox.
- `tools/build.mjs` genera `dist/chrome` y `dist/firefox`; `tools/bin.mjs` y `tools/clean.mjs` son copia de los de `zreader`.
- pendiente: comprobar perfiles, mi red, empleos, busqueda, notificaciones, empresas y ventanas de chat, y anotar la fecha en `layout.css` (`TODO(owner)`); `package-lock.json` se creara con el primer `setup`.

### 2.3. GITHUB-SUITE (LO VERIFICADO EN EL CODIGO)

- `src/content/github.css` (importa `wide.css`, `icons.css`, `tools.css` y `header.css`, que oculta el menu comercial de la cabecera sin sesion) lo aplica el navegador desde el manifiesto (`https://github.com/*`, `document_start`, solo el marco superior). solo maquetacion y visibilidad de iconos, nunca colores de github, para convivir con `zreader`.
- `src/content/index.ts` escribe `data-ghs` (`wide`, `nomenu`, `files`, `folders`, `sizes`, `tools`) y `data-ghs-width` en `<html>`, y solo en la portada del repositorio, `/tree/` y `/blob/` engancha los iconos. reacciona a `turbo:render`, `turbo:load`, `soft-nav:*`, `popstate` y `pageshow`.
- `src/content/watch.ts`: un unico `MutationObserver` sobre `main#js-repo-pjax-container`, como mucho una pasada por fotograma, sin `setInterval`, que llama a dos pintores: `icons.ts` (oculta el octicon con `data-ghs-hide` y pone delante un `<svg class="ghs-icon">` con `<use>` hacia un sprite hijo de `<html>`) y `files.ts` (tamaño, descarga y copia al final de cada celda de fichero del listado).
- `src/content/github.ts` es el unico modulo con selectores de github; comprobado el 2026-12-16 contra el html y el css servidos, sin navegador.
- `src/background/` (no persistente) resuelve nombre → icono con las reglas de material icon theme y entrega solo los simbolos que faltan, leyendo `material/` del propio paquete (sin `web_accessible_resources`); `sizes.ts` consulta la api de contenidos de github (cors abierto, sin permiso de sitio), con cache de 5 minutos, respeto del limite y token opcional en `storage.local` que solo se envia a `api.github.com`.
- descarga y copia usan `github.com/<owner>/<repo>/raw/...` desde el script de contenido, que redirige a `raw.githubusercontent.com` (cors abierto).
- `tools/icons.mjs` genera en compilacion `material/map.json`, un json por icono y las clases de color (añadidas a `github.css`) desde la dependencia de desarrollo `material-icon-theme` (mit, version fijada); los colores van en clases para que `zreader` no los recoloree.
- `src/popup/` (preact) reutiliza la paleta y los componentes del popup de `zreader`; `src/shared/settings.ts` es el modelo de ajustes (interruptor general, ancho, menu comercial, iconos de ficheros y de carpetas, tamaños, botones; el token va aparte) y la deteccion de paginas.
- permisos: `storage` y `https://github.com/*`. `data_collection_permissions` declara `none` para firefox.
- pendiente: instalar dependencias, compilar, pasar `lint:firefox` y probar en un perfil temporal (arbol lateral, modo claro, con y sin `zreader`, ancho en issues y pull requests, descarga y copia en repositorios publicos y privados) (`TODO(owner)`); `package-lock.json` se creara con el primer `setup`.

### 2.4. CLAUDE-SIDEBAR (LO VERIFICADO EN EL CODIGO)

- el bloqueo del iframe (`x-frame-options: sameorigin` y `content-security-policy`, comprobados el 2026-12-16 sin sesion) se evita con una regla de sesion de `declarativeNetRequest` (`src/shared/frame-rule.ts`) que quita las dos cabeceras solo en `sub_frame` de `claude.ai` con `tabIds: [-1]` (el iframe del panel); las pestañas normales no cambian. la registra el panel antes de cargar el marco.
- se quita la csp entera porque la api no puede editar solo `frame-ancestors`; pendiente comprobar si hace falta (`TODO(owner)`).
- firefox: `sidebar_action` y pagina de evento (`background.scripts`); chrome: `side_panel` y *service worker* con `setPanelBehavior`. el fondo no tiene estado y solo despierta al instalar, al pulsar el boton en firefox y con el menu contextual.
- `src/sidebar/` es el panel en typescript sin dependencias (barra con chat nuevo, recargar, abrir en pestaña y ajustes; avisos de permiso, sesion y bloqueo) con la paleta y los componentes del popup de `zreader`.
- `src/content/frame.ts` se inyecta en `https://claude.ai/*` con `all_frames`, sale si no es el hijo directo del panel y envia la url actual por `postMessage` al origen exacto del panel (api `navigation` u observador de `<head>`).
- `src/shared/claude.ts` es el unico modulo con datos de claude.ai. el menu contextual pasa la seleccion por `storage.session` y carga `https://claude.ai/new?q=` (sin probar).
- permisos: `storage`, `contextMenus`, `declarativeNetRequestWithHostAccess`, `sidePanel` (solo chrome) y `https://claude.ai/*`. `data_collection_permissions` declara `none` para firefox.
- comprobado el 2026-12-16 sin navegador: `tsc --noEmit` y `web-ext lint` (0 errores, 2 avisos de `data_collection_permissions`) con dependencias de otro proyecto. pendiente: instalar dependencias y probar en un perfil temporal (sesion en el marco, cloudflare, `?q=`, csp, artefactos, microfono) (`TODO(owner)`); `package-lock.json` se creara con el primer `setup`.

### 2.5. SIMPLE-TWITTER (LO VERIFICADO EN EL CODIGO)

- `src/content/twitter.css` lo aplica el navegador desde el manifiesto (`https://x.com/*` y `https://twitter.com/*`, `document_start`, solo el marco superior). solo oculta elementos y ajusta la maquetación, sin colores ni fuentes, para convivir con `zreader`.
- `src/content/index.ts` escribe `data-st` en `<html>` con las piezas activas (`wide`, `w1`..`w4`, `navoff`, `feedoff`, `nh-home`..`nh-more`, `rightoff`, `tabs`, `float`) y escucha los cambios de ajustes; sin `setInterval`. vigila solo el atributo `data-st` de `<html>` para volver a escribirlo si X lo borra al hidratar. `wide` sin `w*` es el ancho completo y `w1`..`w4` calculan un marco centrado con la cronología creciendo de forma proporcional entre 600 px y el ancho disponible y el panel derecho a su anchura; sin `wide` (posición 0) no aplica reglas de ancho.
- `src/content/mark.ts` adapta la web nueva de X (sin `data-testid`, con `data-app-version` y marco `data-app-frame`): marca con atributos propios la navegación y cada uno de sus elementos (`data-st-nav-item`), la cronología (`main`), el panel derecho, las pestañas sobrantes y los botones flotantes; un único `MutationObserver` hace como mucho una pasada por fotograma y conserva las marcas aunque el elemento ya esté oculto.
- `src/popup/` (preact) reutiliza la paleta y los componentes del popup de `zreader`; `src/shared/settings.ts` tiene el interruptor general, el deslizante de ancho (0 = ancho por defecto de X, 5 = ancho completo, con 4 pasos intermedios), mostrar navegación y cronología, la visibilidad individual de los trece elementos de la barra lateral (`navItems`), el panel derecho, las pestañas sobrantes y los botones flotantes. El diagnóstico muestra la versión, el tipo de web (`app=new` o `classic`), las marcas y los atributos.
- permisos: `storage`, `https://x.com/*` y `https://twitter.com/*`. sin página de fondo ni peticiones de red. `data_collection_permissions` declara `none` para firefox.
- `tools/build.mjs` genera `dist/chrome` y `dist/firefox`; `tools/bin.mjs` y `tools/clean.mjs` son copia de los de `zreader`.
- comprobado el 2026-12-22: `typecheck`, `build`, `lint:firefox` (0 errores, 3 avisos) y prueba en Chromium con la extensión cargada sobre `https://x.com/X` (sin sesión) en los niveles 0 a 5, con el panel derecho y la navegación visibles y ocultos, y con `data-st` reescrito tras la hidratación; pendiente probar con sesión, con `zreader` y la lista individual de la barra lateral (`TODO(owner)`).

### 2.6. CLEANER-YOUTUBE (LO VERIFICADO EN EL CODIGO)

- `src/content/youtube.css` lo aplica el navegador desde el manifiesto (`https://www.youtube.com/*`, `document_start`, solo el marco superior; en `https://www.youtube.com/live_chat*` tambien dentro de iframes, para el chat de los directos). todo va bajo `:root[data-cy~=...]`; oculta la barra lateral y su boton, la busqueda por voz, el boton de crear, las notificaciones, los filtros de recomendados y los botones a la derecha de like y dislike, y deja el fondo plano de la pagina del video con la variable propia de youtube (`--yt-spec-base-background`). los avatares (reconocidos por `-c-k-c0x` en la url) pasan a cuadrados con radio de 7 px. con `shorts` oculta las secciones enteras de shorts, la pestaña de los canales y las entradas del menu; el reproductor `/shorts/<id>` no se toca. no pinta colores ni fuentes, para convivir con `zreader`.
- `src/content/index.ts` escribe `data-cy` en `<html>` con las piezas activas, escucha los cambios de ajustes y, si la pagina se abre en la portada de un canal, la sustituye por `/videos`; sin observador del dom y sin `setInterval`.
- `src/content/navigate.ts` se ejecuta en el contexto de la pagina (`world: MAIN`) y cambia a `/videos` el destino de los enlaces a canales en el evento `yt-navigate` de youtube; lee el ajuste de `data-cy` (`chvideos`). `src/shared/channel.ts` reconoce las rutas de portada de canal; `/featured` (pestaña inicio) no se toca.
- `src/popup/` (preact) reutiliza la paleta y los componentes del popup de `zreader`; `src/shared/settings.ts` tiene el interruptor general y doce ajustes (columnas, shorts, barra lateral, busqueda por voz, boton crear, notificaciones, filtros de recomendados, avatares cuadrados, canales en videos, botones junto a like, fondo plano y red).
- `src/rules.json` es una hoja de reglas estaticas de `declarativeNetRequest` (activa por defecto, con interruptor en el popup) que bloquea `youtubei/v1/log_event`, las metricas `api/stats` (`qoe`, `atr`, `ads`, `playback`, `delayplay`), `ptracking`, `pagead`, `get_midroll_info`, `csi_204`, `generate_204`, `error_204`, `play.google.com/log` y los dominios de anuncios y analitica (`doubleclick.net`, `googlesyndication.com`, `google-analytics.com`, `googletagmanager.com`); no bloquea `api/stats/watchtime` para no romper el historial ni la reanudacion. el popup la activa o apaga con `updateEnabledRulesets`.
- permisos: `storage`, `declarativeNetRequest`, `https://www.youtube.com/*` y los dominios de anuncios y analitica que bloquea la hoja de reglas. sin pagina de fondo ni peticiones de red propias. `data_collection_permissions` declara `none` para firefox.
- `tools/build.mjs` genera `dist/chrome` y `dist/firefox`; `tools/bin.mjs` y `tools/clean.mjs` son copia de los de `zreader`.
- comprobado el 2026-12-21: `typecheck`, `build` y `lint:firefox` (0 errores, 3 avisos, los mismos que en las demas extensiones). avatares comprobados el 2026-12-25 en firefox sin sesion (video, comentarios, busqueda, canal y chat) y apertura de canales en videos (enlaces, busqueda, url y boton atras). shorts comprobados el mismo dia en firefox sin sesion (portada, canal, busqueda y recomendados). pendiente: probar el resto en un perfil temporal en inicio y en un video, con sesion, en chrome y con y sin `zreader` (`TODO(owner)`).

### 2.7. CLEANER-TWITCH (LO VERIFICADO EN EL CODIGO)

- `src/content/twitch.css` lo aplica el navegador desde el manifiesto (`https://www.twitch.tv/*`, `document_start`, solo el marco superior). todo va bajo `:root[data-ct~=...]`; quita los menús y botones de la barra superior, oculta las secciones de canales en directo y categorías recomendadas del panel lateral, deja en la portada solo la sección de canales recomendados en 3 columnas y sin título, oculta banners patrocinados, botones de suscripción y bits, metas del streamer y avisos y eventos del chat, pone una línea entre mensajes del chat, redondea los avatares en cuadrado y redondea las miniaturas de los directos. el tema oscuro usa la paleta Better Dark Dev de `zreader` y redefine también sus variables `--zrbg--*`, `--zrfg--*` y `--zrbd--*`; no cambia fuentes ni recolorea miniaturas, badges o el reproductor.
- `src/content/index.ts` escribe `data-ct` en `<html>` con las piezas activas (`topbar`, `side`, `cardmeta`, `home`, `promos`, `donations`, `goals`, `chat-lines`, `chat-clean`, `avatar`, `thumbs`, `dark`, `perf`) y arranca o para el marcador según `needsMarks`; sin `setInterval`.
- `src/content/mark.ts` marca con `data-ct-hide`, `data-ct-keep`, `data-ct-title`, `data-ct-grid` y `data-ct-card` lo que depende del texto o de la estructura (portada, panel lateral, tarjetas de directos, barra superior, banners, donaciones y metas), y pulsa «Mostrar más» en «Canales que sigo» (como mucho 2 intentos) y hasta 4 veces en la sección de recomendados de la portada para cargar más miniaturas; no repite si Twitch reemplaza el botón por otro con la misma etiqueta sin que aumente el contenido. un único `MutationObserver` sobre `<html>` hace como mucho una pasada por fotograma, ignora los cambios del chat, del reproductor y de los avisos flotantes, y escucha `popstate` y `visibilitychange`.
- `src/popup/` (preact) reutiliza la paleta y los componentes del popup de `zreader`; `src/shared/settings.ts` tiene el interruptor general y catorce ajustes (barra superior, panel lateral, categoría y etiquetas de las tarjetas, portada, banners, donaciones, metas, separadores del chat, eventos del chat, avatares, miniaturas redondeadas, tema oscuro, rendimiento y red).
- `src/rules.json` es una hoja de reglas estáticas de `declarativeNetRequest` (activa por defecto, con interruptor en el popup) que bloquea la telemetría de Twitch (`spade.twitch.tv`, `countess.twitch.tv`, `client-event-reporter.twitch.tv`) y los dominios de anuncios y analítica (`amazon-adsystem.com`, `doubleclick.net`, `googlesyndication.com`); no bloquea los dominios de vídeo (`*.ttvnw.net`) ni los anuncios insertados dentro del propio vídeo. el popup la activa o apaga con `updateEnabledRulesets`.
- permisos: `storage`, `declarativeNetRequest`, `https://www.twitch.tv/*` y los dominios de telemetría, anuncios y analítica que bloquea la hoja de reglas. sin página de fondo ni peticiones de red propias. `data_collection_permissions` declara `none` para firefox.
- `tools/build.mjs` genera `dist/chrome` y `dist/firefox`; `tools/bin.mjs`, `tools/clean.mjs` y `scripts/cleaner-twitch/` son copia de los de `zreader`; `scripts/cleaner-twitch/{linux,windows}/` apunta a `projects/cleaner-twitch`.
- selectores revisados el 2026-12-22 contra el css servido por Twitch, sin navegador; pendiente de probar en un perfil temporal en inicio, canal y chat, con y sin `zreader` (`TODO(owner)`).

---

## 3. ESTRUCTURA

```
projects/<nombre>/            una carpeta por extension, con su propio package.json, src/ y readme
scripts/<nombre>/{linux,windows}/   scripts .sh y .bat de cada extension (build, dev, run, package, sign, clean, setup; claude-sidebar ademas firefox-hide-header)
scripts/release.mjs           empaqueta y firma cualquier extension hacia releases/ (compartido)
releases/<nombre>/v-<version>/   salida final por proyecto y version (ignorada en git)
.docs/                        guias de gestion y recursos de referencia (.docs/resources/<nombre>-src/)
.github/                      plantillas y flujos de trabajo (aun inexistente)
```

- la raiz contiene `readme.md`, `changelog.md`, `agents.md`, `claude.md`, `license.md`, `security.md` y `.gitignore`.
- cada extension es independiente (su propio `package.json` y `package-lock.json`); no hay espacios de trabajo. el codigo compartido solo se extrae si hay duplicacion real (`TODO(owner)`).
- `.docs/skills/` esta ignorado en git: es material de terceros de mas de 100 mb. no editarlo ni copiarlo al proyecto.
- los nombres de directorio de extensiones van en minusculas con guiones.

---

## 4. PRINCIPIOS TECNICOS

- manifest v3; en firefox, `background.scripts` no persistente; sin pagina de fondo permanente.
- permisos minimos: `host_permissions` acotados al dominio exacto, `optional_host_permissions` cuando el modulo sea opcional, y cada permiso justificado en el readme de la extension. excepcion razonada: `zreader` necesita todos los sitios por su funcion.
- css estatico declarado en el manifiesto antes que javascript; cuando haga falta javascript, `run_at` adecuado, observadores acotados al contenedor y sin `setInterval` para detectar cambios.
- sin telemetria, sin codigo remoto, sin `eval` y sin servicios de terceros. las unicas peticiones de red son las que la funcion exige (por ejemplo, `zreader` descarga las hojas de estilo que la pagina ya carga).
- ajustes del usuario solo en `browser.storage.local` o `browser.storage.sync`.
- sin dependencias en ejecucion salvo justificacion (hoy: `preact` en los popups de `zreader`, `linkedin-fullwidth` y `github-suite`; `claude-sidebar` no tiene ninguna; los iconos de `material-icon-theme` se generan en compilacion); las de desarrollo se fijan por version mediante `package-lock.json`.
- material de terceros (iconos, fuentes, listas, codigo) solo con licencia compatible y con su aviso. no empaquetar fuentes de pago (gilroy aparece en las capturas de dark reader). comprobar la licencia antes de reutilizar codigo de las extensiones sustituidas.
- los selectores de webs de terceros cambian: aislarlos en un unico modulo por sitio y documentar la fecha de la ultima comprobacion.

pila en uso en `zreader`: typescript, esbuild, preact, `web-ext`, node.js 20 o superior y npm. las extensiones nuevas parten de la misma pila salvo decision contraria (`TODO(owner)`).

---

## 5. COMANDOS

en `projects/zreader/`, `projects/linkedin-fullwidth/`, `projects/github-suite/`, `projects/claude-sidebar/`, `projects/cleaner-youtube/`, `projects/simple-twitter/` y `projects/cleaner-twitch/` (scripts de `package.json`, iguales en las siete):

```bash
npm install --no-audit --no-fund   # dependencias
npm run build                      # dist/chrome y dist/firefox
npm run dev                        # compila al guardar
npm run typecheck                  # tipos
npm run lint:firefox               # web-ext lint sobre dist/firefox
npm run start:firefox              # perfil temporal de pruebas
npm run package                    # .zip de chrome y firefox en releases/<nombre>/v-<version>/
```

`sign:firefox` firma en addons.mozilla.org (canal no listado) y necesita credenciales (`WEB_EXT_API_KEY`, `WEB_EXT_API_SECRET`) en el entorno o en `projects/.env`: no ejecutarlo ni pedir las credenciales sin orden expresa.

`projects/.env` es el unico `.env` de firma y lo comparten todos los proyectos: los scripts de firma de firefox (`sign:firefox` y `scripts/<nombre>/{linux,windows}/sign-firefox`) de cualquier extension deben leer las claves de ahi, no de un `.env` dentro de cada proyecto. esta ignorado por `.gitignore`; nunca se versiona, se lee ni se imprime.

los envoltorios de `scripts/<nombre>/{linux,windows}/` apuntan a `projects/<nombre>/` (los de `zreader` se corrigieron: antes usaban la ruta antigua `extension/`; sin probar tras el cambio).

### 5.1. RELEASES (SALIDA FINAL)

```
releases/<nombre>/v-<version>/
  <nombre>-chrome-<version>.zip     paquete de chrome (npm run package)
  <nombre>-firefox-<version>.zip    paquete de firefox sin firmar (npm run package)
  <nombre>-firefox-<version>.xpi    firmado por addons.mozilla.org, no listado (npm run sign:firefox)
```

ejemplo: `releases/zreader/v-0.2.1/zreader-firefox-0.2.1.xpi`.

- `<version>` sale de `package.json` del proyecto (la misma que el manifiesto). cada version nueva crea su carpeta `v-<version>/` y no toca las anteriores; subir la version antes de firmar, porque addons.mozilla.org rechaza una version ya firmada.
- lo hace `scripts/release.mjs`, compartido por los tres proyectos y llamado desde sus `package` y `sign:firefox`; lee `projects/.env` por si mismo sin imprimirlo.
- `npm run clean` y los scripts `clean` borran `dist/` y `web-ext-artifacts/` de cada proyecto, nunca `releases/`: contiene los `.xpi` firmados, que no se pueden volver a generar para la misma version.
- `releases/` esta en `.gitignore`: no se versiona; las builds publicas se suben como assets de una release de github solo si se pide (`.docs/-github-guides/release-guide.md`).
- `scripts/<nombre>/{linux,windows}/release.{sh,bat}` (de `github-suite` y `linkedin-fullwidth`) encadenan `typecheck`, `lint:firefox`, `package` y `sign:firefox`: es la release completa de una extension y necesita las credenciales.
- la release de `zreader` 0.2.1 ya generada se movio a `releases/zreader/v-0.2.1/` (el `.xpi` firmado se renombro a `zreader-firefox-0.2.1.xpi`).
- `scripts/zreader/{linux,windows}/release.{sh,bat}` y `scripts/claude-sidebar/{linux,windows}/release.{sh,bat}` (copia de los de `zreader`) hacen lo mismo y antes suben la version si la actual ya esta publicada (ver 5.2).
- chrome: solo se genera el `.zip` (para chrome web store o carga manual); no hay firma propia ni `.crx`.
- sin probar aun: `package` y `sign` con el nuevo destino no se han ejecutado (`TODO(owner)`).

comprobaciones de documentos:

```bash
git status --short
git diff --check
git diff --cached --check
```

no instalar extensiones ni cambiar ajustes del perfil real de firefox para probar; usar un perfil temporal (`web-ext run`).

### 5.2. REGLA DE VERSIONES (OBLIGATORIA)

- **todo cambio** en una extension (codigo, estilos, manifiesto, textos, iconos) sube su version en `0.0.1` en `package.json`; el manifiesto y `package-lock.json` la siguen (`npm run bump` desde el proyecto lo hace todo).
- cada cifra va de 0 a 9 y al pasar de 9 acarrea a la anterior: `0.1.9` → `0.2.0`, `0.9.9` → `1.0.0`.
- se sube una vez por cambio entregado, no una por fichero tocado, y nunca se reutiliza ni se baja una version ya publicada (la `0.2.1` de `zreader` ya esta en `releases/zreader/v-0.2.1/`).
- un cambio solo de documentacion del repositorio no sube versiones.
- `scripts/bump-version.mjs --if-released` (lo usan los `release` de `zreader` y `claude-sidebar`) sube solo si `releases/<nombre>/v-<version>/` ya existe con ficheros, para no saltar dos numeros por un mismo cambio.
- sin probar: `npm run bump` y `--if-released` se probaron en una copia temporal; los `release.sh` / `release.bat` no se han ejecutado.
- `TODO(owner)`: la regla se aplica a las cuatro extensiones (`zreader`, `linkedin-fullwidth`, `github-suite`, `claude-sidebar`); confirmar que no era solo para `zreader`. `github-suite` y `linkedin-fullwidth` siguen en `0.1.0` sin publicar: el primer cambio las pasaria a `0.1.1`.

---

## 6. GESTION DE GIT

orden de lectura obligatorio ante cualquier peticion de git o github:

1. `.docs/-github-guides/agent-rules.md` (manda sobre todo lo demas).
2. `.docs/manager.md` (clasifica la peticion y elige guias).
3. solo las guias que indique la tabla de `manager.md`.

resumen operativo, sin sustituir a las guias:

- commits: `<prefijo> | <resumen>` con prefijos `update`, `fix`, `hotfix`, `changes` y `changelog`; descripcion de 2 a 6 items.
- cada cambio visible actualiza `## SIN PUBLICAR / UNRELEASED` de `changelog.md` en castellano e ingles, con paridad exacta.
- sin rastro de ia: ningun `co-authored-by`, pie de autoria ni mencion a herramientas o modelos en commits, prs, merges, releases, changelog, ramas o etiquetas. si la herramienta añade atribucion por defecto, desactivarla.
- `git push`, prs, merges, releases, tags y borrado de ramas solo cuando se pidan de forma expresa.
- se añaden los ficheros por nombre, nunca `git add -A` a ciegas; comprobar que no entran `node_modules/`, `dist/`, `releases/`, `.env` ni paquetes firmados.
- nunca escribir en textos de git rutas locales, correos personales, tokens ni claves.

---

## 7. LIMITES DE LA DOCUMENTACION ACTUAL

las guias de `.docs/` proceden de otro proyecto (una aplicacion android) y aun no estan adaptadas. hasta corregirlas, tratar como no aplicables:

- `android-app/`, `build.gradle.kts`, los marcadores `[online]` / `[offline]` y las referencias a `ourmeal-app`.
- `.docs/guidelines/markdown-guidelines.md`: se cita en las guias pero no existe.
- la organizacion de la raiz con una unica carpeta `extension/` y `.docs/github-docs/`: este repositorio usa `projects/` y `scripts/<nombre>/`.
- los ficheros comunitarios en `.github/`: aqui `security.md` y `license.md` estan en la raiz por decision del propietario.
- el nombre de rama `changes/repo-management-complete` y la rama base de `branching-guide.md`: verificar con `git branch -a` antes de usarlos.
- `projects/zreader/readme.md` y `projects/zreader/docs/firefox-android.md` conservan rutas antiguas (`extension/`, `scripts/linux/`) y mencionan `.npmrc` y `.env.example`, que no existen en esa carpeta.
- `.docs/tema-diseno-estilo-enki.md` enlaza `../resources/better-dark-dev.css`, que no existe.

el procedimiento de `.docs/repo-audit-and-fix.md` corrige estos puntos; no ejecutarlo sin peticion expresa.

---

## 8. DECISIONES PENDIENTES (`TODO(owner)`)

- confirmar la licencia mit y el titular del copyright (`rezzt-dev` en `license.md`); `zreader` no declara licencia en su `package.json` (`private: true`).
- decidir si se versiona `zreader` en `0.2.1` tal cual llega o se reinicia su numeracion; no hay releases publicadas verificadas en este repositorio.
- nombre definitivo de `claude-sidebar`: las reglas de `agent-rules.md` prohiben nombres de herramientas de ia en ramas y etiquetas, y este nombre las contiene.
- si se extrae codigo compartido (el popup y `tools/bin.mjs`, `tools/clean.mjs` ya se repiten en tres proyectos).
- adaptar `.docs/` y los scripts de `scripts/zreader/` a la estructura actual, y decidir si `claude.md` y `agents.md` pasan a `CLAUDE.md` y `AGENTS.md`, que son los nombres que buscan las herramientas en linux.
- revisar el `fetch` del background de `zreader`: solo exige `http:` o `https:`, por lo que alcanza tambien direcciones locales o de red privada.
- activar los avisos privados de vulnerabilidades de github y enlazarlos en `security.md`.
