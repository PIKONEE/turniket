import { saveConfig, autoDetectPaths } from "../src/lib/config";

console.log("⚙️ Настройка путей к iVMS базам данных...\n");

const serverPath = "D:\\Туриникеты\\Server";
console.log(`Проверка пути: ${serverPath}`);

const detected = autoDetectPaths(serverPath);

if (detected.found) {
  console.log("✅ Все файлы БД найдены!");
  console.log(`- Attendance: ${detected.attendanceDb}`);
  console.log(`- Personal: ${detected.personalDb}`);
  console.log(`- Access: ${detected.accessDb}`);
  
  // Сохраняем конфигурацию
  const config = saveConfig({
    ivms: {
      serverPath,
      attendanceDb: detected.attendanceDb,
      personalDb: detected.personalDb,
      accessDb: detected.accessDb
    }
  });
  
  console.log("\n✅ Конфигурация сохранена!");
  console.log("\n🔄 Теперь можно запустить синхронизацию:");
  console.log("npx tsx scripts/test-sync.ts");
  
  console.log("\n🌐 Или через веб-интерфейс:");
  console.log("1. Откройте http://localhost:3001/settings");
  console.log("2. Нажмите 'Синхронизировать сейчас'");
  
} else {
  console.log("❌ Некоторые файлы не найдены:");
  detected.errors.forEach(err => console.log(`- ${err}`));
}
