import Database from "better-sqlite3";
import path from "path";

const db = new Database(path.join(process.cwd(), "data", "school.db"));

// Проверяем классы
const classes = db.prepare("SELECT * FROM classes").all() as any[];
console.log("🏫 Классы в системе:");
classes.forEach(c => {
  console.log(`  - ${c.name} (${c.grade} класс) - ivms: ${c.ivms_org_guid}`);
});

// Проверяем пользователей
const users = db.prepare("SELECT name, type, ivms_id, class_id FROM users").all() as any[];
console.log("\n👥 Пользователи в системе:");
users.forEach(u => {
  console.log(`  - ${u.name} (${u.type}) - карта: ${u.ivms_id || 'нет'}`);
});

db.close();
