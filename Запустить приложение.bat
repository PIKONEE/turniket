@echo off
chcp 1251 >nul
title Система учёта посещаемости
color 0A

cls
echo.
echo ╔══════════════════════════════════════╗
echo ║  Система учёта посещаемости школы     ║
echo ╚══════════════════════════════════════╝
echo.

echo Проверка Node.js...
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo.
    echo [!] Node.js не установлен!
    echo.
    echo 1. Скачайте Node.js: https://nodejs.org/
    echo 2. Установите программу (версия LTS рекомендуется)
    echo 3. Перезапустите этот файл
    echo.
    pause
    exit /b 1
)

echo ✓ Node.js установлен
echo.

if not exist node_modules (
    echo [!] Зависимости не найдены, установка...
    echo.
    call npm install
    if %errorlevel% neq 0 (
        echo.
        echo [!] Ошибка при установке зависимостей
        pause
        exit /b 1
    )
    echo.
    echo ✓ Зависимости установлены
    echo.
) else (
    echo ✓ Зависимости уже установлены
    echo.
)

echo Запуск веб-сервера...
echo.
echo ┌─────────────────────────────────────┐
echo │  Откройте в браузере:               │
echo │  http://localhost:3000              │
echo │                                     │
echo │  Для остановки: Ctrl+C             │
echo └─────────────────────────────────────┘
echo.

call npm run dev
