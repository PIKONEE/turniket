import Database from "better-sqlite3";
import path from "path";

const IVMS_PATH = "D:\\Туриникеты\\Server";
const PERSONAL_DB = path.join(IVMS_PATH, "iVMS-4200.PersonalManagement.S\\maintain\\PersonalManagement.benchmark");
const ATTENDANCE_DB = path.join(IVMS_PATH, "iVMS-4200.Attendance.S\\maintain\\Attendance.benchmark");

console.log("Проверка структуры iVMS баз данных...\n");

// Проверяем PersonalManagement
console.log("=== PersonalManagement.benchmark ===");
try {
  const personalDb = new Database(PERSONAL_DB, { readonly: true });
  
  const tables = personalDb.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all() as any[];
  console.log("Таблицы:");
  tables.forEach(t => console.log(`  - ${t.name}`));
  
  // Проверяем основные таблицы
  const mainTables = ['PersonnelBasic', 'Organization', 'Card'];
  console.log("\nПроверка основных таблиц:");
  mainTables.forEach(tableName => {
    try {
      const count = personalDb.prepare(`SELECT COUNT(*) as count FROM ${tableName}`).get() as any;
      console.log(`  ✓ ${tableName}: ${count.count} записей`);
      
      if (tableName === 'PersonnelBasic' && count.count > 0) {
        const sample = personalDb.prepare(`SELECT * FROM ${tableName} LIMIT 3`).all() as any[];
        console.log("    Пример данных:");
        sample.forEach(row => {
          console.log(`      ${JSON.stringify(row, null, 6).replace(/\n/g, '\n      ')}`);
        });
      }
    } catch (err) {
      console.log(`  ❌ ${tableName}: ошибка - ${(err as any).message}`);
    }
  });
  
  personalDb.close();
} catch (err) {
  console.log(`❌ Ошибка открытия PersonalManagement: ${(err as any).message}`);
}

console.log("\n=== Attendance.benchmark ===");
try {
  const attendanceDb = new Database(ATTENDANCE_DB, { readonly: true });
  
  const tables = attendanceDb.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all() as any[];
  console.log("Таблицы:");
  tables.forEach(t => console.log(`  - ${t.name}`));
  
  // Проверяем основные таблицы
  const mainTables = ['OriginalRecord', 'TempOriginalRecord', 'AttendanceDetail', 'Checkpoint'];
  console.log("\nПроверка основных таблиц:");
  mainTables.forEach(tableName => {
    try {
      const count = attendanceDb.prepare(`SELECT COUNT(*) as count FROM ${tableName}`).get() as any;
      console.log(`  ✓ ${tableName}: ${count.count} записей`);
      
      if ((tableName === 'OriginalRecord' || tableName === 'TempOriginalRecord') && count.count > 0) {
        const sample = attendanceDb.prepare(`SELECT * FROM ${tableName} LIMIT 2`).all() as any[];
        console.log("    Пример данных:");
        sample.forEach(row => {
          console.log(`      ${JSON.stringify(row, null, 6).replace(/\n/g, '\n      ')}`);
        });
      }
    } catch (err) {
      console.log(`  ❌ ${tableName}: ошибка - ${(err as any).message}`);
    }
  });
  
  attendanceDb.close();
} catch (err) {
  console.log(`❌ Ошибка открытия Attendance: ${(err as any).message}`);
}

console.log("\n✅ Проверка завершена");
