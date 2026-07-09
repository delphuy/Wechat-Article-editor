@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Wechat Article editor 桌面端打包
echo ========================================
echo   Wechat Article editor 多平台打包
echo   版本见 package.json
echo ========================================
echo.
echo 将构建: Windows (安装包 + 便携版) + Linux (AppImage/deb/rpm)
echo macOS 需在 Mac 上执行: npm run desktop:mac
echo.
call npm run desktop:pack
echo.
echo 输出目录: %CD%\release
pause
