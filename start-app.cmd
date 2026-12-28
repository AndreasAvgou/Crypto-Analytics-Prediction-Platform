@echo off
chcp 65001 >nul
title Crypto Analytics
cd /d "%~dp0"
echo Το Crypto Analytics ξεκινά...

docker info >nul 2>&1
if not errorlevel 1 goto up
echo Ανοίγει το Docker Desktop. Μπορεί να πάρει ένα λεπτό.
start "" "%ProgramFiles%\Docker\Docker\Docker Desktop.exe"
set tries=0
:waitdocker
ping -n 4 127.0.0.1 >nul
docker info >nul 2>&1
if not errorlevel 1 goto up
set /a tries+=1
if %tries% lss 60 goto waitdocker
echo Το Docker Desktop δεν ξεκίνησε. Άνοιξέ το και δοκίμασε ξανά.
pause
exit /b 1

:up
docker compose up -d
if errorlevel 1 goto failed
set tries=0
:waitapp
curl -s -f -o nul -m 3 http://localhost:8012/api/v1/analytics/symbols
if not errorlevel 1 goto open
ping -n 3 127.0.0.1 >nul
set /a tries+=1
if %tries% lss 60 goto waitapp
:failed
echo Η εφαρμογή δεν ξεκίνησε. Λεπτομέρειες: docker compose logs
pause
exit /b 1

:open
start "" msedge --app=http://localhost:8012
exit /b 0
