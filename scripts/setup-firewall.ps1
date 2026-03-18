# Настройка Windows Firewall для SQL Server
Write-Host "Настройка Windows Firewall для SQL Server..." -ForegroundColor Cyan

# Проверяем права администратора
if (-NOT ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole] "Administrator")) {
    Write-Host "ОШИБКА: Запустите этот скрипт от имени администратора!" -ForegroundColor Red
    pause
    exit 1
}

# Удаляем старые правила (если есть)
Write-Host "Удаление старых правил..." -ForegroundColor Yellow
Remove-NetFirewallRule -DisplayName "SQL Server" -ErrorAction SilentlyContinue
Remove-NetFirewallRule -DisplayName "SQL Server Browser" -ErrorAction SilentlyContinue

# Создаем правило для SQL Server (порт 1433)
Write-Host "Создание правила для SQL Server (порт 1433)..." -ForegroundColor Yellow
New-NetFirewallRule -DisplayName "SQL Server" -Direction Inbound -Protocol TCP -LocalPort 1433 -Action Allow -Profile Any -Description "Allow SQL Server connections"

# Создаем правило для SQL Server Browser (порт 1434)
Write-Host "Создание правила для SQL Server Browser (порт 1434)..." -ForegroundColor Yellow
New-NetFirewallRule -DisplayName "SQL Server Browser" -Direction Inbound -Protocol UDP -LocalPort 1434 -Action Allow -Profile Any -Description "Allow SQL Server Browser"

# Проверяем созданные правила
Write-Host "`nПроверка созданных правил:" -ForegroundColor Green
Get-NetFirewallRule -DisplayName "SQL Server*" | Select-Object DisplayName, Enabled, Direction, Action, LocalPort, Protocol

Write-Host "`n✅ Windows Firewall настроен для SQL Server!" -ForegroundColor Green
Write-Host "Теперь попробуйте подключиться из iVMS снова." -ForegroundColor White

pause
