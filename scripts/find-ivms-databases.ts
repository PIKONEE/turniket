import fs from 'fs';
import path from 'path';

console.log("🔍 Поиск баз данных iVMS...\n");

// Проверяем указанный путь
const userPath = "D:\\Туриникеты\\iVMS-4200 AC\\iVMS-4200 AC Client\\Server";
console.log(`📁 Проверяем путь: ${userPath}`);

if (fs.existsSync(userPath)) {
  console.log("✅ Путь существует");
  
  try {
    const items = fs.readdirSync(userPath);
    console.log("\n📂 Содержимое папки:");
    items.forEach(item => {
      const fullPath = path.join(userPath, item);
      const stats = fs.statSync(fullPath);
      if (stats.isDirectory()) {
        console.log(`   📁 ${item}/`);
      } else {
        console.log(`   📄 ${item}`);
      }
    });
    
    // Ищем папки с .S на конце
    const serverFolders = items.filter(item => {
      const fullPath = path.join(userPath, item);
      return fs.statSync(fullPath).isDirectory() && item.endsWith('.S');
    });
    
    console.log(`\n🎯 Найдено серверных папок: ${serverFolders.length}`);
    serverFolders.forEach(folder => {
      console.log(`   📁 ${folder}`);
      
      const maintainPath = path.join(userPath, folder, 'maintain');
      if (fs.existsSync(maintainPath)) {
        const maintainItems = fs.readdirSync(maintainPath);
        const benchmarkFiles = maintainItems.filter(item => item.endsWith('.benchmark'));
        
        console.log(`      📄 Базы данных (${benchmarkFiles.length}):`);
        benchmarkFiles.forEach(file => {
          const filePath = path.join(maintainPath, file);
          const stats = fs.statSync(filePath);
          console.log(`         - ${file} (${Math.round(stats.size / 1024)}KB)`);
        });
      }
    });
    
  } catch (err) {
    console.log(`❌ Ошибка чтения папки: ${(err as any).message}`);
  }
} else {
  console.log("❌ Указанный путь не существует");
}

// Также проверяем стандартный путь
const standardPath = "D:\\Туриникеты\\Server";
console.log(`\n📁 Проверяем стандартный путь: ${standardPath}`);

if (fs.existsSync(standardPath)) {
  console.log("✅ Стандартный путь существует");
  
  try {
    const items = fs.readdirSync(standardPath);
    const serverFolders = items.filter(item => {
      const fullPath = path.join(standardPath, item);
      return fs.statSync(fullPath).isDirectory() && item.endsWith('.S');
    });
    
    console.log(`🎯 Найдено серверных папок: ${serverFolders.length}`);
    serverFolders.forEach(folder => {
      console.log(`   📁 ${folder}`);
      
      const maintainPath = path.join(standardPath, folder, 'maintain');
      if (fs.existsSync(maintainPath)) {
        const maintainItems = fs.readdirSync(maintainPath);
        const benchmarkFiles = maintainItems.filter(item => item.endsWith('.benchmark'));
        
        console.log(`      📄 Базы данных (${benchmarkFiles.length}):`);
        benchmarkFiles.forEach(file => {
          const filePath = path.join(maintainPath, file);
          const stats = fs.statSync(filePath);
          console.log(`         - ${file} (${Math.round(stats.size / 1024)}KB)`);
        });
      }
    });
    
  } catch (err) {
    console.log(`❌ Ошибка чтения папки: ${(err as any).message}`);
  }
} else {
  console.log("❌ Стандартный путь не существует");
}

console.log("\n💡 Рекомендация:");
console.log("Используйте путь к папке, которая содержит папки с расширением .S");
