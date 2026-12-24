#!/usr/bin/env bash
# compila y genera los .zip instalables en releases/claude-sidebar/v-<version>/
# uso: scripts/claude-sidebar/linux/package.sh
source "$(dirname "$0")/_common.sh"
need_deps
npm run typecheck
npm run package
echo "paquetes generados en releases/claude-sidebar/v-$(read_version)/"
