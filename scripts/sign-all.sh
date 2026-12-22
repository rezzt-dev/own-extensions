#!/usr/bin/env bash
# firma las versiones actuales de las extensiones sin subir version ni empaquetar de mas
# firefox: firma en addons.mozilla.org (no listada) y deja el .xpi en releases/<nombre>/v-<version>/
# chrome:  sube el .zip a Chrome Web Store y lo publica con la API v2 (OAuth)
# uso (desde cualquier ruta):
#   scripts/sign-all.sh                       todas las extensiones: firefox y chrome
#   scripts/sign-all.sh --firefox             solo firefox
#   scripts/sign-all.sh --chrome              solo chrome
#   scripts/sign-all.sh --chrome zreader ...  solo chrome de las indicadas
# credenciales en projects/.env o en el entorno (nunca se imprimen):
#   firefox: WEB_EXT_API_KEY, WEB_EXT_API_SECRET
#   chrome:  CHROME_EXT_API_KEY, CHROME_EXT_API_SECRET, CHROME_EXT_REFRESH_TOKEN,
#            CHROME_EXT_PUBLISHER_ID y CHROME_EXT_ID_<NOMBRE> por extension
set -u

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
projects="$root/projects"
do_firefox=0
do_chrome=0

all=()
for dir in "$projects"/*/; do
  [ -f "$dir/package.json" ] || continue
  all+=("$(basename "$dir")")
done
mapfile -t all < <(printf '%s\n' "${all[@]}" | sort)

names=()
for arg in "$@"; do
  case "$arg" in
    --firefox) do_firefox=1 ;;
    --chrome) do_chrome=1 ;;
    -*) echo "error: opcion desconocida: $arg" >&2; exit 2 ;;
    *) names+=("$arg") ;;
  esac
done
if [ "$do_firefox" -eq 0 ] && [ "$do_chrome" -eq 0 ]; then
  do_firefox=1
  do_chrome=1
fi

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

if [ -f "$projects/.env" ]; then
  set -a
  # shellcheck disable=SC1091
  source "$projects/.env"
  set +a
fi

if [ "$do_firefox" -eq 1 ]; then
  if [ -z "${WEB_EXT_API_KEY:-}" ] || [ -z "${WEB_EXT_API_SECRET:-}" ]; then
    echo "error: faltan WEB_EXT_API_KEY y WEB_EXT_API_SECRET (entorno o projects/.env)" >&2
    exit 1
  fi
fi
if [ "$do_chrome" -eq 1 ]; then
  if [ -z "${CHROME_EXT_API_KEY:-}" ] || [ -z "${CHROME_EXT_API_SECRET:-}" ]; then
    echo "error: faltan CHROME_EXT_API_KEY y CHROME_EXT_API_SECRET (entorno o projects/.env)" >&2
    exit 1
  fi
fi

failed=()
for name in "${names[@]}"; do
  cwd="$projects/$name"
  version="$(node -p "require('$cwd/package.json').version")"

  if [ "$do_firefox" -eq 1 ]; then
    echo
    echo "=== $name (firefox) ==="
    if (cd "$cwd" && npm run sign:firefox); then
      echo "xpi firmado en releases/$name/v-$version/"
    else
      echo "error al firmar $name para firefox" >&2
      failed+=("$name:firefox")
    fi
  fi

  if [ "$do_chrome" -eq 1 ]; then
    echo
    echo "=== $name (chrome) ==="
    if node "$root/scripts/sign-chrome.mjs" "$name"; then
      echo "zip subido y publicado en Chrome Web Store ($name v$version)"
    else
      echo "error al firmar $name para chrome" >&2
      failed+=("$name:chrome")
    fi
  fi
done

if [ "${#failed[@]}" -gt 0 ]; then
  echo
  echo "errores: ${failed[*]}" >&2
  exit 1
fi
echo
echo "firma terminada para: ${names[*]}"
