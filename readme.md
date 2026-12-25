<div align="center">

# OWN EXTENSIONS

**Extensiones de navegador propias, ligeras y con permisos mínimos.**<br>
Sustituyen a extensiones de terceros más pesadas o con más permisos de los necesarios.

<p align="center" style="text-align:center">
  <a href="projects/zreader/readme.md"><img style="display:inline-block; margin:0 6px; vertical-align:middle" src="projects/zreader/src/icons/icon-128.png" width="48" alt="zreader" title="zreader"></a>&nbsp;<a href="projects/github-suite/readme.md"><img style="display:inline-block; margin:0 6px; vertical-align:middle" src="projects/github-suite/src/icons/icon-128.png" width="48" alt="github-suite" title="github-suite"></a>&nbsp;<a href="projects/linkedin-fullwidth/readme.md"><img style="display:inline-block; margin:0 6px; vertical-align:middle" src="projects/linkedin-fullwidth/src/icons/icon-128.png" width="48" alt="linkedin-fullwidth" title="linkedin-fullwidth"></a>&nbsp;<a href="projects/claude-sidebar/readme.md"><img style="display:inline-block; margin:0 6px; vertical-align:middle" src="projects/claude-sidebar/src/icons/icon-128.png" width="48" alt="claude-sidebar" title="claude-sidebar"></a>&nbsp;<a href="projects/cleaner-youtube/readme.md"><img style="display:inline-block; margin:0 6px; vertical-align:middle" src="projects/cleaner-youtube/src/icons/icon-128.png" width="48" alt="cleaner-youtube" title="cleaner-youtube"></a>&nbsp;<a href="projects/simple-twitter/readme.md"><img style="display:inline-block; margin:0 6px; vertical-align:middle" src="projects/simple-twitter/src/icons/icon-128.png" width="48" alt="simple-twitter" title="simple-twitter"></a>&nbsp;<a href="projects/cleaner-twitch/readme.md"><img style="display:inline-block; margin:0 6px; vertical-align:middle" src="projects/cleaner-twitch/src/icons/icon-128.png" width="48" alt="cleaner-twitch" title="cleaner-twitch"></a>
</p>

<p align="center" style="text-align:center">
  <img style="display:inline-block; margin:0 6px; vertical-align:middle" src="https://img.shields.io/badge/Firefox-128%2B-FF7139?logo=firefoxbrowser&logoColor=white" alt="Firefox 128+">&nbsp;<img style="display:inline-block; margin:0 6px; vertical-align:middle" src="https://img.shields.io/badge/Chrome-120%2B-4285F4?logo=googlechrome&logoColor=white" alt="Chrome 120+">&nbsp;<img style="display:inline-block; margin:0 6px; vertical-align:middle" src="https://img.shields.io/badge/Manifest-V3-6E40C9" alt="Manifest V3">&nbsp;<a href="license.md"><img style="display:inline-block; margin:0 6px; vertical-align:middle" src="https://img.shields.io/badge/Licencia-MIT-2EA44F" alt="Licencia MIT"></a>&nbsp;<img style="display:inline-block; margin:0 6px; vertical-align:middle" src="https://img.shields.io/badge/Extensiones-7-0A66C2" alt="7 extensiones">
</p>

[Español](#español) · [English](#english) · [Documentación](#documentación)

</div>

---

## Español

**Own Extensions** es una colección de extensiones para Firefox y Chrome que limpian y mejoran webs concretas sin añadir peso ni pedir permisos de más. Cada extensión hace una sola cosa, va por separado y tiene su propio estilo.

> [!NOTE]
> Todavía **no hay versiones publicadas** en las tiendas. Las siete están implementadas y se pueden compilar y cargar manualmente. Algunas están pendientes de una prueba final en el navegador; cada una lo indica en `agents.md` y en su propio `readme`.

### Extensiones

| Extensión | Versión | Qué hace | Sustituye a |
| --- | :---: | --- | --- |
| [**zreader**](projects/zreader/readme.md) | `0.2.2` | Tema oscuro para cualquier web. Ajusta colores, fuente y contraste. | Dark Reader |
| [**github-suite**](projects/github-suite/readme.md) | `0.1.2` | GitHub a ancho completo, iconos de ficheros y carpetas, y tamaño, descarga y copia de cada fichero. | Wide GitHub, Material Icons for GitHub, GitHub Folders, Enhanced GitHub |
| [**linkedin-fullwidth**](projects/linkedin-fullwidth/readme.md) | `0.1.2` | Todo LinkedIn a ancho completo, con ajustes por sección. | Fullwidth messaging for LinkedIn |
| [**claude-sidebar**](projects/claude-sidebar/readme.md) | `0.1.3` | claude.ai en la barra lateral, con barra propia, último chat, menú «Preguntar a Claude» y atajo de teclado. | Claude in Sidebar |
| [**cleaner-youtube**](projects/cleaner-youtube/readme.md) | `0.1.9` | Quita los Shorts, la barra lateral, la búsqueda por voz, Crear, notificaciones, filtros y botones junto a like; fondo plano y bloqueo de telemetría y anuncios. | Extensiones para limpiar YouTube |
| [**simple-twitter**](projects/simple-twitter/readme.md) | `0.2.3` | Elige qué elementos de la barra lateral de X se ven, limpia el panel derecho, deja «Para ti» y «Siguiendo», ajusta el ancho con un deslizante de 6 posiciones y separa navegación y cronología. | Extensiones para limpiar Twitter |
| [**cleaner-twitch**](projects/cleaner-twitch/readme.md) | `0.1.7` | Limpia la barra superior, el panel lateral y el chat; canales recomendados en 3 columnas, avatares redondeados, tema oscuro y bloqueo de telemetría y anuncios. | Extensiones para limpiar Twitch |

### Privacidad y permisos

- **Permisos mínimos.** Cada extensión solo pide acceso a la web para la que sirve. La única excepción es `zreader`, que aplica el tema oscuro a cualquier página.
- **Sin telemetría.** No hay analítica, código remoto ni servicios de terceros.
- **Sin peticiones de más.** Solo las conexiones que exige la función de cada extensión.
- **Ajustes locales.** Tus preferencias se guardan únicamente en el navegador.
- **Sin sondeos.** Los cambios se vigilan con observadores acotados, sin `setInterval`.

### Instalación manual

Necesitas **Node.js 20 o superior** y **npm**. Sustituye `zreader` por la extensión que quieras.

**Firefox**

```bash
cd projects/zreader
npm install
npm run start:firefox   # abre un perfil temporal con la extensión cargada
```

**Chrome**

```bash
cd projects/zreader
npm install
npm run build           # genera dist/chrome y dist/firefox
```

Después abre `chrome://extensions`, activa el **modo de desarrollador**, pulsa **Cargar descomprimida** y elige `projects/<nombre>/dist/chrome`.

Para crear los paquetes `.zip` usa `npm run package`. El resultado queda en `releases/<nombre>/v-<version>/`.

---

## English

**Own Extensions** is a collection of Firefox and Chrome extensions that clean up and improve specific websites without extra weight or unnecessary permissions. Each extension does one thing, stays separate, and has its own style.

> [!NOTE]
> There are **no published versions** yet. All seven are implemented and can be built and loaded manually. Some are still pending a final browser test; each one states this in `agents.md` and in its own `readme`.

### Extensions

| Extension | Version | What it does | Replaces |
| --- | :---: | --- | --- |
| [**zreader**](projects/zreader/readme.md) | `0.2.2` | Dark theme for any website. Adjusts colors, font and contrast. | Dark Reader |
| [**github-suite**](projects/github-suite/readme.md) | `0.1.2` | Full-width GitHub, file and folder icons, and size, download and copy for each file. | Wide GitHub, Material Icons for GitHub, GitHub Folders, Enhanced GitHub |
| [**linkedin-fullwidth**](projects/linkedin-fullwidth/readme.md) | `0.1.2` | All of LinkedIn at full width, with per-section settings. | Fullwidth messaging for LinkedIn |
| [**claude-sidebar**](projects/claude-sidebar/readme.md) | `0.1.3` | claude.ai in the sidebar, with its own toolbar, last chat, “Ask Claude” menu and keyboard shortcut. | Claude in Sidebar |
| [**cleaner-youtube**](projects/cleaner-youtube/readme.md) | `0.1.9` | Hides Shorts, the sidebar, voice search, Create, notifications, filters and buttons next to like; flat background, blocks telemetry and ads. | YouTube cleanup extensions |
| [**simple-twitter**](projects/simple-twitter/readme.md) | `0.2.3` | Lets you choose which X sidebar items are shown, cleans up the right panel, leaves “For you” and “Following”, adjusts the width with a 6-position slider and separates navigation and timeline. | Twitter cleanup extensions |
| [**cleaner-twitch**](projects/cleaner-twitch/readme.md) | `0.1.7` | Cleans up the top bar, side panel and chat; recommended channels in 3 columns, rounded avatars, dark theme, blocks telemetry and ads. | Twitch cleanup extensions |

### Privacy and permissions

- **Minimal permissions.** Each extension asks only for access to the website it serves. The only exception is `zreader`, which applies the dark theme to any page.
- **No telemetry.** No analytics, remote code or third-party services.
- **No extra requests.** Only the connections each extension's function requires.
- **Local settings.** Your preferences are stored only in the browser.
- **No polling.** Changes are watched with scoped observers, without `setInterval`.

### Manual install

You need **Node.js 20 or higher** and **npm**. Replace `zreader` with the extension you want.

**Firefox**

```bash
cd projects/zreader
npm install
npm run start:firefox   # opens a temporary profile with the extension loaded
```

**Chrome**

```bash
cd projects/zreader
npm install
npm run build           # builds dist/chrome and dist/firefox
```

Then open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and choose `projects/<name>/dist/chrome`.

To create the `.zip` packages, run `npm run package`. The output goes to `releases/<name>/v-<version>/`.

---

## Documentación

- [**agents.md**](agents.md): contexto técnico, estado verificado de cada extensión y reglas del proyecto.
- [**changelog.md**](changelog.md): historial de cambios.
- [**security.md**](security.md): cómo informar de una vulnerabilidad.
- [**license.md**](license.md): licencia MIT.
- **`readme.md` de cada extensión:** pulsa su icono o su nombre.

## Información técnica

<details>
<summary><strong>Estructura del repositorio</strong></summary>

```text
projects/<nombre>/                   una extensión independiente (package.json, src/, tools/, readme)
scripts/<nombre>/{linux,windows}/    envoltorios de build, dev, run, package, sign, release y clean
scripts/release.mjs                  empaqueta y firma cualquier extensión hacia releases/
scripts/bump-version.mjs             sube la versión en 0.0.1 con acarreo
scripts/package-all.sh               genera los .zip sin firmar de todas las extensiones
scripts/sign-all.sh                  firma todas las extensiones (Firefox y Chrome)
scripts/sign-chrome.mjs              sube y publica un .zip en Chrome Web Store
releases/<nombre>/v-<version>/       salida final (ignorada en git)
.docs/                               guías de gestión y recursos de referencia
```

Cada extensión es independiente: tiene su propio `package.json` y su propio `package-lock.json`. No hay espacio de trabajo compartido.

</details>

<details>
<summary><strong>Pila y decisiones técnicas</strong></summary>

| Dato | Valor |
| --- | --- |
| Manifiesto | Manifest V3; en Firefox, `background.scripts` no persistente y sin página de fondo permanente |
| Lenguaje | TypeScript + CSS estático |
| Compilación | esbuild |
| Popups | Preact en `zreader`, `linkedin-fullwidth`, `github-suite`, `cleaner-youtube`, `simple-twitter` y `cleaner-twitch` (`claude-sidebar` sin dependencias) |
| Iconos | `material-icon-theme` (MIT), generados en compilación para `github-suite` |
| Verificación | `npm run typecheck`, `npm run lint:firefox` (`web-ext lint`) y `npm run build` |
| Navegadores | Firefox 128+ (objetivo principal) y Chrome 120+ |

- El **CSS estático** del manifiesto se aplica antes que el JavaScript. Cuando hace falta JavaScript, se usan observadores acotados a un contenedor y nunca `setInterval`.
- Los selectores de webs de terceros se aíslan en un módulo por sitio y se documenta la fecha de la última comprobación.
- Las extensiones que aplican colores propios no modifican la maquetación de otras; así `zreader` convive con todas ellas.

</details>

<details>
<summary><strong>Comandos</strong></summary>

Ejecutados desde `projects/<nombre>/`:

| Comando | Qué hace |
| --- | --- |
| `npm install --no-audit --no-fund` | Instala las dependencias |
| `npm run build` | Compila `dist/chrome` y `dist/firefox` |
| `npm run dev` | Compila al guardar |
| `npm run typecheck` | Comprueba los tipos |
| `npm run lint:firefox` | Pasa `web-ext lint` sobre `dist/firefox` |
| `npm run start:firefox` | Abre Firefox con un perfil temporal |
| `npm run package` | Genera los `.zip` en `releases/<nombre>/v-<version>/` |
| `npm run clean` | Borra `dist/` y `web-ext-artifacts/` (nunca `releases/`) |

</details>

<details>
<summary><strong>Versiones y releases</strong></summary>

- Cada cambio entregado sube la versión en `0.0.1` (por ejemplo, `0.1.9` → `0.2.0`). `npm run bump` actualiza `package.json`, el manifiesto y `package-lock.json`.
- La salida final va a `releases/<nombre>/v-<version>/`: `.zip` de Chrome, `.zip` sin firmar de Firefox y `.xpi` firmado por addons.mozilla.org.
- `releases/` no se versiona y `clean` nunca lo borra, porque los `.xpi` firmados no se pueden regenerar para la misma versión.
- La firma de Firefox lee las credenciales de `projects/.env`, que nunca se versiona.

</details>

---

## Licencia y terceros

Código bajo licencia **MIT** (ver [`license.md`](license.md)). El material de terceros conserva su aviso y su licencia; `github-suite` empaqueta los iconos de [Material Icon Theme](https://github.com/material-extensions/vscode-material-icon-theme) (MIT), con su aviso en el paquete y en su `readme.md`.

## Contacto

`contacto@rezzt.dev` · [github.com/rezzt-dev/own-extensions](https://github.com/rezzt-dev/own-extensions)
