#!/usr/bin/env bash
# compila la extension en projects/cleaner-youtube/dist/chrome y projects/cleaner-youtube/dist/firefox
# uso: scripts/linux/build.sh [chrome|firefox]
source "$(dirname "$0")/_common.sh"
check_target "${1:-}"
need_deps
npm run typecheck
node tools/build.mjs ${1:-}
