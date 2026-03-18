import fs from 'fs';
import path from 'path';
import Database from "better-sqlite3";

console.log("🔍 Проверка папки UserData...\n");

const userDataDir = "D:\\Туриникеты\\iVMS-4200 AC\\UserData";

if (!fs.existsSync(userDataDir)) {
  console.log("❌ Папка UserData не найдена");
  process.exit(1);
}

console.log("✅ Папка UserData найдена");

// Ищем все файлы в UserData
function findAllFiles(dir: string, depth: number = 0): string[] {
  if (depth > 3) return [];
  const results: string[] = [];
  
  try {
    const items = fs.readdirSync(dir);
    for (const item of items) {
      const fullPath = path.join(dir, item);
      try {
        const stats = fs.statSync(fullPath);
        if (stats.isDirectory()) {
          results.push(...findAllFiles(fullPath, depth + 1));
        } else {
          results.push(fullPath);
        }
      } catch (err) {}
    }
  } catch (err) {}
  
  return results;
}

const allFiles = findAllFiles(userDataDir);

console.log(`📄 Всего файлов в UserData: ${allFiles.length}\n`);

// Ищем файлы, которые могут быть базами данных
const potentialDbs = allFiles.filter(f => {
  const ext = path.extname(f).toLowerCase();
  const name = path.basename(f).toLowerCase();
  return ext === '' || ext === '.db' || ext === '.sqlite' || ext === '.benchmark' ||
         name.includes('personal') || name.includes('person');
});

console.log(`🎯 Потенциальные базы данных: ${potentialDbs.length}\n`);

potentialDbs.forEach((filePath, index) => {
  const stats = fs.statSync(filePath);
  const relativePath = filePath.replace(userDataDir, '');
  
  console.log(`${index + 1}. ${relativePath}`);
  console.log(`   📦 Размер: ${Math.round(stats.size / 1024)}KB`);
  console.log(`   📅 Изменён: ${stats.mtime.toLocaleString()}`);
  
  // Пробуем открыть как SQLite базу
  try {
    const db = new Database(filePath, { readonly: true });
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all() as any[];
    
    console.log(`   ✅ Это SQLite база данных!`);
    console.log(`   📋 Таблицы: ${tables.map(t => t.name).join(', ')}`);
    
    // Ищем таблицы с пользователями
    const personTables = tables.filter(t => 
      t.name.toLowerCase().includes('person') ||
      t.name.toLowerCase().includes('org') ||
      t.name.toLowerCase().includes('user')
    );
    
    personTables.forEach(table => {
      try {
        const count = db.prepare(`SELECT COUNT(*) as count FROM "${table.name}"`).get() as any;
        console.log(`   📊 ${table.name}: ${count.count} записей`);
        
        if (count.count > 0) {
          const rows = db.prepare(`SELECT * FROM "${table.name}" LIMIT 5`).all() as any[];
          console.log(`   📋 Данные:`);
          rows.forEach(row => {
            const nameField = Object.keys(row).find(k => 
              k.toLowerCase().includes('name') || k.toLowerCase() === 'name'
            );
            if (nameField) {
              console.log(`      - ${row[nameField]}`);
            } else {
              console.log(`      - ${JSON.stringify(row).substring(0, 80)}...`);
            }
          });
        }
      } catch (err) {}
    });
    
    db.close();
  } catch (err) {
    // Не SQLite база
  }
  
  console.log("");
});
