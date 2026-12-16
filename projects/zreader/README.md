# zreader · extensión

Código, compilación y documentación técnica de la extensión. Todas las rutas son relativas a esta carpeta (`extension/`), salvo los scripts, que están en `scripts/` en la raíz del repositorio y se ejecutan desde allí.

## Instalación para desarrollo

Requisitos: Node.js 20 o superior.

| Acción | Linux | Windows |
| --- | --- | --- |
| Instalar dependencias | `scripts/linux/setup.sh` | `scripts\windows\setup.bat` |
| Compilar (ambos navegadores o uno) | `scripts/linux/build.sh [chrome\|firefox]` | `scripts\windows\build.bat [chrome\|firefox]` |
| Compilar al guardar cambios | `scripts/linux/dev.sh [chrome\|firefox]` | `scripts\windows\dev.bat [chrome\|firefox]` |
| Abrir un navegador de pruebas | `scripts/linux/run.sh [firefox\|chrome]` | `scripts\windows\run.bat [firefox\|chrome]` |
| Generar los `.zip` en `releases/` | `scripts/linux/package.sh` | `scripts\windows\package.bat` |
| Firmar para Firefox (no listada) | `scripts/linux/sign-firefox.sh` | `scripts\windows\sign-firefox.bat` |
| Borrar `dist/` y `releases/` | `scripts/linux/clean.sh` | `scripts\windows\clean.bat` |

La compilación deja la extensión sin empaquetar en `dist/chrome` y `dist/firefox`.

### Discos exFAT / FAT32

Estos sistemas de archivos no admiten enlaces simbólicos, y `npm install` falla con `EPERM: symlink` al crear `node_modules/.bin`. Por eso [.npmrc](.npmrc) instala con `bin-links=false` y los scripts de `package.json` y de `scripts/` lanzan `typescript` y `web-ext` con `node tools/bin.mjs <paquete>` en lugar de depender de `.bin`. No hace falta ningún paso extra: `scripts/linux/setup.sh` funciona igual en cualquier disco. Si ejecutas `npm install` a mano, hazlo dentro de `extension/` para que se aplique el `.npmrc`.

### Chrome

1. Abre `chrome://extensions` y activa el modo de desarrollador.
2. Pulsa «Cargar descomprimida» y elige `dist/chrome`.

### Firefox

Firefox de escritorio solo instala de forma permanente extensiones firmadas por Mozilla (salvo Developer Edition y Nightly).

- **Prueba temporal:** `about:debugging#/runtime/this-firefox` → «Cargar complemento temporal» → `dist/firefox/manifest.json`. Se quita al cerrar Firefox.
- **Instalación permanente:** copia `projects/.env.example` como `projects/.env` (compartido por todos los proyectos), rellena las claves de la API de AMO y ejecuta `scripts/linux/sign-firefox.sh`. El `.xpi` firmado queda en `releases/` y se instala arrastrándolo a Firefox.

Firefox para Android: ver [docs/firefox-android.md](docs/firefox-android.md).

## Cómo funciona

```text
src/
├── content/        se inyecta en cada página (sin dependencias)
│   ├── index.ts    arranque, exclusiones y estilo provisional anti destello
│   ├── engine.ts   observa el DOM, las hojas, los estilos en línea y el shadow DOM
│   ├── transform.ts adapta reglas CSS: parser de texto y recorrido del CSSOM
│   ├── theme.ts    paleta y estilos base
│   └── color.ts    lectura y conversión de colores
├── background/     descarga las hojas de otros orígenes (CORS)
├── popup/          interfaz (Preact) con el estilo Enki
├── shared/         modelo de ajustes
├── _locales/       textos en castellano e inglés
└── icons/
```

Por cada hoja de estilo de la página, zreader genera una copia que contiene solo las declaraciones de color y fuente, con los valores adaptados, y la coloca al final del documento en el mismo orden que las originales. Así se respeta la cascada sin tocar las hojas de la web.

- **Variables CSS:** cada `--variable` con color recibe versiones para fondo, texto y borde, y los usos `var(--x)` se redirigen a la versión que corresponde (con la original como respaldo). También cubre los tripletes de Tailwind y shadcn, como `--background: 0 0% 100%` con `hsl(var(--background))`.
- **Velocidad:** las hojas con texto disponible (`<style>` y hojas descargadas) se procesan con un parser propio en JavaScript, mucho más rápido que consultar el CSSOM. El CSSOM solo se usa para hojas modificadas con `insertRule` (CSS-in-JS) y hojas adoptadas.
- **Sin destello blanco:** mientras se descargan hojas externas durante la carga, un estilo provisional fuerza la paleta en toda la página.
- **Legibilidad:** los colores de texto se ajustan hasta un contraste mínimo de 4,5:1 con el fondo.

## Comprobaciones

Desde `extension/`:

```bash
npm run typecheck     # tipos de TypeScript
npm run lint:firefox  # linter oficial de Mozilla sobre dist/firefox
```
