@echo off
setlocal
cd /d "%~dp0"
title Compilar Muse para Windows
where node >nul 2>nul
if errorlevel 1 (
  echo No encuentro Node.js. Instalalo desde https://nodejs.org y vuelve a ejecutar esto.
  pause
  exit /b 1
)
echo Instalando dependencias...
call npm install --no-fund --no-audit
if errorlevel 1 goto :error
echo Compilando la app para Windows...
call npm run build:win
if errorlevel 1 goto :error
echo.
echo Listo. Los ejecutables estan en la carpeta dist.
start "" "%~dp0dist"
pause
exit /b 0
:error
echo.
echo Algo fallo en la compilacion. Revisa los mensajes de arriba.
pause
exit /b 1
