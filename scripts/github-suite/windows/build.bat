@echo off
rem compila la extension en projects\github-suite\dist\chrome y projects\github-suite\dist\firefox
rem uso: scripts\github-suite\windows\build.bat [chrome^|firefox]
setlocal
cd /d "%~dp0..\..\..\projects\github-suite"
call "%~dp0_common.bat" check_target %1 || exit /b 1
call "%~dp0_common.bat" need_deps || exit /b 1
call npm run typecheck || exit /b 1
node tools\build.mjs %1 || exit /b 1
