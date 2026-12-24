@echo off
chcp 65001 >nul
rem compila y genera los .zip instalables en releases\zreader\v-^<version^>\
rem uso: scripts\zreader\windows\package.bat
setlocal
cd /d "%~dp0..\..\..\projects\zreader" || exit /b 1
call "%~dp0_common.bat" need_deps || exit /b 1
call npm run typecheck || exit /b 1
call npm run package || exit /b 1
set "VERSION="
for /f "delims=" %%v in ('node -e "console.log(require(process.argv[1]).version)" ./package.json') do set "VERSION=%%v"
if defined VERSION (
  echo paquetes generados en releases\zreader\v-%VERSION%\
) else (
  echo paquetes generados en releases\zreader\
)
