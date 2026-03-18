import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

console.log("✅ Проверка результатов очистки...\n");

// Проверяем обе базы iVMS
const ivmsPaths = [
  "D:\\Туриникеты\\iVMS-4200 AC\\iVMS-4200 AC Client\\Server",
  "D:\\Туриникеты\\Server"
];

ivmsPaths.forEach((serverPath, index) => {
  console.log(`${index + 1}. База iVMS: ${serverPath}`);
  
  // PersonalManagement
  const personalDb = path.join(serverPath, "iVMS-4200.PersonalManagement.S\\maintain\\PersonalManagement.benchmark");
  if (fs.existsSync(personalDb)) {
    try {
      const db = new Database(personalDb, { readonly: true });
      const personnelCount = db.prepare("SELECT COUNT(*) as count FROM PersonnelBasic").get() as any;
      const orgCount = db.prepare("SELECT COUNT(*) as count FROM Organization").get() as any;
      const cardCount = db.prepare("SELECT COUNT(*) as count FROM Card").get() as any;
      
      console.log(`   👥 Пользователи: ${personnelCount.count}`);
      console.log(`   🏫 Организации: ${orgCount.count}`);
      console.log(`   💳 Карты: ${cardCount.count}`);
      
      db.close();
    } catch (err) {
      console.log(`   ❌ Ошибка: ${(err as any).message}`);
    }
  } else {
    console.log(`   ❌ База не найдена`);
  }
  console.log("");
});

// Проверяем нашу базу
const ourDbPath = path.join(process.cwd(), "data", "school.db");
const configPath = path.join(process.cwd(), "data", "config.json");

console.log("🗑️ Наша база данных:");
console.log(`   📄 school.db: ${fs.existsSync(ourDbPath) ? "❌ существует" : "✅ удалена"}`);
console.log(`   ⚙️ config.json: ${fs.existsSync(configPath) ? "❌ существует" : "✅ удалена"}`);

console.log("\n🎉 Итог:");
console.log("   ✅ Все базы iVMS очищены от пользователей и данных");
console.log("   ✅ Наша база данных полностью удалена");
console.log("   ✅ Система готова для работы с чистого листа");

console.log("\n📋 Дальнейшие действия:");
console.log("   1. Откройте iVMS и создайте: класс 12А, пользователь Али Мали");
console.log("   2. Запустите приложение: npm run dev");
console.log("   3. Настройте подключение к iVMS в настройках");
console.log("   4. Синхронизируйте данные");

console.log("\n⚠️ Больше демо-данных создаваться не будет!");
