#!/usr/bin/env bash
# compila y genera los .zip instalables en releases/github-suite/v-<version>/
# uso: scripts/github-suite/linux/package.sh
source "$(dirname "$0")/_common.sh"
need_deps
npm run typecheck
npm run package
echo "paquetes generados en releases/github-suite/v-$(read_version)/"
