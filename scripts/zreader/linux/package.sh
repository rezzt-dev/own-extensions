#!/usr/bin/env bash
# compila y genera los .zip instalables en releases/zreader/v-<version>/
# uso: scripts/zreader/linux/package.sh
source "$(dirname "$0")/_common.sh"
need_deps
npm run typecheck
npm run package
echo "paquetes generados en releases/zreader/v-$(read_version)/"
