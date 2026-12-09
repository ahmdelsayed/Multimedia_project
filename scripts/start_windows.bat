@echo off
setlocal
cd /d "%~dp0.."
if not exist ".venv\Scripts\python.exe" (
  echo Virtual environment not found. Run scripts\setup_windows.bat first.
  exit /b 1
)
.venv\Scripts\python.exe scripts\start_local.py
exit /b %errorlevel%
