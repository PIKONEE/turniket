# Система учёта посещаемости - PowerShell запуск
# Для запуска: правый клик → "Выполнить с помощью PowerShell"

param(
    [switch]$NoBrowser
)

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Система учёта посещаемости школы" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Проверка PowerShell Execution Policy
if ((Get-ExecutionPolicy) -eq "Restricted") {
    Write-Host "[!] Политика выполнения ограничена" -ForegroundColor Yellow
    Write-Host "    Разрешите выполнение скриптов:" -ForegroundColor Yellow
    Write-Host "    Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser" -ForegroundColor Gray
    Write-Host ""
    $answer = Read-Host "Хотите изменить политику сейчас? (y/N)"
    if ($answer -eq 'y' -or $answer -eq 'Y') {
        Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
        Write-Host "[✓] Политика изменена" -ForegroundColor Green
    } else {
        Write-Host "[!] Используйте start.bat для запуска" -ForegroundColor Red
        exit 1
    }
}

# Проверка Node.js
$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) {
    Write-Host "[!] Node.js не установлен!" -ForegroundColor Red
    Write-Host ""
    Write-Host "1. Скачайте Node.js: https://nodejs.org/" -ForegroundColor White
    Write-Host "2. Установите программу (версия LTS)" -ForegroundColor White
    Write-Host "3. Перезапустите этот скрипт" -ForegroundColor White
    Write-Host ""
    Read-Host "Нажмите Enter для выхода"
    exit 1
}
Write-Host "[✓] Node.js установлен: $($node.Version)" -ForegroundColor Green

# Проверка зависимостей
if (-not (Test-Path "node_modules")) {
    Write-Host "[!] Зависимости не найдены, установка..." -ForegroundColor Yellow
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[!] Ошибка при установке зависимостей" -ForegroundColor Red
        Read-Host "Нажмите Enter для выхода"
        exit 1
    }
    Write-Host "[✓] Зависимости установлены" -ForegroundColor Green
} else {
    Write-Host "[✓] Зависимости уже установлены" -ForegroundColor Green
}

Write-Host ""
Write-Host "Запуск веб-сервера..." -ForegroundColor Cyan
Write-Host ""

# Запуск в фоновом режиме
$process = Start-Process -FilePath "npm" -ArgumentList "run", "dev" -PassThru

# Открыть браузер (если не указан флаг)
if (-not $NoBrowser) {
    Write-Host "Открытие браузера через 3 секунды..." -ForegroundColor Gray
    Start-Sleep -Seconds 3
    Start-Process "http://localhost:3000"
}

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Приложение запущено!" -ForegroundColor Green
Write-Host "  http://localhost:3000" -ForegroundColor White
Write-Host ""
Write-Host "Для остановки: Ctrl+C или закройте окно" -ForegroundColor Gray
Write-Host "========================================" -ForegroundColor Cyan

# Ожидание завершения процесса
$process.WaitForExit()
