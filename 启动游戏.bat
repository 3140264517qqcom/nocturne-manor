@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
title 夜莺挽歌：黑棘庄园 · NIGHTINGALE REQUIEM

set "NODE_EXE="
where node >nul 2>nul
if not errorlevel 1 set "NODE_EXE=node"
if not defined NODE_EXE if exist "D:\node.exe" set "NODE_EXE=D:\node.exe"
if not defined NODE_EXE (
  echo [错误] 没有找到 Node.js。请安装 Node.js 18+ 并加入 PATH，或把 node.exe 放到 D:\node.exe。
  echo 也可以手动运行：node server\index.js
  pause
  exit /b 1
)
if not exist "server\index.js" (
  echo [错误] 请把本文件放在 NocturneManor 项目根目录（与 server 文件夹同级）后再运行。
  pause
  exit /b 1
)
if not exist "node_modules\ws" (
  echo 正在第一次安装本地依赖 ws ...
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo npm install 失败，请手动执行 npm install。
    pause
    exit /b 1
  )
)

echo.
echo   夜莺挽歌：黑棘庄园
echo   正在点亮服务器与浏览器……请稍候。
echo   保持这个窗口打开；按 Ctrl+C 或关闭窗口可停止游戏服务器。
echo.
start "" /b powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 2; Start-Process 'http://localhost:8787/'"
"%NODE_EXE%" "server\index.js"
echo.
echo 游戏服务器已停止。可以关闭本窗口。
pause
endlocal
