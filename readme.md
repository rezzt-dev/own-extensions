# OWN EXTENSIONS

> **Versión temporal / Temporary version.** Este documento describe el estado y el plan del proyecto; todavía no hay versiones publicadas. / This document describes the project status and plan; no versions have been published yet.

## CASTELLANO

Colección de extensiones propias para navegador (Firefox como objetivo principal), ligeras y con permisos mínimos, que sustituyen a extensiones de terceros más pesadas o con más permisos de los necesarios.

### Estado

Fase inicial. `zreader` (versión `0.2.1`), `linkedin-fullwidth` (versión `0.1.0`, pendiente de comprobar en LinkedIn) `github-suite` y `claude-sidebar` (versión `0.1.0`, pendientes de probar en el navegador) están implementadas para Chrome y Firefox y en desarrollo. No hay versiones publicadas.

### Extensiones

| Carpeta | Estado | Qué hace | Sustituye a |
| --- | --- | --- | --- |
| `projects/zreader` | Implementada | Tema oscuro para cualquier web (colores, fuente, contraste) | Dark Reader |
| `projects/github-suite` | Implementada | GitHub a ancho completo, iconos Material de ficheros y carpetas, y tamaño, descarga y copia de cada fichero | Wide GitHub, Material Icons for GitHub, GitHub Folders, Enhanced GitHub |
| `projects/linkedin-fullwidth` | Implementada | Todo LinkedIn a ancho completo (mensajes, inicio, perfiles, empleos…), CSS estático con ajustes por sección | Fullwidth messaging for LinkedIn |
| `projects/claude-sidebar` | Implementada | claude.ai en la barra lateral, con barra propia, último chat, menú contextual «Preguntar a Claude» y atajo de teclado | Claude in Sidebar |

### Principios

- Permisos mínimos y acotados a los dominios necesarios.
- Sin telemetría, sin código remoto y sin servicios de terceros; solo las peticiones de red que exige la función de cada extensión.
- CSS estático antes que JavaScript; si hace falta JavaScript, con observadores acotados y sin sondeos.
- Código propio, legible y verificado con `web-ext lint` antes de cada versión.

### Documentación

- [`agents.md`](agents.md): contexto técnico y reglas del proyecto.
- [`projects/zreader/README.md`](projects/zreader/README.md): compilación y funcionamiento de `zreader`.
- [`projects/linkedin-fullwidth/README.md`](projects/linkedin-fullwidth/README.md): compilación, permisos y funcionamiento de `linkedin-fullwidth`.
- [`projects/github-suite/README.md`](projects/github-suite/README.md): compilación, permisos, iconos de terceros y funcionamiento de `github-suite`.
- [`projects/claude-sidebar/README.md`](projects/claude-sidebar/README.md): compilación, permisos y funcionamiento de `claude-sidebar`, y cómo evita el bloqueo del iframe.
- [`changelog.md`](changelog.md): historial de cambios.
- [`security.md`](security.md): política de seguridad.
- [`license.md`](license.md): licencia MIT.
- [`.docs/`](.docs/): guías de gestión del repositorio.

### Licencia y terceros

Código bajo licencia MIT (ver [`license.md`](license.md)). Si se incorpora material de terceros (iconos, listas de reglas, código), se indicará su origen y licencia en el aviso correspondiente antes de publicarlo. `github-suite` empaqueta los iconos de [Material Icon Theme](https://github.com/material-extensions/vscode-material-icon-theme) (MIT), con su aviso en el paquete y en [`projects/github-suite/README.md`](projects/github-suite/README.md).

### Contacto

`contacto@rezzt.dev`

---

## ENGLISH

A collection of own browser extensions (Firefox as the main target): lightweight, minimal-permission replacements for heavier third-party extensions or ones that request more access than they need.

### Status

Initial phase. `zreader` (version `0.2.1`), `linkedin-fullwidth` (version `0.1.0`, pending a check on LinkedIn) `github-suite` and `claude-sidebar` (version `0.1.0`, pending a browser test) are implemented for Chrome and Firefox and under development. No versions have been published.

### Extensions

| Folder | Status | What it does | Replaces |
| --- | --- | --- | --- |
| `projects/zreader` | Implemented | Dark theme for any website (colors, font, contrast) | Dark Reader |
| `projects/github-suite` | Implemented | Full-width GitHub, Material icons for files and folders, and size, download and copy for each file | Wide GitHub, Material Icons for GitHub, GitHub Folders, Enhanced GitHub |
| `projects/linkedin-fullwidth` | Implemented | All of LinkedIn at full width (messaging, feed, profiles, jobs…), static CSS with per-section settings | Fullwidth messaging for LinkedIn |
| `projects/claude-sidebar` | Implemented | claude.ai in the sidebar, with its own toolbar, last chat, “Ask Claude” context menu and keyboard shortcut | Claude in Sidebar |

### Principles

- Minimal permissions, limited to the domains that are needed.
- No telemetry, no remote code and no third-party services; only the network requests each extension's function requires.
- Static CSS before JavaScript; when JavaScript is needed, scoped observers and no polling.
- Own, readable code, checked with `web-ext lint` before every release.

### Documentation

- [`agents.md`](agents.md): technical context and project rules.
- [`projects/zreader/README.md`](projects/zreader/README.md): build and internals of `zreader`.
- [`projects/linkedin-fullwidth/README.md`](projects/linkedin-fullwidth/README.md): build, permissions and internals of `linkedin-fullwidth`.
- [`projects/github-suite/README.md`](projects/github-suite/README.md): build, permissions, third-party icons and internals of `github-suite`.
- [`projects/claude-sidebar/README.md`](projects/claude-sidebar/README.md): build, permissions and internals of `claude-sidebar`, and how it gets around the iframe block.
- [`changelog.md`](changelog.md): change history.
- [`security.md`](security.md): security policy.
- [`license.md`](license.md): MIT license.
- [`.docs/`](.docs/): repository management guides.

### License and third parties

Code under the MIT license (see [`license.md`](license.md)). If third-party material (icons, rule lists, code) is incorporated, its origin and license will be stated in the corresponding notice before publishing it. `github-suite` bundles the [Material Icon Theme](https://github.com/material-extensions/vscode-material-icon-theme) icons (MIT), with its notice in the package and in [`projects/github-suite/README.md`](projects/github-suite/README.md).

### Contact

`contacto@rezzt.dev`
