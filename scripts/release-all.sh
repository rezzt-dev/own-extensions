#!/usr/bin/env bash
# release completa de todas las extensiones: sube la version si la actual ya esta publicada,
# comprueba tipos, pasa lint de firefox, genera los .zip y firma el .xpi en addons.mozilla.org
# uso (desde cualquier ruta):
#   scripts/release-all.sh                  todas las extensiones de projects/
#   scripts/release-all.sh zreader ...      solo las indicadas
# resultado en releases/<nombre>/v-<version>/ (la version sale de package.json)
# necesita WEB_EXT_API_KEY y WEB_EXT_API_SECRET en el entorno o en projects/.env (nunca se imprimen)
set -u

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

if [ -f "$projects/.env" ]; then
  set -a
  # shellcheck disable=SC1091
  source "$projects/.env"
  set +a
fi
if [ -z "${WEB_EXT_API_KEY:-}" ] || [ -z "${WEB_EXT_API_SECRET:-}" ]; then
  echo "error: faltan WEB_EXT_API_KEY y WEB_EXT_API_SECRET (entorno o projects/.env)" >&2
  echo "creales en https://addons.mozilla.org/developers/addon/api/key/" >&2
  exit 1
fi

failed=()
for name in "${names[@]}"; do
  echo
  echo "=== $name ==="
  cwd="$projects/$name"
  if (
    cd "$cwd" || exit 1
    node ../../scripts/bump-version.mjs --if-released || exit 1
    npm run typecheck || exit 1
    npm run lint:firefox || exit 1
    npm run package || exit 1
    npm run sign:firefox || exit 1
  ); then
    version="$(node -p "require('$cwd/package.json').version")"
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
