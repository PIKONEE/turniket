import fs from 'fs';
import path from 'path';
import Database from "better-sqlite3";

console.log("🔍 Поиск активных баз данных iVMS с пользователями...\n");

const searchPaths = [
  "D:\\Туриникеты\\iVMS-4200 AC\\iVMS-4200 AC Client\\Server",
  "D:\\Туриникеты\\Server",
  "D:\\Туриникеты\\iVMS-4200 AC",
  "D:\\Туриникеты"
];

function findPersonalDatabases(dir: string): string[] {
  const results: string[] = [];
  
  try {
    if (!fs.existsSync(dir)) return results;
    
    const items = fs.readdirSync(dir);
    
    for (const item of items) {
      const fullPath = path.join(dir, item);
      const stats = fs.statSync(fullPath);
      
      if (stats.isDirectory()) {
        // Ищем папки .S
        if (item.endsWith('.S')) {
          const maintainPath = path.join(fullPath, 'maintain');
          if (fs.existsSync(maintainPath)) {
            const personalDb = path.join(maintainPath, 'PersonalManagement.benchmark');
            if (fs.existsSync(personalDb)) {
              results.push(personalDb);
            }
          }
        } else {
          // Рекурсивный поиск
          results.push(...findPersonalDatabases(fullPath));
        }
      }
    }
  } catch (err) {
    // Игнорируем ошибки доступа
  }
  
  return results;
}

const allPersonalDbs: string[] = [];

searchPaths.forEach(searchPath => {
  console.log(`📁 Поиск в: ${searchPath}`);
  const dbs = findPersonalDatabases(searchPath);
  allPersonalDbs.push(...dbs);
  
  if (dbs.length > 0) {
    console.log(`   ✅ Найдено PersonalManagement баз: ${dbs.length}`);
  } else {
    console.log(`   ❌ Базы не найдены`);
  }
});

if (allPersonalDbs.length === 0) {
  console.log("\n❌ PersonalManagement базы не найдены нигде!");
} else {
  console.log(`\n🎯 Всего найдено PersonalManagement баз: ${allPersonalDbs.length}`);
  
  console.log("\n🔍 Проверяем все базы на наличие пользователей:");
  
  let foundUsers = false;
  
  allPersonalDbs.forEach((dbPath, index) => {
    try {
      const db = new Database(dbPath, { readonly: true });
      const count = db.prepare("SELECT COUNT(*) as count FROM PersonnelBasic").get() as any;
      
      console.log(`\n${index + 1}. ${path.basename(path.dirname(dbPath))}`);
      console.log(`   📁 Путь: ${dbPath}`);
      console.log(`   👥 Пользователей: ${count.count}`);
      
      if (count.count > 0) {
        foundUsers = true;
        const users = db.prepare("SELECT Name, OrgGUID, SN FROM PersonnelBasic").all() as any[];
        console.log("   📋 Пользователи:");
        users.forEach(u => {
          console.log(`      - ${u.Name} (SN: ${u.SN || 'нет'}, орг: ${u.OrgGUID || 'нет'})`);
        });
        
        // Показываем организации
        const orgCount = db.prepare("SELECT COUNT(*) as count FROM Organization").get() as any;
        if (orgCount.count > 0) {
          const orgs = db.prepare("SELECT OrgName, OrgGUID FROM Organization").all() as any[];
          console.log("   🏫 Организации:");
          orgs.forEach(o => {
            console.log(`      - ${o.OrgName} (GUID: ${o.OrgGUID})`);
          });
        }
      }
      
      db.close();
    } catch (err) {
      console.log(`   ❌ Ошибка: ${(err as any).message}`);
    }
  });
  
  if (!foundUsers) {
    console.log("\n❌ Ни в одной базе нет пользователей!");
    console.log("\n💡 Возможные причины:");
    console.log("   1. Пользователь создан в другой инсталляции iVMS");
    console.log("   2. Данные не сохранились в базе данных");
    console.log("   3. iVMS использует сетевую базу данных");
    console.log("   4. Пользователь создан, но не сохранен");
    
    console.log("\n🔍 Что проверить:");
    console.log("   1. Откройте iVMS и проверьте, что пользователь виден в списке");
    console.log("   2. Проверьте, что изменения сохранены (нажмите Сохранить)");
    console.log("   3. Проверьте путь к базе данных в настройках iVMS");
    console.log("   4. Перезапустите iVMS и проверьте снова");
  }
}
