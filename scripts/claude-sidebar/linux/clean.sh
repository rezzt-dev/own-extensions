#!/usr/bin/env bash
# borra projects/claude-sidebar/dist/ (releases/ de la raíz no se toca)
# uso: scripts/claude-sidebar/linux/clean.sh
source "$(dirname "$0")/_common.sh"
need_node
node tools/clean.mjs
