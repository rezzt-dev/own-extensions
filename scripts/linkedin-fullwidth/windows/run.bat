@echo off
rem abre un navegador de pruebas (perfil temporal) con la extension cargada en linkedin; se recarga al recompilar
rem uso: scripts\linkedin-fullwidth\windows\run.bat [firefox^|chrome]
rem para chrome puede indicarse el ejecutable con la variable CHROME_PATH
setlocal
cd /d "%~dp0..\..\..\projects\linkedin-fullwidth"
set "TARGET=%~1"
if "%TARGET%"=="" set "TARGET=firefox"
set "START_URL=https://www.linkedin.com/feed/"
call "%~dp0_common.bat" check_target %TARGET% || exit /b 1
call "%~dp0_common.bat" need_deps || exit /b 1
if not exist "dist\%TARGET%\manifest.json" node tools\build.mjs %TARGET% || exit /b 1
if /i "%TARGET%"=="chrome" (
  if defined CHROME_PATH (
    node tools\bin.mjs web-ext run -t chromium -s dist\chrome --start-url "%START_URL%" --chromium-binary "%CHROME_PATH%"
  ) else (
    node tools\bin.mjs web-ext run -t chromium -s dist\chrome --start-url "%START_URL%"
  )
) else (
  node tools\bin.mjs web-ext run -s dist\firefox --start-url "%START_URL%"
)
