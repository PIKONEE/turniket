import Database from "better-sqlite3";
import path from "path";

const DB_PATH = path.join(process.cwd(), "data", "school.db");

console.log("Проверка определённых типов пользователей...\n");

try {
  const db = new Database(DB_PATH);
  
  // Получаем всех пользователей с их типами
  const users = db.prepare(`
    SELECT u.name, u.type, c.name as class_name, c.grade
    FROM users u 
    LEFT JOIN classes c ON u.class_id = c.id
    ORDER BY u.type, u.name
  `).all() as any[];
  
  console.log(`Всего пользователей: ${users.length}\n`);
  
  // Группируем по типам
  const students = users.filter(u => u.type === 'student');
  const teachers = users.filter(u => u.type === 'teacher');
  const staff = users.filter(u => u.type === 'staff');
  
  console.log(`🎓 Ученики: ${students.length}`);
  students.slice(0, 5).forEach(s => {
    console.log(`   - ${s.name} (${s.class_name || 'без класса'})`);
  });
  if (students.length > 5) console.log(`   ... и ещё ${students.length - 5} учеников`);
  
  console.log(`\n👨‍🏫 Учителя: ${teachers.length}`);
  teachers.forEach(t => {
    console.log(`   - ${t.name} (${t.class_name || 'без класса'})`);
  });
  
  console.log(`\n👥 Сотрудники: ${staff.length}`);
  staff.slice(0, 3).forEach(s => {
    console.log(`   - ${s.name} (${s.class_name || 'без класса'})`);
  });
  if (staff.length > 3) console.log(`   ... и ещё ${staff.length - 3} сотрудников`);
  
  // Проверяем последних синхронизированных из iVMS
  console.log(`\n🔄 Пользователи из iVMS (с ivms_id):`);
  const ivmsUsers = users.filter(u => u.ivms_id && u.ivms_id !== '');
  ivmsUsers.forEach(u => {
    console.log(`   - ${u.name} (${u.type}) - карта: ${u.ivms_id}`);
  });
  
  db.close();
  
} catch (err) {
  console.log(`Ошибка: ${(err as any).message}`);
}
