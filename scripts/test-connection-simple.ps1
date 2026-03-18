# Simple connection test for iVMS
Write-Host "Testing SQL Server connection for iVMS..." -ForegroundColor Cyan

# Test 1: Basic TCP connection
Write-Host "1. Testing TCP connection to 127.0.0.1:1433..." -ForegroundColor Yellow
try {
    $client = New-Object System.Net.Sockets.TcpClient
    $client.Connect("127.0.0.1", 1433)
    Write-Host "   SUCCESS: TCP connection works!" -ForegroundColor Green
    $client.Close()
} catch {
    Write-Host "   FAILED: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 2: SQL Server connection
Write-Host "2. Testing SQL Server connection..." -ForegroundColor Yellow
try {
    $conn = New-Object System.Data.SqlClient.SqlConnection
    $conn.ConnectionString = "Server=127.0.0.1,1433;Database=ivms_attendance;User Id=ivms_user;Password=Ivms2024!;TrustServerCertificate=True;Encrypt=False;"
    $conn.Open()
    Write-Host "   SUCCESS: SQL Server connection works!" -ForegroundColor Green
    
    # Test query
    $cmd = $conn.CreateCommand()
    $cmd.CommandText = "SELECT COUNT(*) FROM attendance_records"
    $count = $cmd.ExecuteScalar()
    Write-Host "   Records in table: $count" -ForegroundColor Green
    
    $conn.Close()
} catch {
    Write-Host "   FAILED: $($_.Exception.Message)" -ForegroundColor Red
}

Write-Host "Done." -ForegroundColor White
