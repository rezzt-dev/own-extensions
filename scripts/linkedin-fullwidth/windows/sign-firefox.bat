@echo off
chcp 65001 >nul
rem firma la extensión en addons.mozilla.org como no listada (instalable de forma permanente)
rem uso: scripts\linkedin-fullwidth\windows\sign-firefox.bat
rem necesita WEB_EXT_API_KEY y WEB_EXT_API_SECRET en el entorno o en projects\.env (compartido por todos los proyectos)
setlocal
cd /d "%~dp0..\..\..\projects\linkedin-fullwidth" || exit /b 1
call "%~dp0_common.bat" need_deps || exit /b 1
node ..\..\scripts\check-env.mjs WEB_EXT_API_KEY WEB_EXT_API_SECRET || exit /b 1
call npm run typecheck || exit /b 1
call npm run sign:firefox || exit /b 1
set "VERSION="
for /f "delims=" %%v in ('node -e "console.log(require(process.argv[1]).version)" ./package.json') do set "VERSION=%%v"
if defined VERSION (
  echo el .xpi firmado está en releases\linkedin-fullwidth\v-%VERSION%\
) else (
  echo el .xpi firmado está en releases\linkedin-fullwidth\
)
