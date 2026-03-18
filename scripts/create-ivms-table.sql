-- Создание таблицы для iVMS Third Party Database
USE ivms_attendance;
GO

-- Удаляем старую таблицу если есть
DROP TABLE IF EXISTS attendance_records;
GO

-- Создаем таблицу с полями которые ожидает iVMS
CREATE TABLE attendance_records (
    id INT IDENTITY(1,1) PRIMARY KEY,
    auth_datetime DATETIME2 NULL,
    auth_date DATE NULL,
    auth_time TIME NULL,
    direction NVARCHAR(50) NULL,
    device_name NVARCHAR(255) NULL,
    device_serial NVARCHAR(255) NULL,
    person_name NVARCHAR(255) NULL,
    card_no NVARCHAR(50) NULL,
    created_at DATETIME2 DEFAULT GETDATE()
);
GO

-- Создаем индексы для производительности
CREATE INDEX IX_attendance_records_datetime ON attendance_records(auth_datetime);
CREATE INDEX IX_attendance_records_person ON attendance_records(person_name);
CREATE INDEX IX_attendance_records_card ON attendance_records(card_no);
GO

-- Вставляем тестовую запись
INSERT INTO attendance_records (
    auth_datetime, auth_date, auth_time, direction, device_name, device_serial, person_name, card_no
) VALUES (
    GETDATE(), CAST(GETDATE() AS DATE), CAST(GETDATE() AS TIME), 'Enter', 'Test Device', 'TEST001', 'Test User', '12345678'
);
GO

-- Проверяем что таблица создана
SELECT 
    COUNT(*) AS RecordCount,
    MIN(auth_datetime) AS FirstRecord,
    MAX(auth_datetime) AS LastRecord
FROM attendance_records;
GO

PRINT 'iVMS table created with test data!';
