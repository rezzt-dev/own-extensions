@echo off
rem borra projects\claude-sidebar\dist\ (releases/ de la raiz no se toca)
setlocal
cd /d "%~dp0..\..\..\projects\claude-sidebar"
call "%~dp0_common.bat" need_node || exit /b 1
node tools\clean.mjs
