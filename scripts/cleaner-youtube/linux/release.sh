#!/usr/bin/env bash
# release completa: sube la version si la actual ya esta publicada, comprueba tipos, genera los .zip de chrome y firefox y firma el .xpi
# resultado en releases/cleaner-youtube/v-<version>/ (la version sale de package.json; regla de versiones en agents.md, seccion 5.2)
# necesita WEB_EXT_API_KEY y WEB_EXT_API_SECRET en el entorno o en projects/.env
source "$(dirname "$0")/_common.sh"
need_deps
if [ -f ../.env ]; then
  set -a
  # shellcheck disable=SC1091
  source ../.env
  set +a
fi
if [ -z "${WEB_EXT_API_KEY:-}" ] || [ -z "${WEB_EXT_API_SECRET:-}" ]; then
  echo "error: faltan WEB_EXT_API_KEY y WEB_EXT_API_SECRET" >&2
  echo "creales en https://addons.mozilla.org/developers/addon/api/key/ y guardalas en projects/.env" >&2
  exit 1
fi
node ../../scripts/bump-version.mjs --if-released
npm run typecheck
npm run lint:firefox
npm run package
npm run sign:firefox
echo "release generada en releases/cleaner-youtube/v-$(node -p 'require("./package.json").version')/"
