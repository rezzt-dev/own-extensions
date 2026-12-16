@echo off
rem compila sin minificar y recompila al guardar cambios
rem uso: scripts\claude-sidebar\windows\dev.bat [chrome^|firefox]
setlocal
cd /d "%~dp0..\..\..\projects\claude-sidebar"
call "%~dp0_common.bat" check_target %1 || exit /b 1
call "%~dp0_common.bat" need_deps || exit /b 1
node tools\build.mjs %1 --watch --dev
