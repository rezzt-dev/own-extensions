@echo off
rem compila y genera los .zip instalables en projects\linkedin-fullwidth\releases\
setlocal
cd /d "%~dp0..\..\..\projects\linkedin-fullwidth"
call "%~dp0_common.bat" need_deps || exit /b 1
call npm run typecheck || exit /b 1
call npm run package || exit /b 1
echo paquetes generados en projects\linkedin-fullwidth\releases\
