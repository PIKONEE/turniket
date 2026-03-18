-- 1. Создаём базу данных для iVMS
IF NOT EXISTS (SELECT * FROM sys.databases WHERE name = 'ivms_attendance')
BEGIN
    CREATE DATABASE ivms_attendance;
END
GO

USE ivms_attendance;
GO

-- 2. Создаём таблицу для записей проходов (iVMS Third Party Database)
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'attendance_records')
BEGIN
    CREATE TABLE attendance_records (
        id INT IDENTITY(1,1) PRIMARY KEY,
        auth_datetime DATETIME2,
        auth_date DATE,
        auth_time TIME,
        direction NVARCHAR(10),
        device_name NVARCHAR(255),
        device_serial NVARCHAR(255),
        person_name NVARCHAR(255),
        card_no NVARCHAR(50),
        created_at DATETIME2 DEFAULT GETDATE()
    );
END
GO

-- 3. Создаём индексы для быстрого поиска
CREATE INDEX IX_attendance_records_datetime ON attendance_records(auth_datetime);
CREATE INDEX IX_attendance_records_person ON attendance_records(person_name);
CREATE INDEX IX_attendance_records_card ON attendance_records(card_no);
GO

PRINT 'Database and table created successfully!';
GO
