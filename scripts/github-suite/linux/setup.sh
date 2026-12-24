#!/usr/bin/env bash
# instala las dependencias de desarrollo
# uso: scripts/github-suite/linux/setup.sh
source "$(dirname "$0")/_common.sh"
need_node
npm install --no-audit --no-fund
echo "dependencias instaladas"
