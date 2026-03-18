import Database from "better-sqlite3";
import path from "path";

const DB_PATH = path.join(process.cwd(), "data", "school.db");

console.log("Проверка структуры таблицы classes...");

try {
  const db = new Database(DB_PATH);
  
  const pragma = db.prepare("PRAGMA table_info(classes)").all() as any[];
  console.log("Структура таблицы classes:");
  pragma.forEach(col => {
    const nullable = col.notnull ? "NOT NULL" : "NULL";
    const def = col.dflt_value ? `DEFAULT ${col.dflt_value}` : "";
    console.log(`  ${col.name} ${col.type} ${nullable} ${def}`);
  });
  
  db.close();
  
} catch (err) {
  console.log(`Ошибка: ${(err as any).message}`);
}
