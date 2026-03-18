import Database from "better-sqlite3";
import path from "path";

const DB_PATH = path.join(process.cwd(), "data", "school.db");

console.log("Проверка пользователей из iVMS...\n");

try {
  const db = new Database(DB_PATH);
  
  // Получаем пользователей с ivms_id (из синхронизации)
  const ivmsUsers = db.prepare(`
    SELECT u.id, u.name, u.type, u.ivms_id, u.phone, u.email, 
           c.name as class_name, c.grade, c.ivms_org_guid
    FROM users u 
    LEFT JOIN classes c ON u.class_id = c.id
    WHERE u.ivms_id IS NOT NULL AND u.ivms_id != ''
    ORDER BY u.type, u.name
  `).all() as any[];
  
  console.log(`Пользователей из iVMS: ${ivmsUsers.length}\n`);
  
  if (ivmsUsers.length === 0) {
    console.log("❌ Пользователи из iVMS не найдены в нашей БД");
    console.log("Возможно, синхронизация не была выполнена");
  } else {
    ivmsUsers.forEach(u => {
      const orgInfo = u.ivms_org_guid ? ` (орг: ${u.ivms_org_guid})` : '';
      console.log(`- ${u.name} (${u.type}) - карта: ${u.ivms_id} - класс: ${u.class_name || 'нет'}${orgInfo}`);
    });
  }
  
  // Проверяем классы из iVMS
  console.log(`\n🏫 Классы из iVMS:`);
  const ivmsClasses = db.prepare(`
    SELECT id, name, grade, ivms_org_guid
    FROM classes 
    WHERE ivms_org_guid IS NOT NULL AND ivms_org_guid != ''
  `).all() as any[];
  
  if (ivmsClasses.length === 0) {
    console.log("Классы из iVMS не найдены");
  } else {
    ivmsClasses.forEach(c => {
      console.log(`- ${c.name} (${c.grade} класс) - GUID: ${c.ivms_org_guid}`);
    });
  }
  
  db.close();
  
} catch (err) {
  console.log(`Ошибка: ${(err as any).message}`);
}
