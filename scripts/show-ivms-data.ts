import Database from "better-sqlite3";
import path from "path";

const IVMS_PATH = "D:\\Туриникеты\\Server";
const PERSONAL_DB = path.join(IVMS_PATH, "iVMS-4200.PersonalManagement.S\\maintain\\PersonalManagement.benchmark");

console.log("🔍 Что программа видит в базе iVMS прямо сейчас...\n");

try {
  const ivmsDb = new Database(PERSONAL_DB, { readonly: true });
  
  // 1. Пользователи в iVMS
  console.log("👥 Пользователи в iVMS базе:");
  const personnel = ivmsDb.prepare("SELECT PersonnelGUID, Name, OrgGUID, SN FROM PersonnelBasic LIMIT 10").all() as any[];
  personnel.forEach(p => {
    console.log(`   - ${p.Name} (GUID: ${p.PersonnelGUID}, SN: ${p.SN})`);
  });
  
  // 2. Организации в iVMS
  console.log("\n🏫 Организации в iVMS базе:");
  const orgs = ivmsDb.prepare("SELECT OrgGUID, OrgName, OrgLevel FROM Organization").all() as any[];
  orgs.forEach(o => {
    console.log(`   - ${o.OrgName} (GUID: ${o.OrgGUID}, уровень: ${o.OrgLevel})`);
  });
  
  // 3. Карты в iVMS
  console.log("\n💳 Карты доступа в iVMS базе:");
  const cards = ivmsDb.prepare("SELECT PersonnelGUID, CardNo FROM Card LIMIT 10").all() as any[];
  cards.forEach(c => {
    // Находим имя пользователя
    const person = personnel.find(p => p.PersonnelGUID === c.PersonnelGUID);
    console.log(`   - ${c.CardNo} → ${person?.Name || 'Неизвестен'}`);
  });
  
  ivmsDb.close();
  
  // 4. Что из этого попало в нашу БД
  console.log("\n🔄 Что синхронизировалось в нашу БД:");
  const ourDb = new Database(path.join(process.cwd(), "data", "school.db"));
  
  const syncedUsers = ourDb.prepare(`
    SELECT name, type, ivms_id, class_id 
    FROM users 
    WHERE ivms_id IS NOT NULL AND ivms_id != ''
    ORDER BY name
  `).all() as any[];
  
  console.log(`Синхронизировано пользователей: ${syncedUsers.length}`);
  
  // Показываем только наших тестовых пользователей
  const testUsers = syncedUsers.filter(u => 
    u.ivms_id === '1001' || u.ivms_id === '1002' || u.ivms_id === '1003' || u.ivms_id === '2001'
  );
  
  console.log("\n🎯 Наши тестовые пользователи из iVMS:");
  testUsers.forEach(u => {
    console.log(`   - ${u.name} (${u.type}) - карта: ${u.ivms_id}`);
  });
  
  ourDb.close();
  
} catch (err) {
  console.log(`Ошибка: ${(err as any).message}`);
}
