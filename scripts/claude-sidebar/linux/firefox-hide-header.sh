#!/usr/bin/env bash
# oculta la cabecera nativa de la barra lateral de firefox (titulo y boton de cerrar)
# mediante userChrome.css; es opcional y afecta a todas las barras laterales del perfil
# uso: scripts/claude-sidebar/linux/firefox-hide-header.sh [--remove] [--profile <carpeta>]
#   sin opciones   aplica el cambio al perfil por defecto de cada firefox instalado
#   --remove       deshace el cambio
#   --profile DIR  usa esa carpeta de perfil (la de about:support > carpeta del perfil)
# funciona en linux (normal, flatpak y snap) y macos; hay que reiniciar firefox despues
set -euo pipefail

MARK="claude-sidebar:hide-header"
MODE="apply"
PROFILES=()

while [ $# -gt 0 ]; do
  case "$1" in
    --remove) MODE="remove" ;;
    --profile)
      [ $# -ge 2 ] || { echo "error: falta la carpeta tras --profile" >&2; exit 1; }
      PROFILES+=("$2"); shift ;;
    -h|--help) sed -n '2,8p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "error: opcion no valida '$1' (usa --help)" >&2; exit 1 ;;
  esac
  shift
done

# perfiles por defecto de una carpeta de firefox: installs.ini manda; si no, profiles.ini
default_profiles() {
  local base="$1" rel
  if [ -f "$base/installs.ini" ]; then
    while IFS= read -r rel; do
      [ -n "$rel" ] || continue
      case "$rel" in /*) echo "$rel" ;; *) echo "$base/$rel" ;; esac
    done < <(grep '^Default=' "$base/installs.ini" | cut -d= -f2- | tr -d '\r' | sort -u)
    return
  fi
  awk -F= -v base="$base" '
    function out() { if (d && p != "") { print (rel == "1" ? base "/" p : p); exit } }
    /^\[/ { out(); p = ""; rel = "1"; d = 0; next }
    { sub(/\r$/, "") }
    $1 == "Path" { p = substr($0, 6) }
    $1 == "IsRelative" { rel = $2 }
    $1 == "Default" && $2 == "1" { d = 1 }
    END { out() }
  ' "$base/profiles.ini"
}

if [ ${#PROFILES[@]} -eq 0 ]; then
  for base in \
    "$HOME/.mozilla/firefox" \
    "${XDG_CONFIG_HOME:-$HOME/.config}/mozilla/firefox" \
    "$HOME/.var/app/org.mozilla.firefox/.mozilla/firefox" \
    "$HOME/.var/app/org.mozilla.firefox/config/mozilla/firefox" \
    "$HOME/snap/firefox/common/.mozilla/firefox" \
    "$HOME/Library/Application Support/Firefox"; do
    [ -f "$base/profiles.ini" ] || continue
    while IFS= read -r p; do PROFILES+=("$p"); done < <(default_profiles "$base")
  done
  if [ ${#PROFILES[@]} -eq 0 ]; then
    echo "error: no se encontro ningun perfil de firefox; indica uno con --profile <carpeta>" >&2
    exit 1
  fi
fi

# quita las lineas marcadas por este script y borra el fichero si queda vacio
strip() {
  local f="$1"
  [ -f "$f" ] || return 0
  grep -v -F "$MARK" "$f" > "$f.tmp" || true
  mv "$f.tmp" "$f"
  [ -s "$f" ] || rm -f "$f"
}

# añade lineas al final, asegurando antes el salto de linea final
append() {
  local f="$1"; shift
  if [ -s "$f" ] && [ -n "$(tail -c 1 "$f")" ]; then echo >> "$f"; fi
  printf '%s\n' "$@" >> "$f"
}

for dir in "${PROFILES[@]}"; do
  if [ ! -f "$dir/prefs.js" ]; then
    echo "aviso: '$dir' no parece un perfil de firefox (no tiene prefs.js); se omite" >&2
    continue
  fi
  css="$dir/chrome/userChrome.css"
  strip "$css"
  strip "$dir/user.js"
  if [ "$MODE" = "remove" ]; then
    rmdir "$dir/chrome" 2>/dev/null || true
    echo "quitado:  $dir"
    continue
  fi
  mkdir -p "$dir/chrome"
  append "$css" \
    "#sidebar-panel-header { display: none !important; } /* $MARK (barra lateral nueva) */" \
    "#sidebar-header { display: none !important; } /* $MARK (barra lateral clasica) */"
  append "$dir/user.js" \
    "user_pref(\"toolkit.legacyUserProfileCustomizations.stylesheets\", true); // $MARK"
  echo "aplicado: $dir"
done

if pgrep -x firefox >/dev/null 2>&1 || pgrep -x firefox-bin >/dev/null 2>&1; then
  echo "firefox esta abierto: cierralo del todo y vuelve a abrirlo para ver el cambio"
else
  echo "listo: el cambio se vera la proxima vez que abras firefox"
fi
