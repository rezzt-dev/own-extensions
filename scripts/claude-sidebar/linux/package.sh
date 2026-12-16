#!/usr/bin/env bash
# compila y genera los .zip instalables en releases/claude-sidebar/v-<version>/
source "$(dirname "$0")/_common.sh"
need_deps
npm run typecheck
npm run package
echo "paquetes generados en releases/claude-sidebar/v-<version>/"
