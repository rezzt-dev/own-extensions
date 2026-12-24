#!/usr/bin/env bash
# compila y genera los .zip instalables en releases/simple-twitter/v-<version>/
# uso: scripts/simple-twitter/linux/package.sh
source "$(dirname "$0")/_common.sh"
need_deps
npm run typecheck
npm run package
echo "paquetes generados en releases/simple-twitter/v-$(read_version)/"
