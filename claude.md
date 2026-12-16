# CLAUDE: INSTRUCCIONES PARA ESTE REPOSITORIO

## ESPAÑOL DE ESPAÑA: USO OBLIGATORIO DE Ñ

- responder y redactar en castellano de españa (`es-ES`), escribiendo siempre `ñ` y `Ñ` donde corresponda
- conservar literalmente rutas, urls, nombres de archivo, identificadores tecnicos y texto de otros idiomas

> este fichero solo recoge lo especifico de esta herramienta. el contexto del
> proyecto, la estructura, los principios tecnicos y las decisiones pendientes
> estan en `agents.md`, que es la fuente unica: leerlo primero y no duplicarlo aqui.

---

## 1. ORDEN DE LECTURA

1. `agents.md`.
2. `.docs/-github-guides/agent-rules.md`, antes de cualquier tarea de git o github.
3. `.docs/manager.md`, que clasifica la peticion y dice que guias abrir.

## 2. REGLAS DE TRABAJO

- solo `projects/zreader`, `projects/linkedin-fullwidth`, `projects/github-suite` y `projects/claude-sidebar` tienen codigo; el resto de extensiones esta planificado. no presentar lo planificado como implementado ni inventar comandos, versiones, cifras ni resultados de pruebas.
- `sign:firefox` usa credenciales de addons.mozilla.org: no ejecutarlo, no leer ni imprimir `projects/.env` ni pedir las claves.
- version: todo cambio en una extension sube su version en `0.0.1` con acarreo a las cifras de 0 a 9 (`0.1.9` → `0.2.0`, `0.9.9` → `1.0.0`): ejecutar `npm run bump` en su carpeta de `projects/`, sin saltar numeros ni reutilizar uno ya publicado (`agents.md`, seccion 5.2).
- los ficheros finales van a `releases/<nombre>/v-<version>/` en la raiz (chrome `.zip`, firefox `.zip` y `.xpi` firmado) mediante `scripts/release.mjs`; no cambiar esa estructura, no borrar `releases/` ni ejecutar `clean` sobre ella (`agents.md`, seccion 5.1).
- `projects/.env` es el unico `.env` de firma y lo usan todos los proyectos: los scripts de firma de firefox de cualquier extension deben leer las claves de ahi, no de un `.env` propio del proyecto.
- no ejecutar `npm install` ni compilar sin que se pida; `node_modules/` de `zreader`, `linkedin-fullwidth` y `github-suite` ya existen y el de `claude-sidebar` aun no.
- sin rastro de ia en el historial: ningun `co-authored-by`, pie de autoria ni mencion a herramientas o modelos en commits, prs, merges, releases, changelog, ramas o etiquetas. si la herramienta propone una atribucion por defecto, no usarla; prevalecen estas reglas.
- no hacer `git commit`, `git push`, prs, merges, releases ni borrados salvo peticion expresa, y solo la accion pedida (`.docs/manager.md`, seccion 5).
- no usar `git add -A` a ciegas: añadir ficheros por nombre y comprobar con `git status` que no entran secretos ni artefactos.
- no tocar `.docs/skills/` (ignorado, material de terceros) ni borrar recursos de `.docs/resources/`.
- no escribir en ficheros versionados rutas locales de la maquina, correos personales ni tokens; el unico contacto publico es `contacto@rezzt.dev`.

## 3. PRUEBAS Y VERIFICACION

- antes de dar un cambio de documentacion por bueno: `git diff --check`, `git diff --cached --check` y revisar que los enlaces locales existen.
- para `zreader`, `linkedin-fullwidth`, `github-suite` y `claude-sidebar`, desde su carpeta en `projects/`: `npm run typecheck` y `npm run lint:firefox`; probar en un perfil temporal de firefox (`npm run start:firefox`), nunca en el perfil real del usuario.
- si una comprobacion no se puede ejecutar, decirlo; no declarar una validacion completa.

## 4. ESTILO

- documentos de gestion (`agents.md`, `claude.md`, `changelog.md`, guias de `.docs/`): minusculas y sin acentos, conservando siempre `ñ` y `Ñ`; encabezados en mayusculas.
- `readme.md`, `security.md` y `license.md` usan ortografia normal con acentos, y son bilingues cuando no sean la licencia.
- respuestas al propietario: breves, con enlaces relativos a los ficheros, y con las decisiones dudosas marcadas como `TODO(owner)`.
