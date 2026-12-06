@echo off
chcp 65001 >nul
title 优菈陪伴聊天服务 (llama.cpp 9931)

rem 可用环境变量 WHALE_LLAMA_SERVER / WHALE_LLAMA_MODEL 覆盖,否则在本脚本旁边找
set "SERVER=%WHALE_LLAMA_SERVER%"
if not exist "%SERVER%" set "SERVER=%~dp0llama\llama-server.exe"
if not exist "%SERVER%" for /f "delims=" %%i in ('where llama-server 2^>nul') do set "SERVER=%%i"

set "MODEL=%WHALE_LLAMA_MODEL%"
if not exist "%MODEL%" set "MODEL=%~dp0models\deepseek-r1-distill-qwen-1.5b-q4_k_s.gguf"
set "PORT=9931"

echo ============================================================
echo   优菈陪伴聊天服务
echo   模型: deepseek-r1-distill-qwen-1.5b-q4_k_s.gguf
echo   端口: %PORT%
echo   保持此窗口开着,关掉服务就停了
echo ============================================================
echo.

if not exist "%SERVER%" (
  echo [错误] 找不到 llama-server.exe:%SERVER%
  pause
  exit /b 1
)
if not exist "%MODEL%" (
  echo [错误] 找不到模型文件:%MODEL%
  pause
  exit /b 1
)

echo 正在启动服务,首次加载模型需要几十秒...
echo 看到 "server is listening" 就说明启动成功,可以去聊天了
echo.

"%SERVER%" ^
  -m "%MODEL%" ^
  --port %PORT% ^
  --host 127.0.0.1 ^
  -c 4096 ^
  --no-ui

echo.
echo [服务已退出]
pause
