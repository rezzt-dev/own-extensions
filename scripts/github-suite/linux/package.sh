#!/usr/bin/env bash
# compila y genera los .zip instalables en projects/github-suite/releases/
source "$(dirname "$0")/_common.sh"
need_deps
npm run typecheck
npm run package
echo "paquetes generados en projects/github-suite/releases/"
