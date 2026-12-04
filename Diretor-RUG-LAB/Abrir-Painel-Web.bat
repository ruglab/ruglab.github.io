@echo off
setlocal
title RUG LAB - Painel web
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Node.js nao encontrado.
  pause
  exit /b 1
)
if /i "%~1"=="--check" (
  node "%~dp0diretor.mjs" --check
  exit /b
)
node "%~dp0painel-web.mjs" %*
if errorlevel 1 pause
