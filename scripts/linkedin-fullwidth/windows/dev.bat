@echo off
chcp 65001 >nul
rem compila sin minificar y recompila al guardar cambios
rem uso: scripts\linkedin-fullwidth\windows\dev.bat [chrome^|firefox]
setlocal
cd /d "%~dp0..\..\..\projects\linkedin-fullwidth" || exit /b 1
set "TARGET=%~1"
call "%~dp0_common.bat" check_target "%TARGET%" || exit /b 1
if /i "%TARGET%"=="chrome" set "TARGET=chrome"
if /i "%TARGET%"=="firefox" set "TARGET=firefox"
call "%~dp0_common.bat" need_deps || exit /b 1
if "%TARGET%"=="" (
  node tools\build.mjs --watch --dev || exit /b 1
) else (
  node tools\build.mjs %TARGET% --watch --dev || exit /b 1
)
