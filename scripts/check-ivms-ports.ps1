# Проверка портов для iVMS
Write-Host "=== Проверка портов для подключения iVMS ===" -ForegroundColor Cyan

# Проверяем основные порты SQL Server
$ports = @(1433, 1434, 1435)

foreach ($port in $ports) {
    Write-Host "`nПроверка порта $port:" -ForegroundColor Yellow
    
    # Проверяем слушается ли порт
    $listening = netstat -an | Select-String ":$port " | Select-String "LISTENING"
    if ($listening) {
        Write-Host "  ✓ Порт $port прослушивается" -ForegroundColor Green
        
        # Проверяем можно ли подключиться
        try {
            $tcpClient = New-Object System.Net.Sockets.TcpClient
            $tcpClient.Connect("127.0.0.1", $port)
            $tcpClient.Close()
            Write-Host "  ✓ Подключение к порту $port успешно" -ForegroundColor Green
        } catch {
            Write-Host "  ✗ Не удалось подключиться к порту $port: $($_.Exception.Message)" -ForegroundColor Red
        }
    } else {
        Write-Host "  ✗ Порт $port не прослушивается" -ForegroundColor Red
    }
}

# Проверяем SQL Server Browser
Write-Host "`nПроверка SQL Server Browser:" -ForegroundColor Yellow
$browser = Get-Service -Name "SQLBrowser" -ErrorAction SilentlyContinue
if ($browser) {
    Write-Host "  Статус: $($browser.Status)" -ForegroundColor $(if ($browser.Status -eq "Running") {"Green"} else {"Red"})
} else {
    Write-Host "  ✗ SQL Server Browser не найден" -ForegroundColor Red
}

# Рекомендации
Write-Host "`n=== РЕКОМЕНДАЦИИ ДЛЯ iVMS ===" -ForegroundColor Cyan
Write-Host "1. Используйте IP-адрес: 127.0.0.1 (НЕ localhost)" -ForegroundColor White
Write-Host "2. Убедитесь что SQL Server Browser запущен" -ForegroundColor White
Write-Host "3. Настройте Windows Firewall (запустите setup-firewall.ps1 от имени администратора)" -ForegroundColor White
Write-Host "4. Проверьте что антивирус не блокирует порт 1433" -ForegroundColor White
