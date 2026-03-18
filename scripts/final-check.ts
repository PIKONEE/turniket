import fs from 'fs';
import path from 'path';
import Database from "better-sqlite3";

console.log("🔍 Финальная проверка ВСЕХ .benchmark файлов на диске D:\\Туриникеты...\n");

const searchDir = "D:\\Туриникеты";

function findBenchmarkFiles(dir: string, depth: number = 0): string[] {
  if (depth > 6) return [];
  const results: string[] = [];
  
  try {
    const items = fs.readdirSync(dir);
    for (const item of items) {
      const fullPath = path.join(dir, item);
      try {
        const stats = fs.statSync(fullPath);
        if (stats.isDirectory()) {
          results.push(...findBenchmarkFiles(fullPath, depth + 1));
        } else if (item.endsWith('.benchmark')) {
          results.push(fullPath);
        }
      } catch (err) {}
    }
  } catch (err) {}
  
  return results;
}

const allFiles = findBenchmarkFiles(searchDir);
console.log(`📄 Найдено .benchmark файлов: ${allFiles.length}\n`);

// Проверяем каждый файл на наличие пользователей
let foundUsers = false;
let foundPath = "";

allFiles.forEach((filePath) => {
  try {
    const db = new Database(filePath, { readonly: true });
    
    // Проверяем, есть ли таблица PersonnelBasic
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='PersonnelBasic'").all() as any[];
    
    if (tables.length > 0) {
      const count = db.prepare("SELECT COUNT(*) as count FROM PersonnelBasic").get() as any;
      
      if (count.count > 0) {
        foundUsers = true;
        foundPath = filePath;
        
        console.log(`🎉 НАЙДЕНЫ ПОЛЬЗОВАТЕЛИ!`);
        console.log(`📁 Путь: ${filePath}`);
        console.log(`👥 Количество: ${count.count}`);
        
        const users = db.prepare("SELECT Name, OrgGUID FROM PersonnelBasic").all() as any[];
        console.log(`📋 Пользователи:`);
        users.forEach(u => console.log(`   - ${u.Name}`));
        
        // Проверяем организации
        const orgCount = db.prepare("SELECT COUNT(*) as count FROM Organization").get() as any;
        if (orgCount.count > 0) {
          const orgs = db.prepare("SELECT OrgName FROM Organization").all() as any[];
          console.log(`🏫 Организации:`);
          orgs.forEach(o => console.log(`   - ${o.OrgName}`));
        }
        
        console.log("");
      }
    }
    
    db.close();
  } catch (err) {
    // Не SQLite или ошибка доступа
  }
});

if (!foundUsers) {
  console.log("❌ Пользователи НЕ НАЙДЕНЫ ни в одном .benchmark файле\n");
  console.log("💡 Выводы:");
  console.log("   1. iVMS хранит данные в зашифрованном формате");
  console.log("   2. Или данные хранятся на сервере/в сети");
  console.log("   3. Или пользователь не был сохранён в iVMS");
  console.log("");
  console.log("🔧 Что можно сделать:");
  console.log("   1. Проверьте, виден ли пользователь в iVMS после перезапуска");
  console.log("   2. Попробуйте экспортировать данные из iVMS в CSV");
  console.log("   3. Используйте функцию импорта CSV в нашем приложении");
} else {
  // Извлекаем путь к папке Server
  const serverPath = path.dirname(path.dirname(foundPath));
  console.log(`\n💡 Используйте этот путь в настройках приложения:`);
  console.log(`   ${serverPath}`);
}
