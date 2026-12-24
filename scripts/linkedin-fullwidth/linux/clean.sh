#!/usr/bin/env bash
# borra projects/linkedin-fullwidth/dist/ (releases/ de la raíz no se toca)
# uso: scripts/linkedin-fullwidth/linux/clean.sh
source "$(dirname "$0")/_common.sh"
need_node
node tools/clean.mjs
