@echo off
rem borra projects\github-suite\dist\ y projects\github-suite\releases\
setlocal
cd /d "%~dp0..\..\..\projects\github-suite"
call "%~dp0_common.bat" need_node || exit /b 1
node tools\clean.mjs
