#!/usr/bin/env bash
# release completa: comprueba tipos, genera los .zip de chrome y firefox y firma el .xpi en addons.mozilla.org
# resultado en releases/linkedin-fullwidth/v-<version>/ (la version sale de package.json)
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
npm run typecheck
npm run lint:firefox
npm run package
npm run sign:firefox
echo "release generada en releases/linkedin-fullwidth/v-<version>/"
