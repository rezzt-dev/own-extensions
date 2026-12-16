@echo off
rem firma la extension en addons.mozilla.org como no listada (instalable de forma permanente)
rem necesita WEB_EXT_API_KEY y WEB_EXT_API_SECRET en el entorno o en projects\.env (compartido por todos los proyectos)
setlocal
cd /d "%~dp0..\..\..\projects\linkedin-fullwidth"
call "%~dp0_common.bat" need_deps || exit /b 1
if exist ..\.env (
  for /f "usebackq eol=# tokens=1,* delims==" %%a in ("..\.env") do set "%%a=%%b"
)
if not defined WEB_EXT_API_KEY goto :missing
if not defined WEB_EXT_API_SECRET goto :missing
call npm run typecheck || exit /b 1
call npm run sign:firefox || exit /b 1
echo el .xpi firmado esta en releases\linkedin-fullwidth\v-<version>\
exit /b 0

:missing
echo error: faltan WEB_EXT_API_KEY y WEB_EXT_API_SECRET 1>&2
echo creales en https://addons.mozilla.org/developers/addon/api/key/ y guardalas en projects\.env 1>&2
exit /b 1
