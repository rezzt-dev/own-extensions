#!/usr/bin/env bash
# funciones compartidas por los scripts de bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../../projects/linkedin-fullwidth" && pwd)"
cd "$ROOT"

need_node() {
  if ! command -v node >/dev/null 2>&1; then
    echo "error: node.js no esta instalado (se necesita la version 20 o superior)" >&2
    exit 1
  fi
  local major
  major="$(node -p 'process.versions.node.split(".")[0]')"
  if [ "$major" -lt 20 ]; then
    echo "error: node.js $major es demasiado antiguo (se necesita 20 o superior)" >&2
    exit 1
  fi
}

need_deps() {
  need_node
  if [ ! -f node_modules/.package-lock.json ]; then
    echo "instalando dependencias..."
    npm install --no-audit --no-fund
  fi
}

check_target() {
  case "${1:-}" in
    ""|chrome|firefox) ;;
    *) echo "error: navegador no valido '$1' (usa chrome o firefox)" >&2; exit 1 ;;
  esac
}
