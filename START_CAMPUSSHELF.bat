@echo off
setlocal
cd /d "%~dp0"

if not exist "%~dp0backend\package.json" (
  echo ERROR: Cannot find backend\package.json
  echo Save this file in the campus-bookstore folder, beside backend and frontend.
  pause
  exit /b 1
)
if not exist "%~dp0frontend\package.json" (
  echo ERROR: Cannot find frontend\package.json
  echo Save this file in the campus-bookstore folder, beside backend and frontend.
  pause
  exit /b 1
)

echo Starting CampusShelf Backend and Frontend in separate windows...
start "CampusShelf Backend" /D "%~dp0backend" cmd /k "npm.cmd run dev"
start "CampusShelf Frontend" /D "%~dp0frontend" cmd /k "npm.cmd run dev -- --host localhost --port 5173 --strictPort"
echo.
echo Keep both new windows open while using CampusShelf.
echo If a server stops, check the error in its window.
echo Open http://localhost:5173 once Vite says ready.
pause
