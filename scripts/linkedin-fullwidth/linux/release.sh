#!/usr/bin/env bash
# release completa: sube la versión si la actual ya está publicada, comprueba tipos, compila, pasa lint de firefox, genera los .zip y firma el .xpi
# uso: scripts/linkedin-fullwidth/linux/release.sh
# resultado en releases/linkedin-fullwidth/v-<version>/ (la versión sale de package.json)
# necesita WEB_EXT_API_KEY y WEB_EXT_API_SECRET en el entorno o en projects/.env
source "$(dirname "$0")/_common.sh"
need_deps
node ../../scripts/check-env.mjs WEB_EXT_API_KEY WEB_EXT_API_SECRET
node ../../scripts/bump-version.mjs --if-released
npm run typecheck
npm run build
npm run lint:firefox
npm run package
npm run sign:firefox
echo "release generada en releases/linkedin-fullwidth/v-$(read_version)/"
