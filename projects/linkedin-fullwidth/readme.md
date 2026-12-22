# linkedin-fullwidth

> **Versión `0.1.0`, sin publicar / unreleased.** Estructura de LinkedIn comprobada el 2026-12-16 (feed y mensajes); el resto de secciones, pendiente: ver [Estado](#estado). / LinkedIn structure checked on 2026-12-16 (feed and messaging); other sections pending: see [Status](#status).

## CASTELLANO

Extensión para Chrome y Firefox que hace que **todo LinkedIn** use el ancho completo de la pantalla: mensajes, inicio, perfiles, Mi red, empleos, búsqueda, notificaciones y páginas de empresa. Sustituye a *Fullwidth messaging for LinkedIn*, que solo ensancha la mensajería.

### Qué mejora respecto a la extensión original

| | Fullwidth messaging for LinkedIn | linkedin-fullwidth |
| --- | --- | --- |
| Alcance | Solo `linkedin.com/messaging/*` | Todo `www.linkedin.com`, con cada sección activable por separado |
| Ancho | Fijo (100 %) | 100 %, 1920, 1600 o 1440 px |
| Ajustes | Ninguno | Popup con interruptor general, secciones, barra superior y ventanas de chat |
| Navegación | Solo la página de mensajes | Sigue los cambios de sección de la web (SPA) sin recargar |
| Estilos | CSS estático | CSS estático; el JavaScript solo localiza y marca los contenedores |

### Cómo funciona

```text
src/
├── content/
│   ├── layout.css  estilos de LinkedIn; los aplica el navegador desde el manifiesto (≈2,5 kB)
│   ├── fit.ts      localiza por geometría los contenedores que limitan el ancho y los marca
│   └── index.ts    escribe data-lfw, data-lfw-page y data-lfw-width en <html> y decide cuándo medir (≈5 kB en total)
├── popup/          interfaz (Preact) con el estilo Enki, igual que zreader
├── shared/         modelo de ajustes y detección de la sección por la ruta
├── _locales/       textos en castellano e inglés
└── icons/
```

- **Sin depender de nombres de clase:** el feed nuevo de LinkedIn usa clases generadas (`cvaki6`…) que cambian con cada despliegue. `fit.ts` busca por geometría el contenedor que limita el ancho (unos 1128 px) y, dentro, la rejilla de columnas fijas (24 × 24 px en el feed, `782px 322px` en mensajes); la barra superior se localiza por su `<header>`. Los marca con `data-lfw-box`, `data-lfw-grid`, `data-lfw-grow` y `data-lfw-nav`, y `layout.css` hace el resto. En la rejilla, las columnas que ocupa la principal pasan a `minmax(0, 1fr)` y las laterales conservan su ancho; la plantilla se guarda en la variable `--lfw-cols` del propio elemento.
- **Páginas clásicas:** mensajes y otras secciones antiguas conservan clases `scaffold-layout*`, que `layout.css` ensancha sin esperar al script. LinkedIn las carga en un iframe `/preload/` del mismo origen, por eso el script se inyecta en todos los marcos de `www.linkedin.com` y toma la sección de la URL del marco superior.
- **Coste acotado:** solo se mide tras una navegación, un cambio de tamaño o un cambio del DOM, como mucho una vez cada 200 ms y con un máximo de 25 intentos por navegación. El `MutationObserver` no recorre los cambios: solo programa la medida. No hay `setInterval`.
- **Todo bajo atributo:** cada regla empieza por `:root[data-lfw~=...]`. Con la extensión apagada o la sección excluida, LinkedIn se ve exactamente igual que sin ella.
- **Rejillas:** las columnas laterales conservan su ancho y la central crece. Por debajo de 1200 px de ventana no se tocan, porque LinkedIn apila las columnas.

### Compatibilidad con zreader

- `layout.css` solo contiene propiedades de maquetación (anchos, rejillas y rellenos): ningún color, fondo, borde ni fuente. El tema oscuro de `zreader` y su fuente se aplican igual con las dos extensiones activas.
- El script no crea `<style>`. Su único estilo en línea es la variable `--lfw-cols` (una plantilla de columnas, sin colores), así que `zreader` no tiene nada que reescribir. Los atributos `data-lfw*` no están entre los que observa.
- El popup usa la misma paleta Better Dark Dev, tipografías, interruptores, selector segmentado y botones que el de `zreader` ([`.docs/tema-diseno-estilo-enki.md`](../../.docs/tema-diseno-estilo-enki.md)).

### Permisos

| Permiso | Motivo |
| --- | --- |
| `storage` | Guardar los ajustes en `chrome.storage.local`. |
| `https://www.linkedin.com/*` | Aplicar `layout.css` y el script en LinkedIn, y que el popup sepa en qué sección está la pestaña activa. Es el único sitio al que accede. |

Sin página de fondo, sin peticiones de red, sin telemetría y sin código remoto. En Firefox, `data_collection_permissions` declara `none`.

### Desarrollo

Requisitos: Node.js 20 o superior. Los scripts están en [`scripts/linkedin-fullwidth/`](../../scripts/linkedin-fullwidth/) y se ejecutan desde la raíz del repositorio.

| Acción | Linux | Windows |
| --- | --- | --- |
| Instalar dependencias | `scripts/linkedin-fullwidth/linux/setup.sh` | `scripts\linkedin-fullwidth\windows\setup.bat` |
| Compilar (ambos navegadores o uno) | `scripts/linkedin-fullwidth/linux/build.sh [chrome\|firefox]` | `scripts\linkedin-fullwidth\windows\build.bat [chrome\|firefox]` |
| Compilar al guardar cambios | `scripts/linkedin-fullwidth/linux/dev.sh [chrome\|firefox]` | `scripts\linkedin-fullwidth\windows\dev.bat [chrome\|firefox]` |
| Abrir un navegador de pruebas en LinkedIn | `scripts/linkedin-fullwidth/linux/run.sh [firefox\|chrome]` | `scripts\linkedin-fullwidth\windows\run.bat [firefox\|chrome]` |
| Generar los `.zip` en `releases/` | `scripts/linkedin-fullwidth/linux/package.sh` | `scripts\linkedin-fullwidth\windows\package.bat` |
| Firmar para Firefox (no listada) | `scripts/linkedin-fullwidth/linux/sign-firefox.sh` | `scripts\linkedin-fullwidth\windows\sign-firefox.bat` |
| Borrar `dist/` y `releases/` | `scripts/linkedin-fullwidth/linux/clean.sh` | `scripts\linkedin-fullwidth\windows\clean.bat` |

Desde esta carpeta también sirven `npm run build`, `npm run dev`, `npm run typecheck`, `npm run lint:firefox`, `npm run start:firefox` y `npm run package`. `run.sh` y `start:firefox` usan un perfil temporal de `web-ext`: hay que iniciar sesión en LinkedIn dentro de él.

- **Discos exFAT / FAT32:** [`.npmrc`](.npmrc) instala con `bin-links=false` y los scripts lanzan `typescript` y `web-ext` con `node tools/bin.mjs`, igual que en `zreader`.
- **Firma:** copia [`projects/.env.example`](../.env.example) como `projects/.env` (ignorado en git, compartido por todos los proyectos) con las claves de la API de AMO.

### Estado

- Estructura comprobada el 2026-12-16 en el feed (clases generadas) y en mensajes (`scaffold-layout` dentro de `/preload/`). `TODO(owner)`: comprobar perfiles, Mi red, empleos, búsqueda, notificaciones, empresas y las ventanas de chat, y anotar la fecha en [`src/content/layout.css`](src/content/layout.css).
- Si una sección no se ensancha, el diagnóstico de la consola usado para el feed y mensajes indica qué contenedor la limita.
- `package-lock.json` se crea con el primer `setup`; las versiones de desarrollo son las mismas que en `zreader`.

---

## ENGLISH

A Chrome and Firefox extension that makes **all of LinkedIn** use the full screen width: messaging, feed, profiles, My Network, jobs, search, notifications and company pages. It replaces *Fullwidth messaging for LinkedIn*, which only widens messaging.

### Improvements over the original extension

| | Fullwidth messaging for LinkedIn | linkedin-fullwidth |
| --- | --- | --- |
| Scope | Only `linkedin.com/messaging/*` | All of `www.linkedin.com`, with each section toggled separately |
| Width | Fixed (100%) | 100%, 1920, 1600 or 1440 px |
| Settings | None | Popup with a main switch, sections, top bar and chat windows |
| Navigation | Messaging page only | Follows the site's section changes (SPA) without reloading |
| Styles | Static CSS | Static CSS; the JavaScript only finds and tags the containers |

### How it works

```text
src/
├── content/
│   ├── layout.css  LinkedIn styles; applied by the browser from the manifest (≈2.5 kB)
│   ├── fit.ts      finds the width-limiting containers by geometry and tags them
│   └── index.ts    writes data-lfw, data-lfw-page and data-lfw-width on <html> and decides when to measure (≈5 kB in total)
├── popup/          UI (Preact) in the Enki style, same as zreader
├── shared/         settings model and section detection from the path
├── _locales/       Spanish and English strings
└── icons/
```

- **No reliance on class names:** LinkedIn's new feed uses generated classes (`cvaki6`…) that change with every deployment. `fit.ts` finds by geometry the container that limits the width (about 1128 px) and, inside it, the grid of fixed columns (24 × 24 px on the feed, `782px 322px` on messaging); the top bar is found through its `<header>`. It tags them with `data-lfw-box`, `data-lfw-grid`, `data-lfw-grow` and `data-lfw-nav`, and `layout.css` does the rest. In the grid, the tracks of the main column become `minmax(0, 1fr)` and the side ones keep their width; the template is stored in the element's own `--lfw-cols` variable.
- **Classic pages:** messaging and other older sections keep `scaffold-layout*` classes, which `layout.css` widens without waiting for the script. LinkedIn loads them in a same-origin `/preload/` iframe, so the script runs in every `www.linkedin.com` frame and takes the section from the top frame's URL.
- **Bounded cost:** measuring only happens after a navigation, a resize or a DOM change, at most once every 200 ms and up to 25 attempts per navigation. The `MutationObserver` does not walk the changes: it only schedules the measurement. There is no `setInterval`.
- **Everything behind an attribute:** every rule starts with `:root[data-lfw~=...]`. With the extension off or the section excluded, LinkedIn looks exactly as it does without it.
- **Grids:** side columns keep their width and the main one grows. Below a 1200 px window they are left alone, because LinkedIn stacks the columns.

### Compatibility with zreader

- `layout.css` only contains layout properties (widths, grids and padding): no color, background, border or font. The `zreader` dark theme and font apply the same with both extensions enabled.
- The script creates no `<style>`. Its only inline style is the `--lfw-cols` variable (a column template, no colors), so `zreader` has nothing to rewrite. The `data-lfw*` attributes are not among the ones it observes.
- The popup uses the same Better Dark Dev palette, typefaces, switches, segmented control and buttons as the `zreader` popup ([`.docs/tema-diseno-estilo-enki.md`](../../.docs/tema-diseno-estilo-enki.md)).

### Permissions

| Permission | Reason |
| --- | --- |
| `storage` | Store the settings in `chrome.storage.local`. |
| `https://www.linkedin.com/*` | Apply `layout.css` and the script on LinkedIn, and let the popup know which section the active tab is on. It is the only site it accesses. |

No background page, no network requests, no telemetry and no remote code. On Firefox, `data_collection_permissions` declares `none`.

### Development

Requirements: Node.js 20 or later. The scripts live in [`scripts/linkedin-fullwidth/`](../../scripts/linkedin-fullwidth/) and run from the repository root; see the table in the Spanish section. From this folder, `npm run build`, `npm run dev`, `npm run typecheck`, `npm run lint:firefox`, `npm run start:firefox` and `npm run package` also work. `run.sh` and `start:firefox` use a temporary `web-ext` profile: sign in to LinkedIn inside it.

### Status

- Structure checked on 2026-12-16 on the feed (generated classes) and messaging (`scaffold-layout` inside `/preload/`). `TODO(owner)`: check profiles, My Network, jobs, search, notifications, companies and the chat windows, and record the date in [`src/content/layout.css`](src/content/layout.css).
- If a section does not widen, the console diagnostic used for the feed and messaging shows which container limits it.
- `package-lock.json` is created by the first `setup`; the development versions are the same as in `zreader`.
