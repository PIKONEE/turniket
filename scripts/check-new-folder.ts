import fs from 'fs';
import path from 'path';
import Database from "better-sqlite3";

console.log("🔍 Проверка папки 'Новая папка'...\n");

const newFolderPath = "D:\\Туриникеты\\Новая папка";

if (fs.existsSync(newFolderPath)) {
  console.log("✅ Папка 'Новая папка' существует");
  
  // Ищем базы данных
  const items = fs.readdirSync(newFolderPath);
  const ivmsFolders = items.filter(item => item.startsWith('iVMS-4200'));
  
  console.log(`📁 Найдено iVMS папок: ${ivmsFolders.length}`);
  
  ivmsFolders.forEach(folder => {
    const folderPath = path.join(newFolderPath, folder);
    console.log(`\n📂 Проверка: ${folder}`);
    
    // Ищем .benchmark файлы
    try {
      const subItems = fs.readdirSync(folderPath);
      const benchmarkFiles = subItems.filter(item => item.endsWith('.benchmark'));
      
      if (benchmarkFiles.length > 0) {
        console.log(`   📄 Найдено .benchmark файлов: ${benchmarkFiles.length}`);
        
        benchmarkFiles.forEach(file => {
          const filePath = path.join(folderPath, file);
          const stats = fs.statSync(filePath);
          console.log(`      - ${file} (${Math.round(stats.size / 1024)}KB, изменён: ${stats.mtime.toLocaleString()})`);
          
          // Пробуем прочитать базу
          try {
            const db = new Database(filePath, { readonly: true });
            
            if (file.includes('PersonalManagement')) {
              try {
                const count = db.prepare("SELECT COUNT(*) as count FROM PersonnelBasic").get() as any;
                console.log(`         👥 Пользователей: ${count.count}`);
                
                if (count.count > 0) {
                  const users = db.prepare("SELECT Name, OrgGUID FROM PersonnelBasic LIMIT 3").all() as any[];
                  console.log(`         📋 Пользователи: ${users.map(u => u.Name).join(', ')}`);
                  
                  // Показываем организации
                  const orgCount = db.prepare("SELECT COUNT(*) as count FROM Organization").get() as any;
                  if (orgCount.count > 0) {
                    const orgs = db.prepare("SELECT OrgName, OrgGUID FROM Organization").all() as any[];
                    console.log(`         🏫 Организации: ${orgs.map(o => o.OrgName).join(', ')}`);
                  }
                }
              } catch (err) {
                console.log(`         ❌ Ошибка чтения пользователей: ${(err as any).message}`);
              }
            }
            
            db.close();
          } catch (err) {
            console.log(`         ❌ Ошибка открытия базы: ${(err as any).message}`);
          }
        });
      } else {
        console.log(`   ❌ .benchmark файлы не найдены`);
      }
    } catch (err) {
      console.log(`   ❌ Ошибка чтения папки: ${(err as any).message}`);
    }
  });
  
} else {
  console.log("❌ Папка 'Новая папка' не существует");
}

console.log("\n💡 Если пользователь не найден нигде:");
console.log("1. Возможно, вы создали его в iVMS клиенте, но не сохранили");
console.log("2. Попробуйте создать пользователя заново прямо сейчас");
console.log("3. Сразу после создания нажмите 'Сохранить'");
console.log("4. Проверьте, что пользователь появляется в списке");
console.log("5. Затем сразу запустите синхронизацию");
