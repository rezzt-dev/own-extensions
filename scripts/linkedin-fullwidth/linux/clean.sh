#!/usr/bin/env bash
# borra projects/linkedin-fullwidth/dist/ y projects/linkedin-fullwidth/releases/
source "$(dirname "$0")/_common.sh"
need_node
node tools/clean.mjs
