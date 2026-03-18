import Database from "better-sqlite3";
import path from "path";

const DB_PATH = path.join(process.cwd(), "data", "school.db");

console.log("Проверка нашей базы данных...");

try {
  const db = new Database(DB_PATH);
  
  // Проверяем таблицы
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all() as any[];
  console.log("Таблицы в нашей БД:");
  tables.forEach(t => console.log(`  - ${t.name}`));
  
  // Проверяем классы
  console.log("\nКлассы:");
  const classes = db.prepare("SELECT * FROM classes").all() as any[];
  if (classes.length === 0) {
    console.log("  (пусто)");
  } else {
    classes.forEach(c => {
      console.log(`  - ${c.id}: ${c.name} (${c.grade} класс)`);
    });
  }
  
  // Проверяем пользователей
  console.log("\nПользователи:");
  const users = db.prepare("SELECT id, name, type, class_id FROM users LIMIT 10").all() as any[];
  if (users.length === 0) {
    console.log("  (пусто)");
  } else {
    users.forEach(u => {
      console.log(`  - ${u.name} (${u.type}) ${u.class_id ? `-> класс ${u.class_id}` : ''}`);
    });
  }
  
  // Проверяем запрос из API
  console.log("\nТест запроса из API /api/classes:");
  try {
    const apiClasses = db.prepare(`
      SELECT c.*, COUNT(u.id) as student_count
      FROM classes c LEFT JOIN users u ON u.class_id=c.id AND u.type='student'
      GROUP BY c.id ORDER BY c.grade, c.section
    `).all() as any[];
    
    console.log(`Результат: ${apiClasses.length} записей`);
    apiClasses.forEach(c => {
      console.log(`  - ${c.name}: ${c.student_count} учеников`);
    });
  } catch (err) {
    console.log(`Ошибка в запросе: ${(err as any).message}`);
  }
  
  db.close();
  
} catch (err) {
  console.log(`Ошибка открытия БД: ${(err as any).message}`);
  console.log(`Путь: ${DB_PATH}`);
}
