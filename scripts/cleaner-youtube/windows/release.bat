@echo off
rem release completa: sube la version si la actual ya esta publicada, comprueba tipos, genera los .zip de chrome y firefox y firma el .xpi en addons.mozilla.org
rem resultado en releases\cleaner-youtube\v-^<version^> (la version sale de package.json)
rem necesita WEB_EXT_API_KEY y WEB_EXT_API_SECRET en el entorno o en projects\.env
setlocal
cd /d "%~dp0..\..\..\projects\cleaner-youtube"
call "%~dp0_common.bat" need_deps || exit /b 1
if exist ..\.env (
  for /f "usebackq eol=# tokens=1,* delims==" %%a in ("..\.env") do set "%%a=%%b"
)
if not defined WEB_EXT_API_KEY goto :missing
if not defined WEB_EXT_API_SECRET goto :missing
call node ..\..\scripts\bump-version.mjs --if-released || exit /b 1
call npm run typecheck || exit /b 1
call npm run lint:firefox || exit /b 1
call npm run package || exit /b 1
call npm run sign:firefox || exit /b 1
echo release generada en releases\cleaner-youtube\ ^(carpeta v-version^)
exit /b 0

:missing
echo error: faltan WEB_EXT_API_KEY y WEB_EXT_API_SECRET 1>&2
echo creales en https://addons.mozilla.org/developers/addon/api/key/ y guardalas en projects\.env 1>&2
exit /b 1
