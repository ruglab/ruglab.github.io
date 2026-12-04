@echo off
setlocal
pushd "%~dp0.."
if errorlevel 1 exit /b 1
start "Codex - RUG LAB" "%ComSpec%" /d /k codex.cmd
set "resultado=%errorlevel%"
popd
exit /b %resultado%
