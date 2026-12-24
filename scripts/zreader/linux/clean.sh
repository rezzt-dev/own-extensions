#!/usr/bin/env bash
# borra projects/zreader/dist/ (releases/ de la raíz no se toca)
# uso: scripts/zreader/linux/clean.sh
source "$(dirname "$0")/_common.sh"
need_node
node tools/clean.mjs
