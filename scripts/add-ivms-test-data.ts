import Database from "better-sqlite3";
import path from "path";

// Пути к iVMS базам данных
const IVMS_PATH = "D:\\Туриникеты\\Server";
const PERSONAL_DB = path.join(IVMS_PATH, "iVMS-4200.PersonalManagement.S\\maintain\\PersonalManagement.benchmark");
const ATTENDANCE_DB = path.join(IVMS_PATH, "iVMS-4200.Attendance.S\\maintain\\Attendance.benchmark");

console.log("Добавление тестовых данных в iVMS базы данных...");

// 1. Добавляем тестовых сотрудников в PersonalManagement
console.log("\n1. Добавление сотрудников...");
const personalDb = new Database(PERSONAL_DB);

// Проверяем существующие данные
const existingPersonnel = personalDb.prepare("SELECT COUNT(*) as count FROM PersonnelBasic").get() as any;
console.log(`Текущее количество сотрудников: ${existingPersonnel.count}`);

// Добавляем организацию (класс) если нет
const orgExists = personalDb.prepare("SELECT COUNT(*) as count FROM Organization WHERE OrgName LIKE '11%'").get() as any;
if (orgExists.count === 0) {
  console.log("Создание организации 11А класс...");
  personalDb.prepare(`
    INSERT INTO Organization (OrgGUID, OrgParentGUID, OrgName, OrgLevel, OrgIndex)
    VALUES ('org-11a-guid', 'root-guid', '11А', 3, 11)
  `).run();
}

// Добавляем тестовых учеников
const testStudents = [
  {
    guid: "student-001-guid",
    orgGuid: "org-11a-guid",
    name: "Иванов Иван Иванович",
    sn: "STU001",
    phone: "+7(900)123-45-67",
    email: "ivanov.ii@school.ru"
  },
  {
    guid: "student-002-guid", 
    orgGuid: "org-11a-guid",
    name: "Петрова Мария Сергеевна",
    sn: "STU002",
    phone: "+7(900)234-56-78",
    email: "petrova.ms@school.ru"
  },
  {
    guid: "student-003-guid",
    orgGuid: "org-11a-guid", 
    name: "Сидоров Алексей Дмитриевич",
    sn: "STU003",
    phone: "+7(900)345-67-89",
    email: "sidorov.ad@school.ru"
  }
];

// Добавляем учителя
const testTeacher = {
  guid: "teacher-001-guid",
  orgGuid: "root-guid",
  name: "Коваленко Елена Викторовна",
  sn: "TCH001", 
  phone: "+7(900)456-78-90",
  email: "kovalenko.ev@school.ru"
};

// Вставляем сотрудников
for (const student of testStudents) {
  const exists = personalDb.prepare("SELECT COUNT(*) as count FROM PersonnelBasic WHERE PersonnelGUID = ?").get(student.guid) as any;
  if (exists.count === 0) {
    personalDb.prepare(`
      INSERT INTO PersonnelBasic (PersonnelGUID, OrgGUID, Name, Gender, SN, Phone, Email, EffectiveTime, ExpireTime)
      VALUES (?, ?, ?, 1, ?, ?, ?, '2024-09-01', '2025-06-30')
    `).run(student.guid, student.orgGuid, student.name, student.sn, student.phone, student.email);
    console.log(`✓ Добавлен ученик: ${student.name}`);
  }
}

// Добавляем учителя
const teacherExists = personalDb.prepare("SELECT COUNT(*) as count FROM PersonnelBasic WHERE PersonnelGUID = ?").get(testTeacher.guid) as any;
if (teacherExists.count === 0) {
  personalDb.prepare(`
    INSERT INTO PersonnelBasic (PersonnelGUID, OrgGUID, Name, Gender, SN, Phone, Email, EffectiveTime, ExpireTime)
    VALUES (?, ?, ?, 2, ?, ?, ?, '2024-09-01', '2025-06-30')
  `).run(testTeacher.guid, testTeacher.orgGuid, testTeacher.name, testTeacher.sn, testTeacher.phone, testTeacher.email);
  console.log(`✓ Добавлен учитель: ${testTeacher.name}`);
}

// Добавляем карты доступа
console.log("\n2. Добавление карт доступа...");
const cards = [
  { guid: "student-001-guid", cardNo: "1001" },
  { guid: "student-002-guid", cardNo: "1002" },
  { guid: "student-003-guid", cardNo: "1003" },
  { guid: "teacher-001-guid", cardNo: "2001" }
];

for (const card of cards) {
  const exists = personalDb.prepare("SELECT COUNT(*) as count FROM Card WHERE PersonnelGUID = ?").get(card.guid) as any;
  if (exists.count === 0) {
    personalDb.prepare(`
      INSERT INTO Card (PersonnelGUID, CardNo, CardType)
      VALUES (?, ?, 0)
    `).run(card.guid, card.cardNo);
    console.log(`✓ Добавлена карта: ${card.cardNo}`);
  }
}

personalDb.close();

// 3. Добавляем записи проходов в Attendance
console.log("\n3. Добавление записей проходов...");
const attendanceDb = new Database(ATTENDANCE_DB);

// Добавляем контрольную точку (турникет)
const checkpointExists = attendanceDb.prepare("SELECT COUNT(*) as count FROM Checkpoint").get() as any;
if (checkpointExists.count === 0) {
  attendanceDb.prepare(`
    INSERT INTO Checkpoint (CheckPointID, CheckPointName, CheckPointType)
    VALUES ('gate-main', 'Главный вход', 0)
  `).run();
  console.log("✓ Добавлена контрольная точка: Главный вход");
}

// Текущая дата для тестовых записей
const today = new Date().toISOString().slice(0, 10);
const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

// Добавляем записи проходов для сегодняшнего дня
const attendanceRecords = [
  // Ученики - утренний вход
  { personnelId: "student-001-guid", date: today, time: "08:05:00", direction: "in" },
  { personnelId: "student-002-guid", date: today, time: "08:02:00", direction: "in" },
  { personnelId: "student-003-guid", date: today, time: "08:15:00", direction: "in" }, // опоздание
  
  // Учитель - приходит раньше
  { personnelId: "teacher-001-guid", date: today, time: "07:45:00", direction: "in" },
  
  // Ученики - обеденный выход (если есть)
  { personnelId: "student-001-guid", date: today, time: "12:30:00", direction: "out" },
  { personnelId: "student-002-guid", date: today, time: "12:35:00", direction: "out" },
  
  // Ученики - возвращение с обеда
  { personnelId: "student-001-guid", date: today, time: "13:30:00", direction: "in" },
  { personnelId: "student-002-guid", date: today, time: "13:25:00", direction: "in" },
  
  // Учитель - уходит позже
  { personnelId: "teacher-001-guid", date: today, time: "17:15:00", direction: "out" },
  
  // Вчерашние данные для истории
  { personnelId: "student-001-guid", date: yesterday, time: "08:03:00", direction: "in" },
  { personnelId: "student-001-guid", date: yesterday, time: "14:10:00", direction: "out" },
  { personnelId: "teacher-001-guid", date: yesterday, time: "07:50:00", direction: "in" },
  { personnelId: "teacher-001-guid", date: yesterday, time: "17:05:00", direction: "out" }
];

for (const record of attendanceRecords) {
  const recordId = `rec-${record.personnelId}-${record.date}-${record.time.replace(/:/g, '')}`;
  
  // Проверяем, существует ли запись
  const exists = attendanceDb.prepare("SELECT COUNT(*) as count FROM OriginalRecord WHERE OriginalRecordID = ?").get(recordId) as any;
  if (exists.count === 0) {
    attendanceDb.prepare(`
      INSERT INTO OriginalRecord (OriginalRecordID, PersonnelID, OccurDate, OccurTime, ShiftType, CheckPointID, AuthenticationType)
      VALUES (?, ?, ?, ?, -1, 'gate-main', 0)
    `).run(recordId, record.personnelId, record.date, record.time);
    
    // Добавляем в TempOriginalRecord для информации о направлении
    const tempId = `temp-${record.personnelId}-${record.date}-${record.time.replace(/:/g, '')}`;
    const occurDateTime = new Date(`${record.date} ${record.time}`).getTime();
    const directionValue = record.direction === "in" ? 0 : 1;
    
    attendanceDb.prepare(`
      INSERT INTO TempOriginalRecord (RecordID, JobNumber, PersonnelID, OccurDateTime, Direction, DeviceName, DeviceSn, PersonName, CardNo)
      VALUES (?, ?, ?, ?, ?, 'Main Gate', 'GATE001', 
        (SELECT Name FROM PersonnelBasic WHERE PersonnelGUID = ? LIMIT 1),
        (SELECT CardNo FROM Card WHERE PersonnelGUID = ? LIMIT 1))
    `).run(tempId, record.personnelId, record.personnelId, occurDateTime, directionValue, record.personnelId, record.personnelId);
    
    console.log(`✓ Добавлен проход: ${record.personnelId} - ${record.date} ${record.time} (${record.direction})`);
  }
}

// Добавляем рассчитанные детали посещаемости
console.log("\n4. Добавление деталей посещаемости...");
const attendanceDetails = [
  {
    personnelId: "student-001-guid",
    date: today,
    checkIn: "08:05:00",
    checkOut: null, // еще не ушел
    lateMinutes: 5,
    earlyLeaveMinutes: 0,
    status: "present"
  },
  {
    personnelId: "student-002-guid", 
    date: today,
    checkIn: "08:02:00",
    checkOut: null,
    lateMinutes: 2,
    earlyLeaveMinutes: 0,
    status: "present"
  },
  {
    personnelId: "student-003-guid",
    date: today,
    checkIn: "08:15:00", 
    checkOut: null,
    lateMinutes: 15,
    earlyLeaveMinutes: 0,
    status: "late"
  },
  {
    personnelId: "teacher-001-guid",
    date: today,
    checkIn: "07:45:00",
    checkOut: null,
    lateMinutes: 0,
    earlyLeaveMinutes: 0,
    status: "present"
  }
];

for (const detail of attendanceDetails) {
  const exists = attendanceDb.prepare("SELECT COUNT(*) as count FROM AttendanceDetail WHERE PersonnelID = ? AND AttendanceDate = ?").get(detail.personnelId, detail.date) as any;
  if (exists.count === 0) {
    attendanceDb.prepare(`
      INSERT INTO AttendanceDetail (PersonnelID, AttendanceDate, StartWorkStatus, EndWorkStatus, 
                                  CheckInTime, CheckOutTime, LateDuration, EarlyDuration,
                                  AttendanceDuration, AbsenceDuration, IsHoliday, IsWeekend)
      VALUES (?, ?, 0, 0, ?, ?, ?, ?, 480, 0, 0, 0)
    `).run(detail.personnelId, detail.date, detail.checkIn, detail.checkOut, detail.lateMinutes, detail.earlyLeaveMinutes);
    console.log(`✓ Добавлена детализация посещаемости: ${detail.personnelId} - ${detail.date}`);
  }
}

attendanceDb.close();

console.log("\n✅ Тестовые данные успешно добавлены в iVMS базы!");
console.log("\n📊 Добавлено:");
console.log(`- Организация: 11А класс`);
console.log(`- Ученики: ${testStudents.length} человек`);
console.log(`- Учителя: 1 человек`);
console.log(`- Карт доступа: ${cards.length} штук`);
console.log(`- Записей проходов: ${attendanceRecords.length} штук`);
console.log(`- Деталей посещаемости: ${attendanceDetails.length} штук`);

console.log("\n🔄 Теперь запустите синхронизацию в приложении:");
console.log("1. Откройте http://localhost:3000/settings");
console.log("2. Нажмите 'Синхронизировать сейчас'");
console.log("3. Проверьте дашборд и страницы пользователей");
