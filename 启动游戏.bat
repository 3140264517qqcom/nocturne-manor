@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
title 夜莺挽歌：黑棘庄园 · NIGHTINGALE REQUIEM

if not exist "D:\node.exe" (
  echo [错误] 没有找到 D:\node.exe。请确认 Node.js 已安装在 D 盘，或修改本文件里的 node 路径。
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
  if exist "D:\npm.cmd" (
    call "D:\npm.cmd" install --no-audit --no-fund
  ) else (
    echo 未找到 D:\npm.cmd，请手动执行 npm install。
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
"D:\node.exe" "server\index.js"
echo.
echo 游戏服务器已停止。可以关闭本窗口。
pause
endlocal
