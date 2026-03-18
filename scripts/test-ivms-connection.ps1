# Тест подключения для iVMS
Write-Host "=== Тест подключения SQL Server для iVMS ===" -ForegroundColor Cyan

# 1. Проверка службы SQL Server
Write-Host "`n1. Проверка службы SQL Server:" -ForegroundColor Yellow
$sqlService = Get-Service -Name "MSSQL`$SQLEXPRESS" -ErrorAction SilentlyContinue
if ($sqlService) {
    Write-Host "   Служба: $($sqlService.Status)" -ForegroundColor Green
} else {
    Write-Host "   ОШИБКА: Служба не найдена!" -ForegroundColor Red
    exit 1
}

# 2. Проверка SQL Server Browser
Write-Host "`n2. Проверка SQL Server Browser:" -ForegroundColor Yellow
$browserService = Get-Service -Name "SQLBrowser" -ErrorAction SilentlyContinue
if ($browserService) {
    Write-Host "   Статус: $($browserService.Status)" -ForegroundColor $(if ($browserService.Status -eq "Running") {"Green"} else {"Yellow"})
    if ($browserService.Status -ne "Running") {
        Write-Host "   Запускаем SQL Server Browser..." -ForegroundColor Yellow
        Start-Service -Name "SQLBrowser" -ErrorAction SilentlyContinue
    }
} else {
    Write-Host "   ВНИМАНИЕ: SQL Server Browser не установлен" -ForegroundColor Yellow
}

# 3. Проверка порта 1433
Write-Host "`n3. Проверка прослушивания порта 1433:" -ForegroundColor Yellow
$port = netstat -an | Select-String "1433" | Select-String "LISTENING"
if ($port) {
    Write-Host "   ✓ Порт 1433 открыт" -ForegroundColor Green
} else {
    Write-Host "   ✗ Порт 1433 не прослушивается!" -ForegroundColor Red
}

# 4. Проверка подключения через ADO.NET (так же как iVMS)
Write-Host "`n4. Тест подключения через ADO.NET (метод iVMS):" -ForegroundColor Yellow

$testConnections = @(
    @{Host="127.0.0.1"; Name="127.0.0.1 (рекомендуется для iVMS)"},
    @{Host="localhost"; Name="localhost"},
    @{Host="(local)"; Name="(local)"}
)

foreach ($test in $testConnections) {
    $connString = "Server=$($test.Host),1433;Database=ivms_attendance;User Id=ivms_user;Password=Ivms2024!;TrustServerCertificate=True;Encrypt=False;"
    
    try {
        $conn = New-Object System.Data.SqlClient.SqlConnection($connString)
        $conn.Open()
        
        $cmd = $conn.CreateCommand()
        $cmd.CommandText = "SELECT COUNT(*) FROM attendance_records"
        $count = $cmd.ExecuteScalar()
        
        $conn.Close()
        
        Write-Host "   ✓ $($test.Name): Подключение успешно! Записей: $count" -ForegroundColor Green
    } catch {
        Write-Host "   ✗ $($test.Name): $($_.Exception.Message)" -ForegroundColor Red
    }
}

# 5. Рекомендации для iVMS
Write-Host "`n=== НАСТРОЙКИ ДЛЯ iVMS ===" -ForegroundColor Cyan
Write-Host "Database Type:       SQL Server" -ForegroundColor White
Write-Host "Server IP Address:   127.0.0.1" -ForegroundColor Green
Write-Host "Port:                1433" -ForegroundColor White
Write-Host "Database Name:       ivms_attendance" -ForegroundColor White
Write-Host "User Name:           ivms_user" -ForegroundColor White
Write-Host "User Password:       Ivms2024!" -ForegroundColor White
Write-Host "Table Name:          attendance_records" -ForegroundColor White

Write-Host "`nВАЖНО: Используйте 127.0.0.1, НЕ localhost!" -ForegroundColor Yellow
