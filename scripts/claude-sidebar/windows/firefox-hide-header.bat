@echo off
rem oculta la cabecera nativa de la barra lateral de firefox (titulo y boton de cerrar)
rem mediante userChrome.css; es opcional y afecta a todas las barras laterales del perfil
rem uso: firefox-hide-header.bat [remove] [carpeta-del-perfil]
rem   sin opciones         aplica el cambio al perfil por defecto de firefox
rem   remove               deshace el cambio
rem   carpeta-del-perfil   la de about:support ^> carpeta del perfil
rem hay que reiniciar firefox despues
setlocal EnableExtensions DisableDelayedExpansion

set "MARK=claude-sidebar:hide-header"
set "MODE=apply"
set "COUNT=0"
if /i "%~1"=="remove" set "MODE=remove"
if /i "%~1"=="--remove" set "MODE=remove"
if "%MODE%"=="remove" shift

if not "%~1"=="" (
  call :profile "%~1"
  goto :done
)

set "BASE=%APPDATA%\Mozilla\Firefox"
if not exist "%BASE%\profiles.ini" (
  echo error: no se encontro firefox en "%BASE%"; indica la carpeta del perfil como argumento 1>&2
  exit /b 1
)
if exist "%BASE%\installs.ini" (
  for /f "usebackq tokens=1,* delims==" %%a in (`findstr /b /c:"Default=" "%BASE%\installs.ini"`) do call :relative "%%b"
)
rem sin installs.ini: todos los perfiles de la carpeta Profiles
if "%COUNT%"=="0" for /d %%d in ("%BASE%\Profiles\*") do call :profile "%%~fd"
goto :done

:relative
set "REL=%~1"
set "REL=%REL:/=\%"
if not "%REL::=%"=="%REL%" (call :profile "%REL%") else call :profile "%BASE%\%REL%"
exit /b 0

:profile
set "DIR=%~1"
if not exist "%DIR%\prefs.js" (
  echo aviso: "%DIR%" no parece un perfil de firefox ^(no tiene prefs.js^); se omite 1>&2
  exit /b 0
)
set /a COUNT+=1
set "CSS=%DIR%\chrome\userChrome.css"
call :strip "%CSS%"
call :strip "%DIR%\user.js"
if "%MODE%"=="remove" goto :profile_remove
if not exist "%DIR%\chrome\" mkdir "%DIR%\chrome"
>>"%CSS%" echo #sidebar-panel-header { display: none !important; } /* %MARK% (barra lateral nueva) */
>>"%CSS%" echo #sidebar-header { display: none !important; } /* %MARK% (barra lateral clasica) */
>>"%DIR%\user.js" echo user_pref("toolkit.legacyUserProfileCustomizations.stylesheets", true); // %MARK%
echo aplicado: %DIR%
exit /b 0

:profile_remove
rd "%DIR%\chrome" 2>nul
echo quitado:  %DIR%
exit /b 0

rem quita las lineas marcadas por este script (conservando las demas, vacias incluidas,
rem y dejando salto de linea al final) y borra el fichero si queda vacio
:strip
if not exist "%~1" exit /b 0
> "%~1.tmp" (
  for /f "delims=" %%l in ('findstr /n "^" "%~1" ^| findstr /v /c:"%MARK%"') do (
    set "LINE=%%l"
    setlocal EnableDelayedExpansion
    echo(!LINE:*:=!
    endlocal
  )
)
move /y "%~1.tmp" "%~1" >nul
for %%f in ("%~1") do if %%~zf EQU 0 del "%~1"
exit /b 0

:done
if "%COUNT%"=="0" (
  echo error: no se encontro ningun perfil de firefox; indica la carpeta del perfil como argumento 1>&2
  exit /b 1
)
tasklist /fi "imagename eq firefox.exe" 2>nul | find /i "firefox.exe" >nul
if errorlevel 1 (
  echo listo: el cambio se vera la proxima vez que abras firefox
) else (
  echo firefox esta abierto: cierralo del todo y vuelve a abrirlo para ver el cambio
)
exit /b 0
