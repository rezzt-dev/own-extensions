@echo off
rem borra projects\linkedin-fullwidth\dist\ y projects\linkedin-fullwidth\releases\
setlocal
cd /d "%~dp0..\..\..\projects\linkedin-fullwidth"
call "%~dp0_common.bat" need_node || exit /b 1
node tools\clean.mjs
