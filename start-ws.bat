@echo off
title Dat San BMT 24H - WebSocket Realtime Server
cd /d "%~dp0"
echo Dang khoi dong WebSocket Server tai cong 8089...
node realtime\ws-server.mjs
pause

