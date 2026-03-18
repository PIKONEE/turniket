import fs from 'fs';
import path from 'path';
import Database from "better-sqlite3";

console.log("🔍 Глубокий поиск баз данных iVMS в папке D:\\Туриникеты\\iVMS-4200 AC...\n");

const searchDir = "D:\\Туриникеты\\iVMS-4200 AC";

function findAllBenchmarkFiles(dir: string, depth: number = 0): string[] {
  if (depth > 5) return [];
  
  const results: string[] = [];
  
  try {
    if (!fs.existsSync(dir)) return results;
    
    const items = fs.readdirSync(dir);
    
    for (const item of items) {
      const fullPath = path.join(dir, item);
      
      try {
        const stats = fs.statSync(fullPath);
        
        if (stats.isDirectory()) {
          // Рекурсивный поиск
          results.push(...findAllBenchmarkFiles(fullPath, depth + 1));
        } else if (item.endsWith('.benchmark')) {
          results.push(fullPath);
        }
      } catch (err) {
        // Игнорируем ошибки доступа
      }
    }
  } catch (err) {
    // Игнорируем ошибки доступа
  }
  
  return results;
}

const allFiles = findAllBenchmarkFiles(searchDir);

console.log(`📄 Найдено .benchmark файлов: ${allFiles.length}\n`);

// Группируем по типам
const personalFiles = allFiles.filter(f => f.toLowerCase().includes('personal'));
const attendanceFiles = allFiles.filter(f => f.toLowerCase().includes('attendance'));

console.log(`👥 PersonalManagement файлов: ${personalFiles.length}`);
console.log(`⏰ Attendance файлов: ${attendanceFiles.length}`);

// Проверяем каждый PersonalManagement файл на наличие пользователей
console.log("\n🔍 Проверяем все PersonalManagement базы на наличие пользователей:\n");

let foundUsers = false;
let foundPath = "";

personalFiles.forEach((filePath, index) => {
  console.log(`${index + 1}. ${filePath}`);
  
  const stats = fs.statSync(filePath);
  console.log(`   📦 Размер: ${Math.round(stats.size / 1024)}KB`);
  console.log(`   📅 Изменён: ${stats.mtime.toLocaleString()}`);
  
  try {
    const db = new Database(filePath, { readonly: true });
    
    // Проверяем таблицы
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all() as any[];
    
    // Ищем таблицу с пользователями
    const hasPersonnelBasic = tables.some(t => t.name === 'PersonnelBasic');
    const hasOrganization = tables.some(t => t.name === 'Organization');
    
    if (hasPersonnelBasic) {
      const userCount = db.prepare("SELECT COUNT(*) as count FROM PersonnelBasic").get() as any;
      console.log(`   👥 Пользователей: ${userCount.count}`);
      
      if (userCount.count > 0) {
        foundUsers = true;
        foundPath = filePath;
        
        const users = db.prepare("SELECT Name, OrgGUID, SN FROM PersonnelBasic").all() as any[];
        console.log(`   📋 Пользователи:`);
        users.forEach(u => {
          console.log(`      - ${u.Name} (SN: ${u.SN || 'нет'})`);
        });
      }
    }
    
    if (hasOrganization) {
      const orgCount = db.prepare("SELECT COUNT(*) as count FROM Organization").get() as any;
      console.log(`   🏫 Организаций: ${orgCount.count}`);
      
      if (orgCount.count > 0) {
        const orgs = db.prepare("SELECT OrgName, OrgGUID FROM Organization").all() as any[];
        console.log(`   📋 Организации:`);
        orgs.forEach(o => {
          console.log(`      - ${o.OrgName}`);
        });
      }
    }
    
    db.close();
    
  } catch (err) {
    console.log(`   ❌ Ошибка: ${(err as any).message}`);
  }
  
  console.log("");
});

if (foundUsers) {
  console.log("🎉 НАЙДЕНЫ ПОЛЬЗОВАТЕЛИ!");
  console.log(`📁 Путь к базе: ${foundPath}`);
  
  // Извлекаем путь к папке Server
  const serverPath = path.dirname(path.dirname(foundPath));
  console.log(`\n💡 Используйте этот путь в настройках:`);
  console.log(`   ${serverPath}`);
} else {
  console.log("❌ Пользователи не найдены ни в одной базе данных");
  console.log("\n💡 Возможные причины:");
  console.log("   1. Пользователь создан, но не сохранён");
  console.log("   2. iVMS использует другую папку для хранения данных");
  console.log("   3. Данные хранятся в сетевой базе данных");
}
