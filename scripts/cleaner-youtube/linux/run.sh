#!/usr/bin/env bash
# abre un navegador de pruebas con la extension cargada (se recarga al recompilar)
# uso: scripts/linux/run.sh [firefox|chrome]
# para chrome puede indicarse el ejecutable con la variable CHROME_PATH
source "$(dirname "$0")/_common.sh"
TARGET="${1:-firefox}"
check_target "$TARGET"
need_deps
[ -f "dist/$TARGET/manifest.json" ] || node tools/build.mjs "$TARGET"
if [ "$TARGET" = "chrome" ]; then
  if [ -n "${CHROME_PATH:-}" ]; then
    node tools/bin.mjs web-ext run -t chromium -s dist/chrome --start-url https://www.youtube.com/ --chromium-binary "$CHROME_PATH"
  else
    node tools/bin.mjs web-ext run -t chromium -s dist/chrome --start-url https://www.youtube.com/
  fi
else
  node tools/bin.mjs web-ext run -s dist/firefox --start-url https://www.youtube.com/
fi
