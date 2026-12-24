#!/usr/bin/env bash
# borra projects/github-suite/dist/ (releases/ de la raíz no se toca)
# uso: scripts/github-suite/linux/clean.sh
source "$(dirname "$0")/_common.sh"
need_node
node tools/clean.mjs
