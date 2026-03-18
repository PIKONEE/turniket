import fs from 'fs';
import path from 'path';
import Database from "better-sqlite3";

console.log("🔍 Прямая проверка известных путей iVMS...\n");

const paths = [
  "D:\\Туриникеты\\iVMS-4200 AC\\iVMS-4200 AC Client\\Server\\iVMS-4200.PersonalManagement.S\\maintain\\PersonalManagement.benchmark",
  "D:\\Туриникеты\\Server\\iVMS-4200.PersonalManagement.S\\maintain\\PersonalManagement.benchmark",
  "D:\\Туриникеты\\iVMS-4200 AC\\iVMS-4200 AC Client\\Server\\iVMS-4200.Attendance.S\\maintain\\Attendance.benchmark",
  "D:\\Туриникеты\\Server\\iVMS-4200.Attendance.S\\maintain\\Attendance.benchmark"
];

paths.forEach((filePath, index) => {
  console.log(`${index + 1}. ${path.basename(path.dirname(filePath))}\\${path.basename(filePath)}`);
  
  if (fs.existsSync(filePath)) {
    const stats = fs.statSync(filePath);
    console.log(`   ✅ Файл существует`);
    console.log(`   📅 Изменён: ${stats.mtime.toLocaleString()}`);
    console.log(`   📦 Размер: ${Math.round(stats.size / 1024)}KB`);
    
    // Пробуем прочитать базу
    try {
      const db = new Database(filePath, { readonly: true });
      const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all() as any[];
      console.log(`   📋 Таблицы: ${tables.map(t => t.name).join(', ')}`);
      
      if (filePath.includes('PersonalManagement')) {
        try {
          const count = db.prepare("SELECT COUNT(*) as count FROM PersonnelBasic").get() as any;
          console.log(`   👥 Пользователей: ${count.count}`);
          
          if (count.count > 0) {
            const users = db.prepare("SELECT Name FROM PersonnelBasic LIMIT 5").all() as any[];
            console.log(`   📋 Первые пользователи: ${users.map(u => u.Name).join(', ')}`);
          }
        } catch (err) {
          console.log(`   ❌ Ошибка чтения пользователей: ${(err as any).message}`);
        }
      }
      
      db.close();
    } catch (err) {
      console.log(`   ❌ Ошибка открытия базы: ${(err as any).message}`);
    }
  } else {
    console.log(`   ❌ Файл не существует`);
  }
  console.log("");
});

// Ищем все папки iVMS-4200
console.log("🔍 Поиск всех папок iVMS-4200 в системе...");
const searchDir = "D:\\Туриникеты";

function findIvmsFolders(dir: string, depth: number = 0): string[] {
  if (depth > 3) return [];
  
  const results: string[] = [];
  
  try {
    const items = fs.readdirSync(dir);
    
    for (const item of items) {
      const fullPath = path.join(dir, item);
      const stats = fs.statSync(fullPath);
      
      if (stats.isDirectory()) {
        if (item.startsWith('iVMS-4200')) {
          results.push(fullPath);
        } else {
          results.push(...findIvmsFolders(fullPath, depth + 1));
        }
      }
    }
  } catch (err) {
    // Игнорируем ошибки доступа
  }
  
  return results;
}

const ivmsFolders = findIvmsFolders(searchDir);

console.log(`Найдено папок iVMS-4200: ${ivmsFolders.length}`);
ivmsFolders.forEach((folder, index) => {
  console.log(`${index + 1}. ${folder}`);
  
  // Ищем в ней папку Server или .S папки
  try {
    const items = fs.readdirSync(folder);
    const serverFolders = items.filter(item => {
      const fullPath = path.join(folder, item);
      return fs.statSync(fullPath).isDirectory() && 
             (item === 'Server' || item.endsWith('.S'));
    });
    
    if (serverFolders.length > 0) {
      console.log(`   📁 Серверные папки: ${serverFolders.join(', ')}`);
    }
  } catch (err) {
    console.log(`   ❌ Ошибка чтения папки: ${(err as any).message}`);
  }
});

console.log("\n💡 Что делать:");
console.log("1. Проверьте, в какой именно папке iVMS вы создали пользователя");
console.log("2. Убедитесь, что вы нажали 'Сохранить' в iVMS");
console.log("3. Проверьте, что пользователь виден в списке iVMS");
console.log("4. Попробуйте создать пользователя заново и сразу сохранить");
