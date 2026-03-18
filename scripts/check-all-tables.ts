import fs from 'fs';
import path from 'path';
import Database from "better-sqlite3";

console.log("🔍 Проверка ВСЕХ таблиц во ВСЕХ базах данных...\n");

const searchDir = "D:\\Туриникеты\\iVMS-4200 AC";

function findAllBenchmarkFiles(dir: string, depth: number = 0): string[] {
  if (depth > 5) return [];
  const results: string[] = [];
  
  try {
    const items = fs.readdirSync(dir);
    for (const item of items) {
      const fullPath = path.join(dir, item);
      try {
        const stats = fs.statSync(fullPath);
        if (stats.isDirectory()) {
          results.push(...findAllBenchmarkFiles(fullPath, depth + 1));
        } else if (item.endsWith('.benchmark')) {
          results.push(fullPath);
        }
      } catch (err) {}
    }
  } catch (err) {}
  
  return results;
}

const allFiles = findAllBenchmarkFiles(searchDir);

console.log(`📄 Найдено .benchmark файлов: ${allFiles.length}\n`);

let foundData = false;

allFiles.forEach((filePath, index) => {
  try {
    const db = new Database(filePath, { readonly: true });
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all() as any[];
    
    // Ищем таблицы с пользователями или организациями
    const interestingTables = tables.filter(t => 
      t.name.toLowerCase().includes('person') ||
      t.name.toLowerCase().includes('org') ||
      t.name.toLowerCase().includes('user') ||
      t.name.toLowerCase().includes('employee') ||
      t.name.toLowerCase().includes('staff') ||
      t.name.toLowerCase().includes('member')
    );
    
    if (interestingTables.length > 0) {
      console.log(`\n${index + 1}. ${path.basename(filePath)}`);
      console.log(`   📁 ${filePath}`);
      
      interestingTables.forEach(table => {
        try {
          const count = db.prepare(`SELECT COUNT(*) as count FROM "${table.name}"`).get() as any;
          console.log(`   📋 ${table.name}: ${count.count} записей`);
          
          if (count.count > 0) {
            foundData = true;
            
            // Показываем первые записи
            const rows = db.prepare(`SELECT * FROM "${table.name}" LIMIT 3`).all() as any[];
            rows.forEach(row => {
              // Ищем поле с именем
              const nameField = Object.keys(row).find(k => 
                k.toLowerCase().includes('name') || 
                k.toLowerCase().includes('имя')
              );
              if (nameField) {
                console.log(`      - ${row[nameField]}`);
              } else {
                console.log(`      - ${JSON.stringify(row).substring(0, 100)}...`);
              }
            });
          }
        } catch (err) {}
      });
    }
    
    db.close();
  } catch (err) {}
});

if (!foundData) {
  console.log("\n❌ Данные о пользователях не найдены ни в одной базе");
  console.log("\n💡 Проверьте:");
  console.log("   1. Сохранили ли вы пользователя в iVMS (кнопка Сохранить)?");
  console.log("   2. Виден ли пользователь в списке iVMS после перезапуска?");
  console.log("   3. Возможно, iVMS хранит данные в другом месте");
} else {
  console.log("\n🎉 Данные найдены!");
}
