#!/usr/bin/env bash
# compila sin minificar y recompila al guardar cambios
# uso: scripts/linkedin-fullwidth/linux/dev.sh [chrome|firefox]
source "$(dirname "$0")/_common.sh"
check_target "${1:-}"
need_deps
node tools/build.mjs ${1:-} --watch --dev
