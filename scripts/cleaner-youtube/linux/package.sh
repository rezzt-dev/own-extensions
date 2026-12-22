#!/usr/bin/env bash
# compila y genera los .zip instalables en releases/cleaner-youtube/v-<version>/
source "$(dirname "$0")/_common.sh"
need_deps
npm run typecheck
npm run package
echo "paquetes generados en releases/cleaner-youtube/v-<version>/"
