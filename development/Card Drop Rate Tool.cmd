@echo off
title Card Drop Rate Tool
where node.exe >nul 2>&1
if errorlevel 1 (
  echo Node.js is required to open this developer tool.
  pause
  exit /b 1
)
node "%~dp0tools\card-rate-tool\server.mjs" %*
if errorlevel 1 pause
