@echo off
rem funciones compartidas por los scripts de windows
rem uso: call "%~dp0_common.bat" ^<accion^>
goto %~1

:need_node
where node >nul 2>nul
if errorlevel 1 (
  echo error: node.js no esta instalado ^(se necesita la version 20 o superior^) 1>&2
  exit /b 1
)
for /f %%v in ('node -p "process.versions.node.split(\".\")[0]"') do set "NODE_MAJOR=%%v"
if %NODE_MAJOR% LSS 20 (
  echo error: node.js %NODE_MAJOR% es demasiado antiguo ^(se necesita 20 o superior^) 1>&2
  exit /b 1
)
exit /b 0

:need_deps
call :need_node || exit /b 1
if not exist node_modules\.package-lock.json (
  echo instalando dependencias...
  call npm install --no-audit --no-fund || exit /b 1
)
exit /b 0

:check_target
if "%~2"=="" exit /b 0
if /i "%~2"=="chrome" exit /b 0
if /i "%~2"=="firefox" exit /b 0
echo error: navegador no valido "%~2" ^(usa chrome o firefox^) 1>&2
exit /b 1
