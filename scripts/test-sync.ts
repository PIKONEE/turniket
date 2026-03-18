import { runSync } from "../src/lib/sync";
import { getConfig } from "../src/lib/config";

console.log("🔄 Тестирование синхронизации с iVMS...\n");

// Показываем текущую конфигурацию
const config = getConfig();
console.log("Текущая конфигурация:");
console.log(`- Server path: ${config.ivms.serverPath || "не указан"}`);
console.log(`- Attendance DB: ${config.ivms.attendanceDb || "не найдена"}`);
console.log(`- Personal DB: ${config.ivms.personalDb || "не найдена"}`);
console.log(`- Access DB: ${config.ivms.accessDb || "не найдена"}`);
console.log(`- Автосинхронизация: ${config.sync.enabled ? "включена" : "выключена"}`);

if (!config.ivms.personalDb && !config.ivms.attendanceDb) {
  console.log("\n❌ Базы данных iVMS не настроены!");
  console.log("Пожалуйста, откройте http://localhost:3001/settings и укажите путь к папке Server");
  process.exit(1);
}

console.log("\n🚀 Запуск синхронизации...");
const startTime = Date.now();

try {
  const result = runSync();
  const duration = Date.now() - startTime;
  
  console.log("\n✅ Синхронизация завершена!");
  console.log(`⏱️  Время выполнения: ${duration}мс`);
  console.log(`📊 Результаты:`);
  console.log(`   - Пользователи: ${result.personnel}`);
  console.log(`   - Организации: ${result.organizations}`);
  console.log(`   - Карты: ${result.cards}`);
  console.log(`   - События: ${result.events}`);
  console.log(`   - Детали посещаемости: ${result.attendanceDetails}`);
  console.log(`   - Контрольные точки: ${result.checkpoints}`);
  
  if (result.success) {
    console.log("\n🎉 Данные успешно синхронизированы!");
    console.log("\n📋 Что проверять в приложении:");
    console.log("1. Дашборд - статистика по ученикам/учителям");
    console.log("2. Страница 'Классы' - должен появиться 11А класс");
    console.log("3. Страница 'Ученики' - 3 ученика с картами 1001, 1002, 1003");
    console.log("4. Страница 'Учителя' - 1 учитель с картой 2001");
    console.log("5. Посещаемость - записи проходов за сегодня и вчера");
    console.log("6. Профили пользователей - статистика опозданий");
    
    console.log("\n🔗 Откройте в браузере:");
    console.log("   - http://localhost:3001/ - дашборд");
    console.log("   - http://localhost:3001/classes - классы");
    console.log("   - http://localhost:3001/students - ученики");
    console.log("   - http://localhost:3001/attendance - посещаемость");
  } else {
    console.log("\n❌ Ошибка синхронизации:");
    console.log(result.message);
  }
  
} catch (err: any) {
  console.log("\n❌ Критическая ошибка:");
  console.log(err.message);
  console.log("\n🔍 Возможные причины:");
  console.log("1. Базы данных iVMS заблокированы другим процессом");
  console.log("2. Неверные пути к файлам .benchmark");
  console.log("3. Повреждены файлы баз данных");
}
