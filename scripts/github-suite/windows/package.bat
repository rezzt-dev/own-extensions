@echo off
rem compila y genera los .zip instalables en releases\github-suite\v-<version>\
setlocal
cd /d "%~dp0..\..\..\projects\github-suite"
call "%~dp0_common.bat" need_deps || exit /b 1
call npm run typecheck || exit /b 1
call npm run package || exit /b 1
echo paquetes generados en releases\github-suite\v-<version>\
