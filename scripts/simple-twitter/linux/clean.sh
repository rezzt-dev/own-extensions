#!/usr/bin/env bash
# borra projects/simple-twitter/dist/ (releases/ de la raíz no se toca)
# uso: scripts/simple-twitter/linux/clean.sh
source "$(dirname "$0")/_common.sh"
need_node
node tools/clean.mjs
