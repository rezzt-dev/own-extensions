#!/usr/bin/env bash
# release completa de todas las extensiones: sube la version si la actual ya esta publicada,
# comprueba tipos, compila, pasa lint de firefox, genera los .zip y firma el .xpi en addons.mozilla.org
# uso (desde cualquier ruta):
#   scripts/release-all.sh                  todas las extensiones de projects/
#   scripts/release-all.sh zreader ...      solo las indicadas
# resultado en releases/<nombre>/v-<version>/ (la version sale de package.json)
# necesita WEB_EXT_API_KEY y WEB_EXT_API_SECRET en el entorno o en projects/.env (nunca se imprimen)
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
projects="$root/projects"

all=()
for dir in "$projects"/*/; do
  [ -f "$dir/package.json" ] || continue
  all+=("$(basename "$dir")")
done
mapfile -t all < <(printf '%s\n' "${all[@]}" | sort)

if [ "$#" -gt 0 ]; then
  names=("$@")
  for name in "${names[@]}"; do
    found=0
    for known in "${all[@]}"; do
      [ "$known" = "$name" ] && found=1 && break
    done
    if [ "$found" -eq 0 ]; then
      echo "error: extension desconocida: $name" >&2
      echo "disponibles: ${all[*]}" >&2
      exit 2
    fi
  done
else
  names=("${all[@]}")
fi

node "$root/scripts/check-env.mjs" WEB_EXT_API_KEY WEB_EXT_API_SECRET

read_version() {
  node -e 'console.log(require(process.argv[1]).version)' "$1/package.json"
}

ensure_deps() {
  if [ ! -f node_modules/.package-lock.json ] || [ ! -d node_modules/esbuild ] || [ ! -d node_modules/typescript ] || [ ! -d node_modules/web-ext ]; then
    echo "instalando dependencias..."
    npm install --no-audit --no-fund
  fi
}

failed=()
for name in "${names[@]}"; do
  echo
  echo "=== $name ==="
  cwd="$projects/$name"
  if (
    cd "$cwd"
    ensure_deps
    node ../../scripts/bump-version.mjs --if-released
    npm run typecheck
    npm run build
    npm run lint:firefox
    npm run package
    npm run sign:firefox
  ); then
    version="$(read_version "$cwd")"
    echo "release generada en releases/$name/v-$version/"
  else
    echo "error en $name" >&2
    failed+=("$name")
  fi
done

if [ "${#failed[@]}" -gt 0 ]; then
  echo
  echo "extensiones con error: ${failed[*]}" >&2
  exit 1
fi
echo
echo "release firmada generada para: ${names[*]}"
