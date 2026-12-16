#!/usr/bin/env bash
# borra projects/github-suite/dist/ y projects/github-suite/releases/
source "$(dirname "$0")/_common.sh"
need_node
node tools/clean.mjs
