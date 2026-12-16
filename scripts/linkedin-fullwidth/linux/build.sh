#!/usr/bin/env bash
# compila la extension en projects/linkedin-fullwidth/dist/chrome y projects/linkedin-fullwidth/dist/firefox
# uso: scripts/linkedin-fullwidth/linux/build.sh [chrome|firefox]
source "$(dirname "$0")/_common.sh"
check_target "${1:-}"
need_deps
npm run typecheck
node tools/build.mjs ${1:-}
