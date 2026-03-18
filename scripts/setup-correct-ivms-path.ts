import { saveConfig, autoDetectPaths } from "../src/lib/config";
import Database from "better-sqlite3";

console.log("⚙️ Настройка правильного пути к iVMS базам данных...\n");

// Правильный путь - к папке с .S папками
const serverPath = "D:\\Туриникеты\\iVMS-4200 AC\\iVMS-4200 AC Client\\Server";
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
  
  // Теперь проверим, есть ли там ваши данные
  console.log("\n🔍 Проверяем данные в iVMS базах...");
  
  try {
    // Проверяем персонал
    const personalDb = new Database(detected.personalDb, { readonly: true });
    const personnelCount = personalDb.prepare("SELECT COUNT(*) as count FROM PersonnelBasic").get() as any;
    console.log(`👥 Персонал в iVMS: ${personnelCount.count} человек`);
    
    // Ищем Али Мали
    const aliUser = personalDb.prepare("SELECT * FROM PersonnelBasic WHERE Name LIKE '%Али%' OR Name LIKE '%Мали%'").all() as any[];
    if (aliUser.length > 0) {
      console.log("🎯 Найден пользователь:");
      aliUser.forEach(user => {
        console.log(`   - ${user.Name} (GUID: ${user.PersonnelGUID})`);
      });
    } else {
      console.log("❌ Пользователь 'Али Мали' не найден");
      console.log("📋 Все пользователи:");
      const allUsers = personalDb.prepare("SELECT Name, OrgGUID FROM PersonnelBasic LIMIT 10").all() as any[];
      allUsers.forEach(u => console.log(`   - ${u.Name} (орг: ${u.OrgGUID})`));
    }
    
    // Проверяем организации
    const orgCount = personalDb.prepare("SELECT COUNT(*) as count FROM Organization").get() as any;
    console.log(`\n🏫 Организаций в iVMS: ${orgCount.count}`);
    
    // Ищем класс 12А
    const class12A = personalDb.prepare("SELECT * FROM Organization WHERE OrgName LIKE '%12А%'").all() as any[];
    if (class12A.length > 0) {
      console.log("🎯 Найден класс 12А:");
      class12A.forEach(org => {
        console.log(`   - ${org.OrgName} (GUID: ${org.OrgGUID})`);
      });
    } else {
      console.log("❌ Класс '12А' не найден");
      console.log("📋 Все организации:");
      const allOrgs = personalDb.prepare("SELECT OrgName, OrgGUID FROM Organization").all() as any[];
      allOrgs.forEach(o => console.log(`   - ${o.OrgName} (GUID: ${o.OrgGUID})`));
    }
    
    personalDb.close();
    
  } catch (err) {
    console.log(`❌ Ошибка чтения iVMS баз: ${(err as any).message}`);
  }
  
  console.log("\n🔄 Теперь можно запустить синхронизацию:");
  console.log("npx tsx scripts/test-sync.ts");
  
  console.log("\n🌐 Или через веб-интерфейс:");
  console.log("1. Откройте http://localhost:3000/settings");
  console.log("2. Нажмите 'Синхронизировать сейчас'");
  
} else {
  console.log("❌ Некоторые файлы не найдены:");
  detected.errors.forEach(err => console.log(`- ${err}`));
}
