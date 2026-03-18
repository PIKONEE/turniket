import { saveConfig, autoDetectPaths } from "../src/lib/config";
import Database from "better-sqlite3";

console.log("⚙️ Настройка пути к iVMS и проверка данных...\n");

// Правильный путь к iVMS
const serverPath = "D:\\Туриникеты\\iVMS-4200 AC\\iVMS-4200 AC Client\\Server";
console.log(`Путь к iVMS: ${serverPath}`);

// Находим базы данных
const detected = autoDetectPaths(serverPath);

if (detected.found) {
  console.log("✅ Базы данных найдены:");
  console.log(`   - Attendance: ${detected.attendanceDb}`);
  console.log(`   - Personal: ${detected.personalDb}`);
  console.log(`   - Access: ${detected.accessDb}`);
  
  // Сохраняем конфигурацию
  saveConfig({
    ivms: {
      serverPath,
      attendanceDb: detected.attendanceDb,
      personalDb: detected.personalDb,
      accessDb: detected.accessDb
    }
  });
  console.log("✅ Конфигурация сохранена!");
  
  // Проверяем данные в iVMS
  console.log("\n🔍 Проверяем данные в iVMS базах...");
  
  try {
    const personalDb = new Database(detected.personalDb, { readonly: true });
    
    // Проверяем пользователей
    const personnelCount = personalDb.prepare("SELECT COUNT(*) as count FROM PersonnelBasic").get() as any;
    console.log(`👥 Пользователей в iVMS: ${personnelCount.count}`);
    
    if (personnelCount.count > 0) {
      const users = personalDb.prepare("SELECT PersonnelGUID, Name, OrgGUID, SN FROM PersonnelBasic").all() as any[];
      console.log("\n📋 Список пользователей:");
      users.forEach((user, index) => {
        console.log(`   ${index + 1}. ${user.Name}`);
        console.log(`      GUID: ${user.PersonnelGUID}`);
        console.log(`      SN: ${user.SN || 'нет'}`);
        console.log(`      Организация: ${user.OrgGUID || 'нет'}`);
      });
    }
    
    // Проверяем организации
    const orgCount = personalDb.prepare("SELECT COUNT(*) as count FROM Organization").get() as any;
    console.log(`\n🏫 Организаций в iVMS: ${orgCount.count}`);
    
    if (orgCount.count > 0) {
      const orgs = personalDb.prepare("SELECT OrgGUID, OrgName, OrgLevel FROM Organization").all() as any[];
      console.log("\n📋 Список организаций:");
      orgs.forEach((org, index) => {
        console.log(`   ${index + 1}. ${org.OrgName}`);
        console.log(`      GUID: ${org.OrgGUID}`);
        console.log(`      Уровень: ${org.OrgLevel}`);
      });
    }
    
    // Проверяем карты
    const cardCount = personalDb.prepare("SELECT COUNT(*) as count FROM Card").get() as any;
    console.log(`\n💳 Карт доступа в iVMS: ${cardCount.count}`);
    
    if (cardCount.count > 0) {
      const cards = personalDb.prepare(`
        SELECT c.CardNo, p.Name 
        FROM Card c 
        LEFT JOIN PersonnelBasic p ON c.PersonnelGUID = p.PersonnelGUID
      `).all() as any[];
      console.log("\n📋 Карты доступа:");
      cards.forEach((card, index) => {
        console.log(`   ${index + 1}. Карта: ${card.CardNo} → ${card.Name || 'Неизвестен'}`);
      });
    }
    
    personalDb.close();
    
    console.log("\n🔄 Теперь запустите синхронизацию:");
    console.log("1. Откройте http://localhost:3001/settings");
    console.log("2. Нажмите 'Синхронизировать сейчас'");
    console.log("3. Проверьте результаты");
    
  } catch (err) {
    console.log(`❌ Ошибка чтения iVMS баз: ${(err as any).message}`);
  }
  
} else {
  console.log("❌ Базы данных не найдены:");
  detected.errors.forEach(err => console.log(`   - ${err}`));
}
