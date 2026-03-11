const Database = require("better-sqlite3");
const path = require("path");
const { v4: uuid } = require("uuid");
const fs = require("fs");

const dataDir = path.join(__dirname, "..", "data");
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const dbPath = path.join(dataDir, "school.db");
if (fs.existsSync(dbPath)) fs.unlinkSync(dbPath);

const db = new Database(dbPath);
db.pragma("journal_mode = WAL");

db.exec(`
  CREATE TABLE IF NOT EXISTS classes (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    grade INTEGER NOT NULL,
    schedule_start TEXT DEFAULT '08:00',
    schedule_end TEXT DEFAULT '14:00',
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    ivms_id TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('student','teacher','staff')),
    class_id TEXT REFERENCES classes(id),
    phone TEXT,
    email TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS schedules (
    id TEXT PRIMARY KEY,
    target_type TEXT NOT NULL CHECK(target_type IN ('user','class','default')),
    target_id TEXT,
    day_of_week INTEGER NOT NULL,
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL REFERENCES users(id),
    timestamp TEXT NOT NULL,
    direction TEXT NOT NULL CHECK(direction IN ('in','out')),
    gate_id TEXT,
    source TEXT DEFAULT 'ivms',
    raw_data TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS gates (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    location TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_events_user ON events(user_id);
  CREATE INDEX IF NOT EXISTS idx_events_ts ON events(timestamp);
  CREATE INDEX IF NOT EXISTS idx_users_type ON users(type);
  CREATE INDEX IF NOT EXISTS idx_users_class ON users(class_id);
  CREATE INDEX IF NOT EXISTS idx_users_ivms ON users(ivms_id);
`);

// Gates
const gates = [
  { id: "gate1", name: "Главный вход", location: "Корпус А" },
  { id: "gate2", name: "Боковой вход", location: "Корпус Б" },
];
const insertGate = db.prepare("INSERT INTO gates (id, name, location) VALUES (?, ?, ?)");
for (const g of gates) insertGate.run(g.id, g.name, g.location);

// Classes
const classData: { id: string; name: string; grade: number; start: string; end: string }[] = [];
for (let grade = 1; grade <= 11; grade++) {
  const sections = grade <= 4 ? ["А", "Б", "В"] : ["А", "Б"];
  for (const s of sections) {
    const id = uuid();
    const name = `${grade}${s}`;
    const start = grade <= 4 ? "08:00" : "08:30";
    const end = grade <= 4 ? "12:30" : "14:00";
    classData.push({ id, name, grade, start, end });
  }
}
const insertClass = db.prepare("INSERT INTO classes (id, name, grade, schedule_start, schedule_end) VALUES (?, ?, ?, ?, ?)");
for (const c of classData) insertClass.run(c.id, c.name, c.grade, c.start, c.end);

// First & last names
const firstNames = [
  "Алексей", "Дмитрий", "Иван", "Артём", "Максим", "Никита", "Егор", "Михаил", "Даниил", "Андрей",
  "Анна", "Мария", "Елена", "Ольга", "Екатерина", "Софья", "Дарья", "Полина", "Виктория", "Алиса",
];
const lastNames = [
  "Иванов", "Петров", "Сидоров", "Козлов", "Смирнов", "Кузнецов", "Попов", "Соколов", "Лебедев", "Новиков",
  "Морозов", "Волков", "Зайцев", "Павлов", "Семёнов", "Голубев", "Виноградов", "Богданов", "Воробьёв", "Фёдоров",
  "Михайлов", "Беляев", "Тарасов", "Белов", "Комаров", "Орлов", "Киселёв", "Макаров", "Андреев", "Ковалёв",
];
const teacherFirstNames = [
  "Наталья", "Татьяна", "Светлана", "Ирина", "Людмила", "Галина", "Марина", "Валентина", "Оксана", "Елена",
  "Сергей", "Александр", "Владимир", "Николай", "Павел",
];

function rnd(arr: any[]) { return arr[Math.floor(Math.random() * arr.length)]; }
function rndInt(min: number, max: number) { return Math.floor(Math.random() * (max - min + 1)) + min; }

// Students
const students: { id: string; ivms_id: string; name: string; class_id: string }[] = [];
const insertUser = db.prepare("INSERT INTO users (id, ivms_id, name, type, class_id) VALUES (?, ?, ?, ?, ?)");

let cardNo = 1000;
for (const cls of classData) {
  const count = rndInt(20, 30);
  for (let i = 0; i < count; i++) {
    const id = uuid();
    const ivms_id = `CARD${String(cardNo++).padStart(4, "0")}`;
    const name = `${rnd(lastNames)} ${rnd(firstNames)}`;
    insertUser.run(id, ivms_id, name, "student", cls.id);
    students.push({ id, ivms_id, name, class_id: cls.id });
  }
}

// Teachers
const teachers: { id: string; ivms_id: string; name: string }[] = [];
for (let i = 0; i < 30; i++) {
  const id = uuid();
  const ivms_id = `TEACH${String(i + 1).padStart(3, "0")}`;
  const name = `${rnd(lastNames)} ${rnd(teacherFirstNames)}`;
  insertUser.run(id, ivms_id, name, "teacher", null);
  teachers.push({ id, ivms_id, name });
}

// Generate events for the last 14 days
const insertEvent = db.prepare("INSERT INTO events (user_id, timestamp, direction, gate_id, source) VALUES (?, ?, ?, ?, 'seed')");

const today = new Date();
const tx = db.transaction(() => {
  for (let dayOffset = 13; dayOffset >= 0; dayOffset--) {
    const d = new Date(today);
    d.setDate(d.getDate() - dayOffset);
    const dow = d.getDay();
    if (dow === 0 || dow === 6) continue; // skip weekends

    const dateStr = d.toISOString().slice(0, 10);

    // Student events
    for (const st of students) {
      if (Math.random() < 0.05) continue; // 5% absent

      const cls = classData.find((c) => c.id === st.class_id)!;
      const [sh, sm] = cls.start.split(":").map(Number);
      const [eh, em] = cls.end.split(":").map(Number);

      // Arrival: mostly on time, some late
      let arrH = sh, arrM = sm;
      const r = Math.random();
      if (r < 0.7) {
        // on time or early
        arrM -= rndInt(0, 15);
      } else if (r < 0.9) {
        // slightly late
        arrM += rndInt(1, 15);
      } else {
        // very late
        arrM += rndInt(15, 45);
      }
      if (arrM < 0) { arrH--; arrM += 60; }
      if (arrM >= 60) { arrH++; arrM -= 60; }
      const arrTime = `${dateStr} ${String(arrH).padStart(2, "0")}:${String(arrM).padStart(2, "0")}:${String(rndInt(0, 59)).padStart(2, "0")}`;

      // Departure
      let depH = eh, depM = em;
      const r2 = Math.random();
      if (r2 < 0.8) {
        depM += rndInt(0, 10);
      } else if (r2 < 0.95) {
        depM -= rndInt(5, 20); // early leave
      } else {
        depM += rndInt(10, 60); // stayed late
      }
      if (depM < 0) { depH--; depM += 60; }
      if (depM >= 60) { depH++; depM -= 60; }
      const depTime = `${dateStr} ${String(depH).padStart(2, "0")}:${String(depM).padStart(2, "0")}:${String(rndInt(0, 59)).padStart(2, "0")}`;

      const gate = rnd(gates).id;
      insertEvent.run(st.id, arrTime, "in", gate);
      insertEvent.run(st.id, depTime, "out", gate);
    }

    // Teacher events
    for (const t of teachers) {
      if (Math.random() < 0.03) continue; // 3% absent

      let arrH = 7, arrM = rndInt(30, 58);
      if (Math.random() < 0.15) {
        arrH = 8;
        arrM = rndInt(0, 20);
      }
      const arrTime = `${dateStr} ${String(arrH).padStart(2, "0")}:${String(arrM).padStart(2, "0")}:${String(rndInt(0, 59)).padStart(2, "0")}`;

      let depH = 17, depM = rndInt(0, 30);
      if (Math.random() < 0.25) {
        depH = 18;
        depM = rndInt(0, 30);
      } else if (Math.random() < 0.1) {
        depH = 16;
        depM = rndInt(0, 59);
      }
      const depTime = `${dateStr} ${String(depH).padStart(2, "0")}:${String(depM).padStart(2, "0")}:${String(rndInt(0, 59)).padStart(2, "0")}`;

      const gate = rnd(gates).id;
      insertEvent.run(t.id, arrTime, "in", gate);
      insertEvent.run(t.id, depTime, "out", gate);
    }
  }
});
tx();

const totalStudents = db.prepare("SELECT COUNT(*) as cnt FROM users WHERE type='student'").get() as any;
const totalTeachers = db.prepare("SELECT COUNT(*) as cnt FROM users WHERE type='teacher'").get() as any;
const totalClasses = db.prepare("SELECT COUNT(*) as cnt FROM classes").get() as any;
const totalEvents = db.prepare("SELECT COUNT(*) as cnt FROM events").get() as any;

console.log("✅ Seed completed!");
console.log(`   Classes:  ${totalClasses.cnt}`);
console.log(`   Students: ${totalStudents.cnt}`);
console.log(`   Teachers: ${totalTeachers.cnt}`);
console.log(`   Events:   ${totalEvents.cnt}`);
