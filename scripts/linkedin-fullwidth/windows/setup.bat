@echo off
rem instala las dependencias de desarrollo
setlocal
cd /d "%~dp0..\..\..\projects\linkedin-fullwidth"
call "%~dp0_common.bat" need_node || exit /b 1
call npm install --no-audit --no-fund || exit /b 1
echo dependencias instaladas
