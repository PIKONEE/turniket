import Database from "better-sqlite3";

console.log("🔍 Проверка базы данных PersonalManagement в UserData...\n");

const dbPath = "D:\\Туриникеты\\iVMS-4200 AC\\UserData\\PersonalManagement.S\\PersonalManagement";

try {
  const db = new Database(dbPath, { readonly: true });
  
  console.log("✅ База данных открыта!");
  
  // Получаем список таблиц
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all() as any[];
  console.log(`📋 Таблицы: ${tables.map(t => t.name).join(', ')}\n`);
  
  // Проверяем PersonnelBasic
  if (tables.some(t => t.name === 'PersonnelBasic')) {
    const count = db.prepare("SELECT COUNT(*) as count FROM PersonnelBasic").get() as any;
    console.log(`👥 Пользователей в PersonnelBasic: ${count.count}`);
    
    if (count.count > 0) {
      const users = db.prepare("SELECT * FROM PersonnelBasic").all() as any[];
      console.log("\n📋 Пользователи:");
      users.forEach((user, index) => {
        console.log(`${index + 1}. ${user.Name}`);
        console.log(`   GUID: ${user.PersonnelGUID}`);
        console.log(`   OrgGUID: ${user.OrgGUID}`);
        console.log(`   SN: ${user.SN || 'нет'}`);
        console.log("");
      });
    }
  }
  
  // Проверяем Organization
  if (tables.some(t => t.name === 'Organization')) {
    const count = db.prepare("SELECT COUNT(*) as count FROM Organization").get() as any;
    console.log(`🏫 Организаций в Organization: ${count.count}`);
    
    if (count.count > 0) {
      const orgs = db.prepare("SELECT * FROM Organization").all() as any[];
      console.log("\n📋 Организации:");
      orgs.forEach((org, index) => {
        console.log(`${index + 1}. ${org.OrgName}`);
        console.log(`   GUID: ${org.OrgGUID}`);
        console.log(`   ParentGUID: ${org.OrgParentGUID || 'корень'}`);
        console.log("");
      });
    }
  }
  
  // Проверяем Card
  if (tables.some(t => t.name === 'Card')) {
    const count = db.prepare("SELECT COUNT(*) as count FROM Card").get() as any;
    console.log(`💳 Карт в Card: ${count.count}`);
    
    if (count.count > 0) {
      const cards = db.prepare("SELECT * FROM Card").all() as any[];
      console.log("\n📋 Карты:");
      cards.forEach((card, index) => {
        console.log(`${index + 1}. Карта: ${card.CardNo}`);
        console.log(`   PersonnelGUID: ${card.PersonnelGUID}`);
        console.log("");
      });
    }
  }
  
  db.close();
  
  console.log("\n🎯 Если данные найдены, нужно настроить приложение на эту папку!");
  console.log("   Путь: D:\\Туриникеты\\iVMS-4200 AC\\UserData");
  
} catch (err) {
  console.log(`❌ Ошибка: ${(err as any).message}`);
}
