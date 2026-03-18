import Database from "better-sqlite3";
import path from "path";

const DB_PATH = path.join(process.cwd(), "data", "school.db");

console.log("🗑️ Удаление всех пользователей из базы данных...\n");

try {
  const db = new Database(DB_PATH);
  
  // Проверяем текущее количество
  const beforeCount = db.prepare("SELECT COUNT(*) as count FROM users").get() as any;
  console.log(`📊 До удаления: ${beforeCount.count} пользователей`);
  
  // Удаляем связанные данные
  console.log("\n🔄 Удаление связанных данных...");
  
  // Удаляем события
  const eventsDeleted = db.prepare("DELETE FROM events").run();
  console.log(`   - Удалено событий: ${eventsDeleted.changes}`);
  
  // Удаляем детали посещаемости
  const attendanceDeleted = db.prepare("DELETE FROM attendance_details").run();
  console.log(`   - Удалено деталей посещаемости: ${attendanceDeleted.changes}`);
  
  // Удаляем пользователей
  const usersDeleted = db.prepare("DELETE FROM users").run();
  console.log(`   - Удалено пользователей: ${usersDeleted.changes}`);
  
  // Очищаем классы (но оставляем структуру)
  const classesUpdated = db.prepare("UPDATE classes SET ivms_org_guid = '' WHERE ivms_org_guid != ''").run();
  console.log(`   - Очищено классов от iVMS привязок: ${classesUpdated.changes}`);
  
  // Проверяем результат
  const afterCount = db.prepare("SELECT COUNT(*) as count FROM users").get() as any;
  console.log(`\n✅ После удаления: ${afterCount.count} пользователей`);
  
  // Сбрасываем счетчики
  db.prepare("DELETE FROM sqlite_sequence WHERE name IN ('users', 'events', 'attendance_details')").run();
  console.log("🔄 Сброшены автоинкрементные счетчики");
  
  db.close();
  
  console.log("\n🎉 База данных очищена!");
  console.log("\n📋 Что осталось:");
  console.log("   - Структура таблиц intact");
  console.log("   - Классы (без ivms_org_guid)");
  console.log("   - Расписания");
  console.log("   - Конфигурация");
  
  console.log("\n🔄 Для повторного заполнения:");
  console.log("   npm run seed  # демо-данными");
  console.log("   npx tsx scripts/add-ivms-test-data.ts  # тестовыми данными iVMS");
  
} catch (err) {
  console.log(`❌ Ошибка: ${(err as any).message}`);
}
