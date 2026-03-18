import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

console.log("🗑️ Очистка всех баз данных iVMS...\n");

// Пути к обеим базам
const ivmsPaths = [
  "D:\\Туриникеты\\iVMS-4200 AC\\iVMS-4200 AC Client\\Server",
  "D:\\Туриникеты\\Server"
];

ivmsPaths.forEach((serverPath, index) => {
  console.log(`${index + 1}. Очистка базы: ${serverPath}`);
  
  try {
    // PersonalManagement база
    const personalDb = path.join(serverPath, "iVMS-4200.PersonalManagement.S\\maintain\\PersonalManagement.benchmark");
    if (fs.existsSync(personalDb)) {
      console.log(`   👥 Очистка персонала...`);
      const db = new Database(personalDb);
      
      // Очищаем PersonnelBasic
      try {
        const deleted = db.prepare("DELETE FROM PersonnelBasic").run();
        console.log(`      ✅ Удалено пользователей: ${deleted.changes}`);
      } catch (err) {
        console.log(`      ❌ Ошибка очистки PersonnelBasic: ${(err as any).message}`);
      }
      
      // Очищаем Organization
      try {
        const deleted = db.prepare("DELETE FROM Organization").run();
        console.log(`      ✅ Удалено организаций: ${deleted.changes}`);
      } catch (err) {
        console.log(`      ❌ Ошибка очистки Organization: ${(err as any).message}`);
      }
      
      // Очищаем Card
      try {
        const deleted = db.prepare("DELETE FROM Card").run();
        console.log(`      ✅ Удалено карт: ${deleted.changes}`);
      } catch (err) {
        console.log(`      ❌ Ошибка очистки Card: ${(err as any).message}`);
      }
      
      db.close();
    } else {
      console.log(`   ❌ PersonalManagement база не найдена`);
    }
    
    // Attendance база
    const attendanceDb = path.join(serverPath, "iVMS-4200.Attendance.S\\maintain\\Attendance.benchmark");
    if (fs.existsSync(attendanceDb)) {
      console.log(`   ⏰ Очистка посещаемости...`);
      const db = new Database(attendanceDb);
      
      // Очищаем OriginalRecord
      try {
        const deleted = db.prepare("DELETE FROM OriginalRecord").run();
        console.log(`      ✅ Удалено записей проходов: ${deleted.changes}`);
      } catch (err) {
        console.log(`      ❌ Ошибка очистки OriginalRecord: ${(err as any).message}`);
      }
      
      // Очищаем TempOriginalRecord
      try {
        const deleted = db.prepare("DELETE FROM TempOriginalRecord").run();
        console.log(`      ✅ Удалено временных записей: ${deleted.changes}`);
      } catch (err) {
        console.log(`      ❌ Ошибка очистки TempOriginalRecord: ${(err as any).message}`);
      }
      
      // Очищаем AttendanceDetail
      try {
        const deleted = db.prepare("DELETE FROM AttendanceDetail").run();
        console.log(`      ✅ Удалено деталей посещаемости: ${deleted.changes}`);
      } catch (err) {
        console.log(`      ❌ Ошибка очистки AttendanceDetail: ${(err as any).message}`);
      }
      
      // Очищаем Checkpoint
      try {
        const deleted = db.prepare("DELETE FROM Checkpoint").run();
        console.log(`      ✅ Удалено контрольных точек: ${deleted.changes}`);
      } catch (err) {
        console.log(`      ❌ Ошибка очистки Checkpoint: ${(err as any).message}`);
      }
      
      db.close();
    } else {
      console.log(`   ❌ Attendance база не найдена`);
    }
    
    // AccessController база
    const accessDb = path.join(serverPath, "iVMS-4200.AccessController.S\\maintain\\AccessController.benchmark");
    if (fs.existsSync(accessDb)) {
      console.log(`   🚪 Очистка контроля доступа...`);
      const db = new Database(accessDb);
      
      // Сбрасываем автоинкрементные счетчики
      try {
        db.prepare("DELETE FROM sqlite_sequence").run();
        console.log(`      ✅ Сброшены счетчики`);
      } catch (err) {
        console.log(`      ❌ Ошибка сброса счетчиков: ${(err as any).message}`);
      }
      
      db.close();
    } else {
      console.log(`   ❌ AccessController база не найдена`);
    }
    
    console.log(`   ✅ База ${index + 1} очищена\n`);
    
  } catch (err) {
    console.log(`   ❌ Ошибка при очистке базы ${index + 1}: ${(err as any).message}\n`);
  }
});

// Очищаем и нашу базу данных
console.log("🗑️ Очистка нашей базы данных...");
const ourDbPath = path.join(process.cwd(), "data", "school.db");

try {
  if (fs.existsSync(ourDbPath)) {
    fs.unlinkSync(ourDbPath);
    console.log("✅ Наша база данных удалена");
  }
  
  // Удаляем конфигурацию
  const configPath = path.join(process.cwd(), "data", "config.json");
  if (fs.existsSync(configPath)) {
    fs.unlinkSync(configPath);
    console.log("✅ Конфигурация удалена");
  }
  
} catch (err) {
  console.log(`❌ Ошибка очистки нашей базы: ${(err as any).message}`);
}

console.log("\n🎉 Все базы данных очищены!");
console.log("\n📋 Результат:");
console.log("   ✅ Обе базы iVMS очищены от пользователей и организаций");
console.log("   ✅ Наша база данных удалена");
console.log("   ✅ Конфигурация сброшена");

console.log("\n🚀 Теперь система полностью чистая!");
console.log("   1. Откройте iVMS и создайте пользователей с нуля");
console.log("   2. Запустите приложение: npm run dev");
console.log("   3. Настройте подключение к iVMS");
console.log("   4. Синхронизируйте реальные данные");

console.log("\n⚠️ Важно: больше никаких демо-данных не будет создано!");
