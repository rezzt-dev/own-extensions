#!/usr/bin/env bash
# borra extension/dist/ y extension/releases/
source "$(dirname "$0")/_common.sh"
need_node
node tools/clean.mjs
