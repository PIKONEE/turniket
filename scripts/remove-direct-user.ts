import Database from "better-sqlite3";
import path from "path";

console.log("🗑️ Удаление пользователя 'Али Мали' из базы iVMS...\n");

const personalDb = path.join("D:\\Туриникеты\\iVMS-4200 AC\\iVMS-4200 AC Client\\Server\\iVMS-4200.PersonalManagement.S\\maintain\\PersonalManagement.benchmark");

try {
  const db = new Database(personalDb);
  
  console.log("✅ База данных открыта");
  
  // Удаляем пользователя Али Мали
  const deletedUser = db.prepare("DELETE FROM PersonnelBasic WHERE Name = 'Али Мали'").run();
  console.log(`   ✅ Удалено пользователей: ${deletedUser.changes}`);
  
  // Удаляем организацию 12А
  const deletedOrg = db.prepare("DELETE FROM Organization WHERE OrgName = '12А'").run();
  console.log(`   ✅ Удалено организаций: ${deletedOrg.changes}`);
  
  // Удаляем карту
  const deletedCard = db.prepare(`
    DELETE FROM Card 
    WHERE PersonnelGUID IN (
      SELECT PersonnelGUID FROM PersonnelBasic WHERE Name = 'Али Мали'
    )
  `).run();
  console.log(`   ✅ Удалено карт: ${deletedCard.changes}`);
  
  // Проверяем результат
  const userCount = db.prepare("SELECT COUNT(*) as count FROM PersonnelBasic").get() as any;
  const orgCount = db.prepare("SELECT COUNT(*) as count FROM Organization").get() as any;
  const cardCount = db.prepare("SELECT COUNT(*) as count FROM Card").get() as any;
  
  console.log("\n📊 Результат после удаления:");
  console.log(`   👥 Пользователей: ${userCount.count}`);
  console.log(`   🏫 Организаций: ${orgCount.count}`);
  console.log(`   💳 Карт: ${cardCount.count}`);
  
  db.close();
  
  // Очищаем и нашу базу
  const ourDbPath = path.join(process.cwd(), "data", "school.db");
  const fs = require('fs');
  
  if (fs.existsSync(ourDbPath)) {
    fs.unlinkSync(ourDbPath);
    console.log("\n✅ Наша база данных удалена");
  }
  
  console.log("\n🎉 Пользователь 'Али Мали' удален из всех баз!");
  console.log("🔄 Система снова чистая - готова для ваших реальных данных");
  
} catch (err) {
  console.log(`❌ Ошибка: ${(err as any).message}`);
}
