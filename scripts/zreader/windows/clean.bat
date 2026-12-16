@echo off
rem borra extension\dist\ y extension\releases\
setlocal
cd /d "%~dp0..\..\extension"
call "%~dp0_common.bat" need_node || exit /b 1
node tools\clean.mjs
