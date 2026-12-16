@echo off
rem borra projects\linkedin-fullwidth\dist\ (releases/ de la raiz no se toca)
setlocal
cd /d "%~dp0..\..\..\projects\linkedin-fullwidth"
call "%~dp0_common.bat" need_node || exit /b 1
node tools\clean.mjs
