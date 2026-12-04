@echo off
setlocal
title RUG LAB - Diretor de jogo
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Node.js nao encontrado. Use o mesmo Node que roda o RUG LAB.
  pause
  exit /b 1
)
node "%~dp0diretor.mjs" %*
set "resultado=%errorlevel%"
if not "%resultado%"=="0" pause
exit /b %resultado%
