import Database from "better-sqlite3";
import path from "path";

const ATTENDANCE_DB = path.join("D:\\Туриникеты\\Server", "iVMS-4200.Attendance.S\\maintain\\Attendance.benchmark");

console.log("Проверка структуры таблицы AttendanceDetail...");

const attendanceDb = new Database(ATTENDANCE_DB, { readonly: true });

try {
  // Получаем структуру таблицы
  const pragma = attendanceDb.prepare("PRAGMA table_info(AttendanceDetail)").all() as any[];
  console.log("Структура таблицы AttendanceDetail:");
  pragma.forEach(col => {
    const nullable = col.notnull ? "NOT NULL" : "NULL";
    const def = col.dflt_value ? `DEFAULT ${col.dflt_value}` : "";
    console.log(`  ${col.name} ${col.type} ${nullable} ${def}`);
  });
  
  // Если есть данные, смотрим пример
  const existing = attendanceDb.prepare("SELECT * FROM AttendanceDetail LIMIT 1").get() as any;
  if (existing) {
    console.log("\nПример существующей записи:");
    console.log(JSON.stringify(existing, null, 2));
  }
  
} catch (err) {
  console.log(`Ошибка: ${(err as any).message}`);
} finally {
  attendanceDb.close();
}
