@echo off
setlocal
pushd "%~dp0.."
if errorlevel 1 exit /b 1
where /q claude.exe
if errorlevel 1 (
  popd
  exit /b 2
)
start "Claude - RUG LAB" "%ComSpec%" /d /k claude.exe
set "resultado=%errorlevel%"
popd
exit /b %resultado%
