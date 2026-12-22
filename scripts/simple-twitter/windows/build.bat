@echo off
rem compila la extensión en projects\simple-twitter\dist\chrome y projects\simple-twitter\dist\firefox
rem uso: scripts\windows\build.bat [chrome^|firefox]
setlocal
cd /d "%~dp0..\..\..\projects\simple-twitter"
call "%~dp0_common.bat" check_target %1 || exit /b 1
call "%~dp0_common.bat" need_deps || exit /b 1
call npm run typecheck || exit /b 1
node tools\build.mjs %1 || exit /b 1
