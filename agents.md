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
| estado a 2026-12-16 | tres extensiones con codigo (`zreader`, migrada desde otro repositorio, `linkedin-fullwidth` y `github-suite`); una extension solo planificada |
| navegadores | firefox (128 o superior) como objetivo principal; chrome (120 o superior) en `zreader`, `linkedin-fullwidth` y `github-suite` |
| licencia | mit, ver `license.md` |
| contacto publico | `contacto@rezzt.dev` |

---

## 2. EXTENSIONES

| carpeta | estado | que hace | sustituye a |
| --- | --- | --- | --- |
| `projects/zreader` | implementada, version `0.2.1` en `package.json` y manifiesto | tema oscuro para cualquier web (colores, fuente, contraste) para chrome y firefox | dark reader |
| `projects/github-suite` | implementada, version `0.1.0`, sin probar en el navegador | github a ancho completo, iconos material de ficheros y carpetas, y tamaño, descarga y copia de cada fichero del listado | wide github, material icons for github, github folders, enhanced github |
| `projects/linkedin-fullwidth` | implementada, version `0.1.0`, comprobada en feed y mensajes | todo linkedin a ancho completo (mensajes, inicio, perfiles, empleos...), css estatico con ajustes por seccion | fullwidth messaging for linkedin |
| `projects/claude-sidebar` | planificada, sin codigo | barra lateral con el sitio web del asistente (`sidebar_action`) | claude in sidebar |

las carpetas previstas de las extensiones planificadas ya existen vacias en `scripts/` y en `.docs/resources/<nombre>-src/`; `projects/<nombre>/` se creara con cada una. git no versiona directorios vacios.

fuera de alcance, por decision de viabilidad: adblock plus (sustituir por ublock origin), i still don't care about cookies (usar las listas de avisos de cookies de ublock origin), 7tv, betterttv y plasma integration (necesita el *native host* de kde).

### 2.1. ZREADER (LO VERIFICADO EN EL CODIGO)

- `src/content/` se inyecta en todas las paginas (`<all_urls>`, `document_start`, todos los frames) y reescribe color y fuente de las hojas de estilo con un parser propio y un ajuste de contraste minimo de 4,5:1.
- `src/background/index.ts` descarga hojas de estilo de otros origenes (cors) a peticion del content script; limita tamaño y numero de entradas en cache.
- `src/popup/` es la interfaz (preact) con el estilo descrito en `.docs/tema-diseno-estilo-enki.md`; `src/shared/settings.ts` es el modelo de ajustes; textos en castellano e ingles en `src/_locales/`.
- `tools/build.mjs` (esbuild) genera `dist/chrome` y `dist/firefox`; `releases/` recibe los paquetes. `dist/` y `releases/` no se versionan.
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

---

## 3. ESTRUCTURA

```
projects/<nombre>/            una carpeta por extension, con su propio package.json, src/ y readme
scripts/<nombre>/{linux,windows}/   scripts .sh y .bat de cada extension (build, dev, run, package, sign, clean, setup)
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
- sin dependencias en ejecucion salvo justificacion (hoy: `preact` en los popups de `zreader`, `linkedin-fullwidth` y `github-suite`; los iconos de `material-icon-theme` se generan en compilacion); las de desarrollo se fijan por version mediante `package-lock.json`.
- material de terceros (iconos, fuentes, listas, codigo) solo con licencia compatible y con su aviso. no empaquetar fuentes de pago (gilroy aparece en las capturas de dark reader). comprobar la licencia antes de reutilizar codigo de las extensiones sustituidas.
- los selectores de webs de terceros cambian: aislarlos en un unico modulo por sitio y documentar la fecha de la ultima comprobacion.

pila en uso en `zreader`: typescript, esbuild, preact, `web-ext`, node.js 20 o superior y npm. las extensiones nuevas parten de la misma pila salvo decision contraria (`TODO(owner)`).

---

## 5. COMANDOS

en `projects/zreader/`, `projects/linkedin-fullwidth/` y `projects/github-suite/` (scripts de `package.json`, iguales en las tres):

```bash
npm install --no-audit --no-fund   # dependencias
npm run build                      # dist/chrome y dist/firefox
npm run dev                        # compila al guardar
npm run typecheck                  # tipos
npm run lint:firefox               # web-ext lint sobre dist/firefox
npm run start:firefox              # perfil temporal de pruebas
npm run package                    # .zip en releases/
```

`sign:firefox` firma en addons.mozilla.org y necesita credenciales (`WEB_EXT_API_KEY`, `WEB_EXT_API_SECRET`) en el entorno o en `projects/.env`: no ejecutarlo ni pedir las credenciales sin orden expresa.

`projects/.env` es el unico `.env` de firma y lo comparten todos los proyectos: los scripts de firma de firefox (`sign:firefox` y `scripts/<nombre>/{linux,windows}/sign-firefox`) de cualquier extension deben leer las claves de ahi, no de un `.env` dentro de cada proyecto. esta ignorado por `.gitignore`; nunca se versiona, se lee ni se imprime.

los envoltorios de `scripts/zreader/{linux,windows}/` aun apuntan a la ruta antigua `extension/` (`_common.sh` y `_common.bat`): no funcionan hasta corregirse. mientras tanto, usar `npm run` desde `projects/zreader/`. los de `scripts/linkedin-fullwidth/{linux,windows}/` y `scripts/github-suite/{linux,windows}/` ya apuntan a `projects/linkedin-fullwidth/` y `projects/github-suite/`.

comprobaciones de documentos:

```bash
git status --short
git diff --check
git diff --cached --check
```

no instalar extensiones ni cambiar ajustes del perfil real de firefox para probar; usar un perfil temporal (`web-ext run`).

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
- `projects/zreader/README.md` y `projects/zreader/docs/firefox-android.md` conservan rutas antiguas (`extension/`, `scripts/linux/`) y mencionan `.npmrc` y `.env.example`, que no existen en esa carpeta.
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
