import fs from 'fs';
import path from 'path';

console.log("🔍 Поиск самых свежих баз данных iVMS...\n");

function findBenchmarkFiles(dir: string): Array<{path: string, modified: Date, size: number}> {
  const results: Array<{path: string, modified: Date, size: number}> = [];
  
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
            const maintainItems = fs.readdirSync(maintainPath);
            const benchmarkFiles = maintainItems.filter(i => i.endsWith('.benchmark'));
            
            benchmarkFiles.forEach(file => {
              const filePath = path.join(maintainPath, file);
              const fileStats = fs.statSync(filePath);
              results.push({
                path: filePath,
                modified: fileStats.mtime,
                size: fileStats.size
              });
            });
          }
        } else if (item === 'maintain') {
          // Прямая папка maintain
          const maintainItems = fs.readdirSync(fullPath);
          const benchmarkFiles = maintainItems.filter(i => i.endsWith('.benchmark'));
          
          benchmarkFiles.forEach(file => {
            const filePath = path.join(fullPath, file);
            const fileStats = fs.statSync(filePath);
            results.push({
              path: filePath,
              modified: fileStats.mtime,
              size: fileStats.size
            });
          });
        }
      }
    }
  } catch (err) {
    // Игнорируем ошибки доступа
  }
  
  return results;
}

const searchPaths = [
  "D:\\Туриникеты",
  "C:\\Program Files (x86)\\iVMS-4200",
  "C:\\Program Files\\iVMS-4200"
];

const allFiles: Array<{path: string, modified: Date, size: number}> = [];

searchPaths.forEach(searchPath => {
  console.log(`📁 Поиск в: ${searchPath}`);
  const files = findBenchmarkFiles(searchPath);
  allFiles.push(...files);
  console.log(`   ✅ Найдено файлов: ${files.length}`);
});

if (allFiles.length === 0) {
  console.log("❌ Базы данных не найдены!");
} else {
  console.log(`\n🎯 Всего найдено файлов: ${allFiles.length}`);
  
  // Группируем по типам и сортируем по дате изменения
  const personalFiles = allFiles
    .filter(f => f.path.includes('PersonalManagement'))
    .sort((a, b) => b.modified.getTime() - a.modified.getTime());
    
  const attendanceFiles = allFiles
    .filter(f => f.path.includes('Attendance'))
    .sort((a, b) => b.modified.getTime() - a.modified.getTime());
  
  console.log("\n👥 PersonalManagement базы (от самой новой):");
  personalFiles.forEach((file, index) => {
    console.log(`${index + 1}. ${file.path}`);
    console.log(`   📅 Изменена: ${file.modified.toLocaleString()}`);
    console.log(`   📦 Размер: ${Math.round(file.size / 1024)}KB`);
    console.log("");
  });
  
  console.log("⏰ Attendance базы (от самой новой):");
  attendanceFiles.forEach((file, index) => {
    console.log(`${index + 1}. ${file.path}`);
    console.log(`   📅 Изменена: ${file.modified.toLocaleString()}`);
    console.log(`   📦 Размер: ${Math.round(file.size / 1024)}KB`);
    console.log("");
  });
  
  if (personalFiles.length > 0) {
    console.log("💡 Рекомендация:");
    console.log(`Используйте самую новую PersonalManagement базу:`);
    console.log(`${personalFiles[0].path}`);
    console.log(`Дата изменения: ${personalFiles[0].modified.toLocaleString()}`);
    
    // Извлекаем путь к папке Server
    const serverPath = path.dirname(path.dirname(personalFiles[0].path));
    console.log(`\nПуть к папке Server для настройки:`);
    console.log(`${serverPath}`);
  }
}
