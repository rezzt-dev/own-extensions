@echo off
chcp 65001 >nul
rem abre un navegador de pruebas con la extensión cargada (se recarga al recompilar)
rem uso: scripts\github-suite\windows\run.bat [firefox^|chrome]
rem para chrome puede indicarse el ejecutable con la variable CHROME_PATH
setlocal
cd /d "%~dp0..\..\..\projects\github-suite" || exit /b 1
set "TARGET=%~1"
if "%TARGET%"=="" set "TARGET=firefox"
call "%~dp0_common.bat" check_target "%TARGET%" || exit /b 1
if /i "%TARGET%"=="chrome" set "TARGET=chrome"
if /i "%TARGET%"=="firefox" set "TARGET=firefox"
call "%~dp0_common.bat" need_deps || exit /b 1
set "START_URL=https://github.com/rezzt-dev/own-extensions"
if not exist "dist\%TARGET%\manifest.json" (
  node tools\build.mjs %TARGET% || exit /b 1
)
if "%TARGET%"=="chrome" (
  if defined CHROME_PATH (
    node tools\bin.mjs web-ext run -t chromium -s dist\chrome --start-url "%START_URL%" --chromium-binary "%CHROME_PATH%" || exit /b 1
  ) else (
    node tools\bin.mjs web-ext run -t chromium -s dist\chrome --start-url "%START_URL%" || exit /b 1
  )
) else (
  node tools\bin.mjs web-ext run -s dist\firefox --start-url "%START_URL%" || exit /b 1
)
