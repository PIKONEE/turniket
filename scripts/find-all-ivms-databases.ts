import fs from 'fs';
import path from 'path';
import Database from "better-sqlite3";

console.log("🔍 Поиск ВСЕХ баз данных iVMS в системе...\n");

const searchPaths = [
  "D:\\Туриникеты",
  "D:\\Туриникеты\\iVMS-4200 AC",
  "D:\\Туриникеты\\iVMS-4200 AC\\iVMS-4200 AC Client",
  "D:\\Туриникеты\\Server",
  "C:\\Program Files (x86)\\iVMS-4200",
  "C:\\Program Files\\iVMS-4200"
];

function findBenchmarkFiles(dir: string, depth: number = 0): string[] {
  if (depth > 4) return []; // Ограничиваем глубину поиска
  
  const results: string[] = [];
  
  try {
    if (!fs.existsSync(dir)) return results;
    
    const items = fs.readdirSync(dir);
    
    for (const item of items) {
      const fullPath = path.join(dir, item);
      const stats = fs.statSync(fullPath);
      
      if (stats.isDirectory()) {
        // Ищем папки .S или maintain
        if (item.endsWith('.S') || item === 'maintain') {
          const maintainPath = item === 'maintain' ? fullPath : path.join(fullPath, 'maintain');
          if (fs.existsSync(maintainPath)) {
            const maintainItems = fs.readdirSync(maintainPath);
            const benchmarkFiles = maintainItems.filter(i => i.endsWith('.benchmark'));
            benchmarkFiles.forEach(file => {
              results.push(path.join(maintainPath, file));
            });
          }
        } else {
          // Рекурсивный поиск в подпапках
          results.push(...findBenchmarkFiles(fullPath, depth + 1));
        }
      }
    }
  } catch (err) {
    // Игнорируем ошибки доступа
  }
  
  return results;
}

const allBenchmarkFiles: string[] = [];

searchPaths.forEach(searchPath => {
  console.log(`📁 Поиск в: ${searchPath}`);
  const files = findBenchmarkFiles(searchPath);
  allBenchmarkFiles.push(...files);
  
  if (files.length > 0) {
    console.log(`   ✅ Найдено файлов: ${files.length}`);
    files.forEach(file => {
      const stats = fs.statSync(file);
      console.log(`      📄 ${path.basename(path.dirname(file))}\\${path.basename(file)} (${Math.round(stats.size / 1024)}KB)`);
    });
  } else {
    console.log(`   ❌ Файлы не найдены`);
  }
  console.log("");
});

if (allBenchmarkFiles.length === 0) {
  console.log("❌ Базы данных iVMS не найдены нигде!");
} else {
  console.log(`🎯 Всего найдено баз данных: ${allBenchmarkFiles.length}`);
  
  // Группируем по типам
  const personalDbs = allBenchmarkFiles.filter(f => f.includes('PersonalManagement'));
  const attendanceDbs = allBenchmarkFiles.filter(f => f.includes('Attendance'));
  const accessDbs = allBenchmarkFiles.filter(f => f.includes('AccessController'));
  
  console.log("\n📊 По типам:");
  console.log(`   👥 PersonalManagement: ${personalDbs.length}`);
  console.log(`   ⏰ Attendance: ${attendanceDbs.length}`);
  console.log(`   🚪 AccessController: ${accessDbs.length}`);
  
  if (personalDbs.length > 0) {
    console.log("\n🔍 Проверяем все PersonalManagement базы на ваших пользователей...");
    
    personalDbs.forEach((dbPath, index) => {
      try {
        const db = new Database(dbPath, { readonly: true });
        const count = db.prepare("SELECT COUNT(*) as count FROM PersonnelBasic").get() as any;
        
        console.log(`\n${index + 1}. ${path.basename(path.dirname(dbPath))}`);
        console.log(`   📁 Путь: ${dbPath}`);
        console.log(`   👥 Пользователей: ${count.count}`);
        
        if (count.count <= 10) { // Показываем детали если не много
          const users = db.prepare("SELECT Name FROM PersonnelBasic").all() as any[];
          users.forEach(u => console.log(`      - ${u.Name}`));
        }
        
        db.close();
      } catch (err) {
        console.log(`   ❌ Ошибка: ${(err as any).message}`);
      }
    });
  }
}
