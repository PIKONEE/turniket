@echo off
title Система учёта посещаемости
echo.
echo ========================================
echo   Система учёта посещаемости школы
echo ========================================
echo.
echo Проверка Node.js...
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ОШИБКА] Node.js не установлен!
    echo.
    echo Пожалуйста, установите Node.js с сайта:
    echo https://nodejs.org/
    echo.
    echo После установки перезапустите этот файл.
    pause
    exit /b 1
)

echo Node.js найден
echo.

echo Проверка зависимостей...
if not exist node_modules (
    echo Установка зависимостей...
    call npm install
    if %errorlevel% neq 0 (
        echo [ОШИБКА] Не удалось установить зависимости
        pause
        exit /b 1
    )
    echo.
)

echo Запуск приложения...
echo.
echo Откройте в браузере: http://localhost:3000
echo.
echo Для остановки нажмите Ctrl+C или закройте это окно
echo.

call npm run dev
