-- Включаем удаленные подключения
EXEC sp_configure 'remote access', 1;
GO
RECONFIGURE;
GO

-- Проверяем настройки TCP/IP
EXEC sp_configure 'show advanced options', 1;
RECONFIGURE;
GO

-- Включаем удаленные подключения
EXEC sp_configure 'remote access', 1;
RECONFIGURE;
GO

-- Проверяем что логин работает
USE ivms_attendance;
GO

SELECT 
    name AS LoginName,
    type_desc AS LoginType,
    is_disabled AS IsDisabled
FROM sys.server_principals
WHERE name = 'ivms_user';
GO

-- Проверяем права
SELECT 
    dp.name AS UserName,
    drm.role_principal_id,
    drole.name AS RoleName
FROM sys.database_principals dp
LEFT JOIN sys.database_role_members drm ON dp.principal_id = drm.member_principal_id
LEFT JOIN sys.database_principals drole ON drm.role_principal_id = drole.principal_id
WHERE dp.name = 'ivms_user';
GO

PRINT 'Remote connections configured!';
