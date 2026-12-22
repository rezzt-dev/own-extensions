@echo off
rem abre un navegador de pruebas con la extension cargada (se recarga al recompilar)
rem uso: scripts\windows\run.bat [firefox^|chrome]
rem para chrome puede indicarse el ejecutable con la variable CHROME_PATH
setlocal
cd /d "%~dp0..\..\..\projects\cleaner-youtube"
set "TARGET=%~1"
if "%TARGET%"=="" set "TARGET=firefox"
call "%~dp0_common.bat" check_target %TARGET% || exit /b 1
call "%~dp0_common.bat" need_deps || exit /b 1
if not exist "dist\%TARGET%\manifest.json" node tools\build.mjs %TARGET% || exit /b 1
if /i "%TARGET%"=="chrome" (
  if defined CHROME_PATH (
    node tools\bin.mjs web-ext run -t chromium -s dist\chrome --start-url https://www.youtube.com/ --chromium-binary "%CHROME_PATH%"
  ) else (
    node tools\bin.mjs web-ext run -t chromium -s dist\chrome --start-url https://www.youtube.com/
  )
) else (
  node tools\bin.mjs web-ext run -s dist\firefox --start-url https://www.youtube.com/
)
