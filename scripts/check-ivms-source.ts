import Database from "better-sqlite3";
import path from "path";

console.log("🔍 Проверяем, откуда взялись пользователи в iVMS базах...\n");

const IVMS_PATH = "D:\\Туриникеты\\iVMS-4200 AC\\iVMS-4200 AC Client\\Server";
const PERSONAL_DB = path.join(IVMS_PATH, "iVMS-4200.PersonalManagement.S\\maintain\\PersonalManagement.benchmark");

try {
  const ivmsDb = new Database(PERSONAL_DB, { readonly: true });
  
  // Проверяем всех пользователей в iVMS
  const personnel = ivmsDb.prepare("SELECT * FROM PersonnelBasic").all() as any[];
  
  console.log(`👥 Всего пользователей в базе iVMS: ${personnel.length}`);
  console.log("\n📋 Подробная информация:");
  
  personnel.forEach((person, index) => {
    console.log(`${index + 1}. ${person.Name}`);
    console.log(`   GUID: ${person.PersonnelGUID}`);
    console.log(`   OrgGUID: ${person.OrgGUID}`);
    console.log(`   SN: ${person.SN || 'нет'}`);
    console.log(`   Email: ${person.Email || 'нет'}`);
    console.log(`   Phone: ${person.Phone || 'нет'}`);
    console.log(`   Gender: ${person.Gender === 1 ? 'Муж' : person.Gender === 2 ? 'Жен' : 'Не указан'}`);
    console.log(`   Создан: ${person.EffectiveTime || 'нет данных'}`);
    console.log(`   Истекает: ${person.ExpireTime || 'нет данных'}`);
    console.log(`   Примечание: ${person.Remark || 'нет'}`);
    console.log("");
  });
  
  // Проверяем организации
  const orgs = ivmsDb.prepare("SELECT * FROM Organization").all() as any[];
  console.log(`🏫 Организаций в базе iVMS: ${orgs.length}`);
  
  orgs.forEach((org, index) => {
    console.log(`${index + 1}. ${org.OrgName}`);
    console.log(`   GUID: ${org.OrgGUID}`);
    console.log(`   ParentGUID: ${org.OrgParentGUID || 'корень'}`);
    console.log(`   Уровень: ${org.OrgLevel}`);
    console.log(`   Индекс: ${org.OrgIndex || 'нет'}`);
    console.log("");
  });
  
  // Проверяем карты
  const cards = ivmsDb.prepare("SELECT * FROM Card").all() as any[];
  console.log(`💳 Карт доступа в базе iVMS: ${cards.length}`);
  
  cards.forEach((card, index) => {
    const person = personnel.find(p => p.PersonnelGUID === card.PersonnelGUID);
    console.log(`${index + 1}. Карта: ${card.CardNo}`);
    console.log(`   Владелец: ${person?.Name || 'Неизвестен'}`);
    console.log(`   Тип: ${card.CardType || 'стандарт'}`);
    console.log("");
  });
  
  ivmsDb.close();
  
  console.log("💡 Анализ данных:");
  console.log("Эти пользователи могли быть созданы:");
  console.log("1. Автоматически при установке iVMS");
  console.log("2. Предыдущими тестами или демонстрацией");
  console.log("3. Остались от предыдущей инсталляции");
  console.log("4. Являются стандартными демо-данными iVMS");
  
} catch (err) {
  console.log(`❌ Ошибка: ${(err as any).message}`);
}
