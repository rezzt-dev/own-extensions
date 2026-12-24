#!/usr/bin/env bash
# compila y genera los .zip instalables en releases/cleaner-twitch/v-<version>/
# uso: scripts/cleaner-twitch/linux/package.sh
source "$(dirname "$0")/_common.sh"
need_deps
npm run typecheck
npm run package
echo "paquetes generados en releases/cleaner-twitch/v-$(read_version)/"
