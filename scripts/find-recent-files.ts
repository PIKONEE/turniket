import fs from 'fs';
import path from 'path';

console.log("🔍 Поиск недавно изменённых файлов в папке iVMS-4200 AC...\n");

const searchDir = "D:\\Туриникеты\\iVMS-4200 AC";
const now = Date.now();
const oneHourAgo = now - (60 * 60 * 1000); // 1 час назад

interface FileInfo {
  path: string;
  modified: Date;
  size: number;
}

function findRecentFiles(dir: string, depth: number = 0): FileInfo[] {
  if (depth > 5) return [];
  const results: FileInfo[] = [];
  
  try {
    const items = fs.readdirSync(dir);
    for (const item of items) {
      const fullPath = path.join(dir, item);
      try {
        const stats = fs.statSync(fullPath);
        if (stats.isDirectory()) {
          results.push(...findRecentFiles(fullPath, depth + 1));
        } else if (stats.mtime.getTime() > oneHourAgo) {
          // Файл изменён за последний час
          results.push({
            path: fullPath,
            modified: stats.mtime,
            size: stats.size
          });
        }
      } catch (err) {}
    }
  } catch (err) {}
  
  return results;
}

const recentFiles = findRecentFiles(searchDir);

// Сортируем по дате изменения (самые новые первые)
recentFiles.sort((a, b) => b.modified.getTime() - a.modified.getTime());

console.log(`📄 Файлы, изменённые за последний час: ${recentFiles.length}\n`);

if (recentFiles.length === 0) {
  console.log("❌ Нет недавно изменённых файлов");
  console.log("\n💡 Это значит, что iVMS не записывает данные в эту папку");
  console.log("   Возможно, iVMS использует другую папку или сетевую базу данных");
} else {
  console.log("📋 Недавно изменённые файлы:");
  recentFiles.slice(0, 20).forEach((file, index) => {
    const ext = path.extname(file.path);
    const relativePath = file.path.replace(searchDir, '');
    console.log(`${index + 1}. ${relativePath}`);
    console.log(`   📅 ${file.modified.toLocaleString()}`);
    console.log(`   📦 ${Math.round(file.size / 1024)}KB`);
    console.log("");
  });
  
  // Ищем базы данных среди недавних файлов
  const recentDbs = recentFiles.filter(f => 
    f.path.endsWith('.benchmark') || 
    f.path.endsWith('.db') || 
    f.path.endsWith('.sqlite')
  );
  
  if (recentDbs.length > 0) {
    console.log("🎯 Недавно изменённые базы данных:");
    recentDbs.forEach(db => {
      console.log(`   ${db.path}`);
    });
  }
}

// Также проверим логи iVMS
console.log("\n🔍 Поиск логов iVMS...");
const logDir = path.join(searchDir, "iVMS-4200 AC Client", "Server", "log");

if (fs.existsSync(logDir)) {
  const logFiles = fs.readdirSync(logDir)
    .filter(f => f.endsWith('.log'))
    .map(f => {
      const fullPath = path.join(logDir, f);
      const stats = fs.statSync(fullPath);
      return { name: f, modified: stats.mtime, size: stats.size };
    })
    .sort((a, b) => b.modified.getTime() - a.modified.getTime())
    .slice(0, 5);
  
  console.log(`📋 Последние логи (${logFiles.length}):`);
  logFiles.forEach(log => {
    console.log(`   ${log.name} - ${log.modified.toLocaleString()}`);
  });
}
