import Database from "better-sqlite3";
import path from "path";

const ATTENDANCE_DB = path.join("D:\\Туриникеты\\Server", "iVMS-4200.Attendance.S\\maintain\\Attendance.benchmark");

console.log("Добавление записей проходов в Attendance.benchmark...");

const attendanceDb = new Database(ATTENDANCE_DB);

// Текущая дата
const today = new Date().toISOString().slice(0, 10);
const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

// Добавляем записи проходов
const attendanceRecords = [
  // Сегодняшние данные
  { personnelId: "student-001-guid", date: today, time: "08:05:00", direction: "in" },
  { personnelId: "student-002-guid", date: today, time: "08:02:00", direction: "in" },
  { personnelId: "student-003-guid", date: today, time: "08:15:00", direction: "in" }, // опоздание
  { personnelId: "teacher-001-guid", date: today, time: "07:45:00", direction: "in" },
  
  // Обед
  { personnelId: "student-001-guid", date: today, time: "12:30:00", direction: "out" },
  { personnelId: "student-002-guid", date: today, time: "12:35:00", direction: "out" },
  { personnelId: "student-001-guid", date: today, time: "13:30:00", direction: "in" },
  { personnelId: "student-002-guid", date: today, time: "13:25:00", direction: "in" },
  
  // Уход домой
  { personnelId: "teacher-001-guid", date: today, time: "17:15:00", direction: "out" },
  
  // Вчерашние данные
  { personnelId: "student-001-guid", date: yesterday, time: "08:03:00", direction: "in" },
  { personnelId: "student-001-guid", date: yesterday, time: "14:10:00", direction: "out" },
  { personnelId: "teacher-001-guid", date: yesterday, time: "07:50:00", direction: "in" },
  { personnelId: "teacher-001-guid", date: yesterday, time: "17:05:00", direction: "out" }
];

console.log(`Добавление ${attendanceRecords.length} записей проходов...`);

for (const record of attendanceRecords) {
  const recordId = `rec-${record.personnelId}-${record.date}-${record.time.replace(/:/g, '')}`;
  
  // Проверяем, существует ли запись в OriginalRecord
  const exists = attendanceDb.prepare("SELECT COUNT(*) as count FROM OriginalRecord WHERE OriginalRecordID = ?").get(recordId) as any;
  if (exists.count === 0) {
    attendanceDb.prepare(`
      INSERT INTO OriginalRecord (OriginalRecordID, PersonnelID, OccurDate, OccurTime, ShiftType, CheckPointID, AuthenticationType)
      VALUES (?, ?, ?, ?, -1, 'gate-main', 0)
    `).run(recordId, record.personnelId, record.date, record.time);
    
    console.log(`✓ OriginalRecord: ${record.personnelId} - ${record.date} ${record.time}`);
  }
  
  // Добавляем в TempOriginalRecord
  const tempId = `temp-${record.personnelId}-${record.date}-${record.time.replace(/:/g, '')}`;
  const tempExists = attendanceDb.prepare("SELECT COUNT(*) as count FROM TempOriginalRecord WHERE RecordID = ?").get(tempId) as any;
  
  if (tempExists.count === 0) {
    const occurDateTime = new Date(`${record.date} ${record.time}`).getTime();
    const directionValue = record.direction === "in" ? 0 : 1;
    
    // Получаем имя и номер карты из PersonalManagement
    const personalDb = new Database(path.join("D:\\Туриникеты\\Server", "iVMS-4200.PersonalManagement.S\\maintain\\PersonalManagement.benchmark"), { readonly: true });
    
    const personInfo = personalDb.prepare(`
      SELECT p.Name, c.CardNo 
      FROM PersonnelBasic p 
      LEFT JOIN Card c ON p.PersonnelGUID = c.PersonnelGUID 
      WHERE p.PersonnelGUID = ?
    `).get(record.personnelId) as any;
    
    personalDb.close();
    
    if (personInfo) {
      attendanceDb.prepare(`
        INSERT INTO TempOriginalRecord (RecordID, JobNumber, PersonnelID, OccurDateTime, Direction, DeviceName, DeviceSn, PersonName, CardNo)
        VALUES (?, ?, ?, ?, ?, 'Main Gate', 'GATE001', ?, ?)
      `).run(tempId, personInfo.CardNo || record.personnelId, record.personnelId, occurDateTime, directionValue, personInfo.Name, personInfo.CardNo || "UNKNOWN");
      
      console.log(`✓ TempOriginalRecord: ${record.personnelId} - ${record.date} ${record.time} (${record.direction})`);
    }
  }
}

// Добавляем детали посещаемости
console.log("\nДобавление деталей посещаемости...");
const attendanceDetails = [
  {
    personnelId: "student-001-guid",
    date: today,
    checkIn: "08:05:00",
    checkOut: null, // еще не ушел
    lateMinutes: 5,
    earlyLeaveMinutes: 0
  },
  {
    personnelId: "student-002-guid", 
    date: today,
    checkIn: "08:02:00",
    checkOut: null,
    lateMinutes: 2,
    earlyLeaveMinutes: 0
  },
  {
    personnelId: "student-003-guid",
    date: today,
    checkIn: "08:15:00", 
    checkOut: null,
    lateMinutes: 15,
    earlyLeaveMinutes: 0
  },
  {
    personnelId: "teacher-001-guid",
    date: today,
    checkIn: "07:45:00",
    checkOut: null,
    lateMinutes: 0,
    earlyLeaveMinutes: 0
  }
];

for (const detail of attendanceDetails) {
  const exists = attendanceDb.prepare("SELECT COUNT(*) as count FROM AttendanceDetail WHERE PersonnelID = ? AND AttendanceDate = ?").get(detail.personnelId, detail.date) as any;
  if (exists.count === 0) {
    attendanceDb.prepare(`
      INSERT INTO AttendanceDetail (PersonnelID, AttendanceDate, StartWorkStatus, EndWorkStatus, 
                                  CheckInTime, CheckOutTime, LateDuration, EarlyDuration,
                                  AttendanceDuration, AbsenceDuration, IsHoliday, IsWeekend,
                                  Level1Duration, Level2Duration, Level3Duration, 
                                  VacationDuration, WorkDuration, RestDuration, Detail, BreakDetail)
      VALUES (?, ?, 0, 0, ?, ?, ?, ?, 480, 0, 0, 0, 0, 0, 0, 0, 480, 0, '', '')
    `).run(detail.personnelId, detail.date, detail.checkIn, detail.checkOut, detail.lateMinutes, detail.earlyLeaveMinutes);
    
    console.log(`✓ AttendanceDetail: ${detail.personnelId} - ${detail.date} (опоздание: ${detail.lateMinutes}мин)`);
  }
}

attendanceDb.close();

console.log("\n✅ Записи проходов успешно добавлены!");
console.log("\n📊 Статистика:");
console.log(`- Записей проходов: ${attendanceRecords.length}`);
console.log(`- Деталей посещаемости: ${attendanceDetails.length}`);
console.log(`- Даты: ${yesterday}, ${today}`);

console.log("\n🔄 Теперь проверьте синхронизацию в приложении:");
console.log("1. Запустите приложение (npm run dev)");
console.log("2. Откройте http://localhost:3000/settings");
console.log("3. Нажмите 'Синхронизировать сейчас'");
console.log("4. Проверьте дашборд - должны появиться новые данные!");
