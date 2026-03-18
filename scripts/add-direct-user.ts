import Database from "better-sqlite3";
import path from "path";
import { v4 as uuid } from "uuid";

console.log("➕ Добавление пользователя 'Али Мали' напрямую в базу iVMS...\n");

const personalDb = path.join("D:\\Туриникеты\\iVMS-4200 AC\\iVMS-4200 AC Client\\Server\\iVMS-4200.PersonalManagement.S\\maintain\\PersonalManagement.benchmark");

try {
  const db = new Database(personalDb);
  
  console.log("✅ База данных открыта");
  
  // 1. Создаем организацию 12А если нет
  const orgGuid = "org-12a-guid";
  const existingOrg = db.prepare("SELECT COUNT(*) as count FROM Organization WHERE OrgGUID = ?").get(orgGuid) as any;
  
  if (existingOrg.count === 0) {
    console.log("🏫 Создание организации 12А...");
    db.prepare(`
      INSERT INTO Organization (OrgGUID, OrgParentGUID, OrgName, OrgLevel, OrgIndex)
      VALUES (?, 'root-guid', '12А', 3, 12)
    `).run(orgGuid);
    console.log("   ✅ Организация 12А создана");
  } else {
    console.log("   ✅ Организация 12А уже существует");
  }
  
  // 2. Создаем пользователя Али Мали
  const userGuid = "user-ali-mali-guid";
  const existingUser = db.prepare("SELECT COUNT(*) as count FROM PersonnelBasic WHERE PersonnelGUID = ?").get(userGuid) as any;
  
  if (existingUser.count === 0) {
    console.log("👤 Создание пользователя Али Мали...");
    db.prepare(`
      INSERT INTO PersonnelBasic (PersonnelGUID, OrgGUID, Name, Gender, SN, EffectiveTime, ExpireTime)
      VALUES (?, ?, 'Али Мали', 1, 'ALI001', '2024-09-01', '2025-06-30')
    `).run(userGuid, orgGuid);
    console.log("   ✅ Пользователь Али Мали создан");
  } else {
    console.log("   ✅ Пользователь Али Мали уже существует");
  }
  
  // 3. Создаем карту доступа
  const existingCard = db.prepare("SELECT COUNT(*) as count FROM Card WHERE PersonnelGUID = ?").get(userGuid) as any;
  
  if (existingCard.count === 0) {
    console.log("💳 Создание карты доступа...");
    db.prepare(`
      INSERT INTO Card (PersonnelGUID, CardNo, CardType)
      VALUES (?, '5001', 0)
    `).run(userGuid);
    console.log("   ✅ Карта 5001 создана");
  } else {
    console.log("   ✅ Карта уже существует");
  }
  
  // 4. Проверяем результат
  const userCount = db.prepare("SELECT COUNT(*) as count FROM PersonnelBasic").get() as any;
  const orgCount = db.prepare("SELECT COUNT(*) as count FROM Organization").get() as any;
  const cardCount = db.prepare("SELECT COUNT(*) as count FROM Card").get() as any;
  
  console.log("\n📊 Результат:");
  console.log(`   👥 Пользователей: ${userCount.count}`);
  console.log(`   🏫 Организаций: ${orgCount.count}`);
  console.log(`   💳 Карт: ${cardCount.count}`);
  
  // Показываем созданные данные
  const users = db.prepare("SELECT Name, OrgGUID, SN FROM PersonnelBasic").all() as any[];
  console.log("\n📋 Пользователи в базе:");
  users.forEach(u => {
    console.log(`   - ${u.Name} (SN: ${u.SN}, орг: ${u.OrgGUID})`);
  });
  
  const orgs = db.prepare("SELECT OrgName, OrgGUID FROM Organization").all() as any[];
  console.log("\n🏫 Организации в базе:");
  orgs.forEach(o => {
    console.log(`   - ${o.OrgName} (GUID: ${o.OrgGUID})`);
  });
  
  db.close();
  
  console.log("\n🎉 Пользователь 'Али Мали' добавлен в базу iVMS!");
  console.log("\n🔄 Теперь запустите синхронизацию:");
  console.log("1. Откройте http://localhost:3001/settings");
  console.log("2. Нажмите 'Синхронизировать сейчас'");
  console.log("3. Проверьте результат");
  
} catch (err) {
  console.log(`❌ Ошибка: ${(err as any).message}`);
  console.log("\n💡 Возможные причины:");
  console.log("   - База данных заблокирована iVMS");
  console.log("   - Недостаточно прав доступа");
  console.log("   - iVMS работает в режиме только для чтения");
}
