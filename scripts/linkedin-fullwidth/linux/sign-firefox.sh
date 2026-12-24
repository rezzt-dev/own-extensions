#!/usr/bin/env bash
# firma la extensión en addons.mozilla.org como no listada (instalable de forma permanente)
# uso: scripts/linkedin-fullwidth/linux/sign-firefox.sh
# necesita WEB_EXT_API_KEY y WEB_EXT_API_SECRET en el entorno o en projects/.env (compartido por todos los proyectos)
source "$(dirname "$0")/_common.sh"
need_deps
node ../../scripts/check-env.mjs WEB_EXT_API_KEY WEB_EXT_API_SECRET
npm run typecheck
npm run sign:firefox
echo "el .xpi firmado está en releases/linkedin-fullwidth/v-$(read_version)/"
