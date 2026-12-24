@echo off
cd /d "%~dp0"
rem Si CareFromZero ya esta abierto, solo muestra la pagina.
curl -s --max-time 3 http://localhost:5173/ 2>nul | findstr /c:"<title>CareFromZero</title>" >nul
if not errorlevel 1 (
  start "" http://localhost:5173/
  exit /b
)
if not exist node_modules call npm install
call npm run dev -- --open
pause
