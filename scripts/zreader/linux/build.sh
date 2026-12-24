#!/usr/bin/env bash
# compila la extensión en projects/zreader/dist/chrome y projects/zreader/dist/firefox
# uso: scripts/zreader/linux/build.sh [chrome|firefox]
source "$(dirname "$0")/_common.sh"
check_target "${1:-}"
need_deps
npm run typecheck
if [ -n "${1:-}" ]; then
  node tools/build.mjs "$1"
else
  node tools/build.mjs
fi
