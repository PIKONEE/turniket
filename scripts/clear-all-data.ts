import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

const DB_PATH = path.join(process.cwd(), "data", "school.db");
const CONFIG_PATH = path.join(process.cwd(), "data", "config.json");

console.log("🗑️ Полная очистка базы данных...\n");

try {
  const db = new Database(DB_PATH);
  
  // Показываем статистику до очистки
  console.log("📊 Статистика до очистки:");
  const tables = ['users', 'classes', 'events', 'attendance_details', 'gates', 'schedules'];
  
  tables.forEach(table => {
    const count = db.prepare(`SELECT COUNT(*) as count FROM ${table}`).get() as any;
    console.log(`   - ${table}: ${count.count} записей`);
  });
  
  console.log("\n🔄 Удаление всех данных...");
  
  // Удаляем все данные из всех таблиц
  const deletions = [
    { table: 'events', name: 'события проходов' },
    { table: 'attendance_details', name: 'детали посещаемости' },
    { table: 'users', name: 'пользователей' },
    { table: 'schedules', name: 'расписания' },
    { table: 'gates', name: 'контрольные точки' },
    { table: 'classes', name: 'классы' }
  ];
  
  deletions.forEach(({ table, name }) => {
    const result = db.prepare(`DELETE FROM ${table}`).run();
    console.log(`   ✅ Удалено ${name}: ${result.changes}`);
  });
  
  // Сбрасываем автоинкрементные счетчики
  db.prepare("DELETE FROM sqlite_sequence").run();
  console.log("   🔄 Сброшены все автоинкрементные счетчики");
  
  // Проверяем результат
  console.log("\n📊 Статистика после очистки:");
  tables.forEach(table => {
    const count = db.prepare(`SELECT COUNT(*) as count FROM ${table}`).get() as any;
    console.log(`   - ${table}: ${count.count} записей`);
  });
  
  db.close();
  
  // Удаляем конфигурацию
  if (fs.existsSync(CONFIG_PATH)) {
    fs.unlinkSync(CONFIG_PATH);
    console.log("\n🗑️ Удален файл конфигурации config.json");
  }
  
  // Удаляем файл БД (полная очистка)
  if (fs.existsSync(DB_PATH)) {
    fs.unlinkSync(DB_PATH);
    console.log("🗑️ Удален файл базы данных school.db");
  }
  
  console.log("\n🎉 Полная очистка завершена!");
  
  console.log("\n📋 Что было удалено:");
  console.log("   ✅ Все пользователи");
  console.log("   ✅ Все классы");
  console.log("   ✅ Все события проходов");
  console.log("   ✅ Все детали посещаемости");
  console.log("   ✅ Все расписания");
  console.log("   ✅ Все контрольные точки");
  console.log("   ✅ Файл конфигурации");
  console.log("   ✅ Файл базы данных");
  
  console.log("\n🚀 Для запуска с чистого листа:");
  console.log("   npm run dev  # создаст новую БД с нуля");
  
  console.log("\n📊 Для заполнения данными:");
  console.log("   npm run seed  # демо-данными");
  console.log("   npx tsx scripts/add-ivms-test-data.ts  # тестовыми iVMS данными");
  
} catch (err) {
  console.log(`❌ Ошибка: ${(err as any).message}`);
}
