@echo off
chcp 65001 >nul
rem borra projects\github-suite\dist\ (releases\ de la raíz no se toca)
rem uso: scripts\github-suite\windows\clean.bat
setlocal
cd /d "%~dp0..\..\..\projects\github-suite" || exit /b 1
call "%~dp0_common.bat" need_node || exit /b 1
node tools\clean.mjs || exit /b 1
