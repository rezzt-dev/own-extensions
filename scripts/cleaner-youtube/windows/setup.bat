@echo off
chcp 65001 >nul
rem instala las dependencias de desarrollo
rem uso: scripts\cleaner-youtube\windows\setup.bat
setlocal
cd /d "%~dp0..\..\..\projects\cleaner-youtube" || exit /b 1
call "%~dp0_common.bat" need_node || exit /b 1
call npm install --no-audit --no-fund || exit /b 1
echo dependencias instaladas
