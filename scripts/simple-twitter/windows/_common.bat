@echo off
rem funciones compartidas por los scripts de windows
rem uso: call "%~dp0_common.bat" ^<accion^>
if "%~1"=="" exit /b 2
goto :%~1

:need_node
where node >nul 2>nul
if errorlevel 1 (
  echo error: node.js no está instalado ^(se necesita la versión 20 o superior^) 1>&2
  exit /b 1
)
set "NODE_MAJOR="
for /f "delims=" %%v in ('node -e "process.stdout.write(String(parseInt(process.versions.node,10)))"') do set "NODE_MAJOR=%%v"
if not defined NODE_MAJOR (
  echo error: no se pudo determinar la versión de node.js 1>&2
  exit /b 1
)
if %NODE_MAJOR% LSS 20 (
  echo error: node.js %NODE_MAJOR% es demasiado antiguo ^(se necesita la versión 20 o superior^) 1>&2
  exit /b 1
)
exit /b 0

:need_deps
call :need_node || exit /b 1
if not exist node_modules\.package-lock.json goto :install_deps
if not exist node_modules\esbuild\package.json goto :install_deps
if not exist node_modules\typescript\package.json goto :install_deps
if not exist node_modules\web-ext\package.json goto :install_deps
exit /b 0

:install_deps
echo instalando dependencias...
call npm install --no-audit --no-fund || exit /b 1
exit /b 0

:check_target
if "%~2"=="" exit /b 0
if /i "%~2"=="chrome" exit /b 0
if /i "%~2"=="firefox" exit /b 0
echo error: navegador no válido "%~2" ^(usa chrome o firefox^) 1>&2
exit /b 1
