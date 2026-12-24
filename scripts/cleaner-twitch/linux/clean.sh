#!/usr/bin/env bash
# borra projects/cleaner-twitch/dist/ (releases/ de la raíz no se toca)
# uso: scripts/cleaner-twitch/linux/clean.sh
source "$(dirname "$0")/_common.sh"
need_node
node tools/clean.mjs
