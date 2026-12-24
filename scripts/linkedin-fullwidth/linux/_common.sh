#!/usr/bin/env bash
# funciones compartidas por los scripts de bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../../projects/linkedin-fullwidth" && pwd)"
cd "$ROOT"

need_node() {
  if ! command -v node >/dev/null 2>&1; then
    echo "error: node.js no está instalado (se necesita la versión 20 o superior)" >&2
    exit 1
  fi
  local major
  major="$(node -p "parseInt(process.versions.node, 10)" 2>/dev/null || true)"
  if [ -z "$major" ] || [ "$major" -lt 20 ]; then
    echo "error: node.js ${major:-desconocido} no es válido (se necesita la versión 20 o superior)" >&2
    exit 1
  fi
}

need_deps() {
  need_node
  if [ ! -f node_modules/.package-lock.json ] || [ ! -d node_modules/esbuild ] || [ ! -d node_modules/typescript ] || [ ! -d node_modules/web-ext ]; then
    echo "instalando dependencias..."
    npm install --no-audit --no-fund
  fi
}

check_target() {
  case "${1:-}" in
    ""|chrome|firefox) ;;
    *) echo "error: navegador no válido '$1' (usa chrome o firefox)" >&2; exit 1 ;;
  esac
}

read_version() {
  node -e "console.log(require(process.argv[1]).version)" "$ROOT/package.json"
}
