@echo off
title Servidor de Blog Personal (Estilo Blogspot)
echo ========================================================
echo   Iniciando tu blog personal (Estilo Blogspot Ethereal)
echo ========================================================
echo.
echo Vista Principal: http://localhost:3000/
echo Editor de Entradas: http://localhost:3000/editor
echo Panel de Entradas: http://localhost:3000/admin
echo.
echo Presiona Ctrl+C en cualquier momento para detener el servidor.
echo.
start http://localhost:3000/
node server.js
pause
