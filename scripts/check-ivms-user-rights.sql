-- Проверяем права пользователя ivms_user
USE master;
GO

-- Показываем информацию о логине
SELECT 
    name AS LoginName,
    type_desc AS LoginType,
    is_disabled AS IsDisabled,
    create_date AS CreateDate,
    modify_date AS ModifyDate
FROM sys.server_principals
WHERE name = 'ivms_user';
GO

-- Показываем серверные роли
SELECT 
    sp.name AS LoginName,
    sr.name AS ServerRole
FROM sys.server_role_members srm
JOIN sys.server_principals sp ON srm.member_principal_id = sp.principal_id
JOIN sys.server_principals sr ON srm.role_principal_id = sr.principal_id
WHERE sp.name = 'ivms_user';
GO

-- Проверяем права на базу данных
USE ivms_attendance;
GO

SELECT 
    dp.name AS UserName,
    dp.type_desc AS UserType,
    dp.is_disabled AS IsDisabled
FROM sys.database_principals dp
WHERE dp.name = 'ivms_user';
GO

-- Показываем роли в базе данных
SELECT 
    dp.name AS UserName,
    drole.name AS DatabaseRole
FROM sys.database_role_members drm
JOIN sys.database_principals dp ON drm.member_principal_id = dp.principal_id
JOIN sys.database_principals drole ON drm.role_principal_id = drole.principal_id
WHERE dp.name = 'ivms_user';
GO

-- Показываем явные права
SELECT 
    dp.name AS UserName,
    p.permission_name AS Permission,
    p.state_desc AS State
FROM sys.database_permissions p
JOIN sys.database_principals dp ON p.grantee_principal_id = dp.principal_id
WHERE dp.name = 'ivms_user';
GO

PRINT 'User rights check completed!';
