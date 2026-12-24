#!/usr/bin/env bash
# genera los .zip instalables de las extensiones en releases/<nombre>/v-<version>/ sin firmar nada
# uso (desde cualquier ruta):
#   scripts/package-all.sh                        todas las extensiones: .zip de chrome y de firefox
#   scripts/package-all.sh --chrome               solo el .zip de chrome de todas las extensiones
#   scripts/package-all.sh --chrome zreader ...   solo el .zip de chrome de las indicadas
#   scripts/package-all.sh zreader ...            .zip de chrome y de firefox de las indicadas
# la version sale de projects/<nombre>/package.json; no necesita credenciales
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
projects="$root/projects"
chrome_only=0

all=()
for dir in "$projects"/*/; do
  [ -f "$dir/package.json" ] || continue
  all+=("$(basename "$dir")")
done
mapfile -t all < <(printf '%s\n' "${all[@]}" | sort)

names=()
for arg in "$@"; do
  case "$arg" in
    --chrome) chrome_only=1 ;;
    -*) echo "error: opcion desconocida: $arg" >&2; exit 2 ;;
    *) names+=("$arg") ;;
  esac
done

if [ "${#names[@]}" -eq 0 ]; then
  names=("${all[@]}")
else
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
fi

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
  version="$(read_version "$cwd")"
  outDir="$root/releases/$name/v-$version"
  if [ "$chrome_only" -eq 1 ]; then
    if (
      cd "$cwd"
      ensure_deps
      npm run typecheck
      mkdir -p "$outDir"
      node tools/build.mjs chrome
      node tools/bin.mjs web-ext build -s dist/chrome -a "$outDir" -n "$name-chrome-$version.zip" -o
    ); then
      echo "paquete generado en releases/$name/v-$version/"
    else
      echo "error en $name" >&2
      failed+=("$name")
    fi
  else
    if (
      cd "$cwd"
      ensure_deps
      npm run typecheck
      npm run package
    ); then
      echo "paquetes generados en releases/$name/v-$version/"
    else
      echo "error en $name" >&2
      failed+=("$name")
    fi
  fi
done

if [ "${#failed[@]}" -gt 0 ]; then
  echo
  echo "extensiones con error: ${failed[*]}" >&2
  exit 1
fi
echo
echo "paquetes generados para: ${names[*]}"
