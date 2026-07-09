@echo off
chcp 65001 >nul
setlocal

rem Always run from this bat file's directory (not from any old path)
set "ROOT=%~dp0"
cd /d "%ROOT%"
if errorlevel 1 (
  echo [ERROR] Cannot cd to project directory:
  echo   %ROOT%
  pause
  exit /b 1
)

title Wechat Article editor (Next.js)
echo ========================================
echo   Wechat Article editor
echo   Project: %CD%
echo   Starting service...
echo ========================================
echo.

if not exist "%ROOT%package.json" (
  echo [ERROR] package.json not found. Wrong directory?
  echo   %CD%
  pause
  exit /b 1
)

rem /D forces the new console to start in this project root
start "Wechat Article editor" /D "%ROOT%" cmd /k "npm run dev"

echo Waiting for service to be ready...
timeout /t 10 /nobreak >nul

echo Opening browser...
start http://localhost:3000

echo.
echo ========================================
echo   Started! Browser opened.
echo   Dev server runs in another window.
echo   Close that window to stop the service.
echo ========================================
timeout /t 5 >nul
endlocal
