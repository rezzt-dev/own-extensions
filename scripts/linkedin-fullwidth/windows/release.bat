@echo off
chcp 65001 >nul
rem release completa: sube la versión si la actual ya está publicada, comprueba tipos, compila, pasa lint de firefox, genera los .zip y firma el .xpi
rem uso: scripts\linkedin-fullwidth\windows\release.bat
rem resultado en releases\linkedin-fullwidth\v-^<version^>\ (la versión sale de package.json)
rem necesita WEB_EXT_API_KEY y WEB_EXT_API_SECRET en el entorno o en projects\.env
setlocal
cd /d "%~dp0..\..\..\projects\linkedin-fullwidth" || exit /b 1
call "%~dp0_common.bat" need_deps || exit /b 1
node ..\..\scripts\check-env.mjs WEB_EXT_API_KEY WEB_EXT_API_SECRET || exit /b 1
node ..\..\scripts\bump-version.mjs --if-released || exit /b 1
call npm run typecheck || exit /b 1
call npm run build || exit /b 1
call npm run lint:firefox || exit /b 1
call npm run package || exit /b 1
call npm run sign:firefox || exit /b 1
set "VERSION="
for /f "delims=" %%v in ('node -e "console.log(require(process.argv[1]).version)" ./package.json') do set "VERSION=%%v"
if defined VERSION (
  echo release generada en releases\linkedin-fullwidth\v-%VERSION%\
) else (
  echo release generada en releases\linkedin-fullwidth\
)
