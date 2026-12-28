@echo off
chcp 65001 >nul
title Crypto Analytics
cd /d "%~dp0"
echo Το Crypto Analytics σταματά...
docker compose stop
if errorlevel 1 pause
