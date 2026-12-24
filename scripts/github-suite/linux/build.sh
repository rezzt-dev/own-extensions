#!/usr/bin/env bash
# compila la extensión en projects/github-suite/dist/chrome y projects/github-suite/dist/firefox
# uso: scripts/github-suite/linux/build.sh [chrome|firefox]
source "$(dirname "$0")/_common.sh"
check_target "${1:-}"
need_deps
npm run typecheck
if [ -n "${1:-}" ]; then
  node tools/build.mjs "$1"
else
  node tools/build.mjs
fi
