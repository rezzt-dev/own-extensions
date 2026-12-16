# CHANGELOG

## SIN PUBLICAR / UNRELEASED

### CASTELLANO

#### NUEVO
- añadir `projects/zreader`, la extension de tema oscuro para chrome y firefox, con sus scripts en `scripts/zreader/`
- añadir `projects/linkedin-fullwidth`, la extension que pone todo linkedin a ancho completo (inicio, mensajes, perfiles, empleos, busqueda y mas) para chrome y firefox, con permisos solo de `storage` y `https://www.linkedin.com/*`
- añadir a `linkedin-fullwidth` un popup con el estilo de `zreader` para elegir el ancho maximo, las secciones afectadas, la barra superior y las ventanas de chat
- añadir `scripts/linkedin-fullwidth/` con los scripts de linux y windows (`setup`, `build`, `dev`, `run`, `package`, `sign-firefox` y `clean`) apuntando a `projects/linkedin-fullwidth`
- añadir `.gitignore`, `license.md`, `readme.md` temporal y `security.md`
- añadir `agents.md` y las instrucciones de contexto del proyecto para agentes
- añadir las guias de gestion, el procedimiento de auditoria y la guia de diseño visual en `.docs/`
- añadir los recursos de referencia de `zreader` en `.docs/resources/`

#### CAMBIOS
- actualizar `readme.md`, `agents.md`, el fichero de instrucciones de la herramienta y `security.md` para listar `linkedin-fullwidth` como implementada
- usar `projects/.env` como unico `.env` de firma de firefox para todos los proyectos: los scripts `sign-firefox` de `zreader` y `linkedin-fullwidth` leen ahi las claves y `.env.example` pasa a `projects/.env.example`
- documentar el `.env` compartido en `agents.md`, en el fichero de instrucciones de la herramienta y en los readme de `zreader` y `linkedin-fullwidth`

### ENGLISH

#### ADDED
- add `projects/zreader`, the dark theme extension for Chrome and Firefox, with its scripts under `scripts/zreader/`
- add `projects/linkedin-fullwidth`, the extension that makes all of LinkedIn full width (feed, messaging, profiles, jobs, search and more) for Chrome and Firefox, with only the `storage` and `https://www.linkedin.com/*` permissions
- add a `zreader`-style popup to `linkedin-fullwidth` to choose the maximum width, the affected sections, the top bar and the chat windows
- add `scripts/linkedin-fullwidth/` with the Linux and Windows scripts (`setup`, `build`, `dev`, `run`, `package`, `sign-firefox` and `clean`) pointing to `projects/linkedin-fullwidth`
- add `.gitignore`, `license.md`, a temporary `readme.md` and `security.md`
- add `agents.md` and the project context instructions for agents
- add the management guides, the audit procedure and the visual design guide under `.docs/`
- add the `zreader` reference resources under `.docs/resources/`

#### CHANGED
- update `readme.md`, `agents.md`, the tool instructions file and `security.md` to list `linkedin-fullwidth` as implemented
- use `projects/.env` as the single Firefox signing `.env` for all projects: the `sign-firefox` scripts of `zreader` and `linkedin-fullwidth` read the keys from there and `.env.example` moves to `projects/.env.example`
- document the shared `.env` in `agents.md`, in the tool instructions file and in the `zreader` and `linkedin-fullwidth` readmes
