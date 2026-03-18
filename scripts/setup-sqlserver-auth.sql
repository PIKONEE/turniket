-- 1. Включаем SQL Server Authentication (Mixed Mode)
EXEC xp_instance_regwrite N'HKEY_LOCAL_MACHINE', 
    N'Software\Microsoft\MSSQLServer\MSSQLServer', 
    N'LoginMode', REG_DWORD, 2;
GO

-- 2. Создаём логин для iVMS
IF NOT EXISTS (SELECT * FROM sys.server_principals WHERE name = 'ivms_user')
BEGIN
    CREATE LOGIN ivms_user WITH PASSWORD = 'Ivms2024!';
END
GO

-- 3. Даём права на базу данных
USE ivms_attendance;
GO

IF NOT EXISTS (SELECT * FROM sys.database_principals WHERE name = 'ivms_user')
BEGIN
    CREATE USER ivms_user FOR LOGIN ivms_user;
END
GO

-- Даём права на чтение и запись
ALTER ROLE db_datareader ADD MEMBER ivms_user;
ALTER ROLE db_datawriter ADD MEMBER ivms_user;
GO

PRINT 'SQL Authentication enabled. Login ivms_user created.';
PRINT 'IMPORTANT: Restart SQL Server service for mixed mode to take effect!';
GO
