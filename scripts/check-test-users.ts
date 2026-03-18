import Database from "better-sqlite3";
import path from "path";

const db = new Database(path.join(process.cwd(), "data", "school.db"));

// Ищем наших тестовых пользователей
const testUsers = db.prepare(`
  SELECT id, name, type, ivms_id, class_id 
  FROM users 
  WHERE name LIKE '%Иванов%' OR name LIKE '%Петрова%' OR name LIKE '%Сидоров%' OR name LIKE '%Коваленко%'
`).all() as any[];

console.log("Тестовые пользователи из iVMS:");
testUsers.forEach(u => {
  console.log(`- ${u.name} (${u.type}) - ivms_id: ${u.ivms_id || 'NULL'} - class: ${u.class_id}`);
});

db.close();
