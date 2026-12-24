@echo off
chcp 65001 >nul
rem compila la extensión en projects\claude-sidebar\dist\chrome y projects\claude-sidebar\dist\firefox
rem uso: scripts\claude-sidebar\windows\build.bat [chrome^|firefox]
setlocal
cd /d "%~dp0..\..\..\projects\claude-sidebar" || exit /b 1
set "TARGET=%~1"
call "%~dp0_common.bat" check_target "%TARGET%" || exit /b 1
if /i "%TARGET%"=="chrome" set "TARGET=chrome"
if /i "%TARGET%"=="firefox" set "TARGET=firefox"
call "%~dp0_common.bat" need_deps || exit /b 1
call npm run typecheck || exit /b 1
if "%TARGET%"=="" (
  node tools\build.mjs || exit /b 1
) else (
  node tools\build.mjs %TARGET% || exit /b 1
)
