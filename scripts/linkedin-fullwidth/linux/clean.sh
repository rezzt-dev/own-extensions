#!/usr/bin/env bash
# borra projects/linkedin-fullwidth/dist/ (releases/ de la raiz no se toca)
source "$(dirname "$0")/_common.sh"
need_node
node tools/clean.mjs
