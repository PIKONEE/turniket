import Database from "better-sqlite3";
import path from "path";

const DB_PATH = path.join(process.cwd(), "data", "school.db");

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!_db) {
    const fs = require("fs");
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    _db = new Database(DB_PATH);
    _db.pragma("journal_mode = WAL");
    _db.pragma("foreign_keys = ON");
    initSchema(_db);
  }
  return _db;
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS classes (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      grade INTEGER NOT NULL,
      section TEXT NOT NULL DEFAULT '',
      schedule_start TEXT NOT NULL DEFAULT '08:00',
      schedule_end TEXT NOT NULL DEFAULT '14:00',
      created_at TEXT DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      ivms_id TEXT UNIQUE,
      name TEXT NOT NULL,
      type TEXT CHECK(type IN ('student','teacher','staff')) NOT NULL,
      class_id TEXT,
      phone TEXT DEFAULT '',
      email TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS schedules (
      id TEXT PRIMARY KEY,
      target_type TEXT CHECK(target_type IN ('class','user')) NOT NULL,
      target_id TEXT NOT NULL,
      day_of_week INTEGER CHECK(day_of_week BETWEEN 1 AND 7) NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      direction TEXT CHECK(direction IN ('in','out')) NOT NULL,
      gate_id TEXT DEFAULT '',
      source TEXT DEFAULT 'ivms',
      raw_data TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS gates (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      location TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS attendance_details (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      date TEXT NOT NULL,
      check_in TEXT,
      check_out TEXT,
      late_minutes INTEGER DEFAULT 0,
      early_leave_minutes INTEGER DEFAULT 0,
      status TEXT DEFAULT 'present',
      is_holiday INTEGER DEFAULT 0,
      is_weekend INTEGER DEFAULT 0,
      ivms_shift_id TEXT,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      UNIQUE(user_id, date)
    );

    CREATE INDEX IF NOT EXISTS idx_events_user ON events(user_id);
    CREATE INDEX IF NOT EXISTS idx_events_ts ON events(timestamp);
    CREATE INDEX IF NOT EXISTS idx_events_dir ON events(direction);
    CREATE INDEX IF NOT EXISTS idx_users_type ON users(type);
    CREATE INDEX IF NOT EXISTS idx_users_class ON users(class_id);
    CREATE INDEX IF NOT EXISTS idx_schedules_target ON schedules(target_type, target_id);
    CREATE INDEX IF NOT EXISTS idx_att_details_user ON attendance_details(user_id);
    CREATE INDEX IF NOT EXISTS idx_att_details_date ON attendance_details(date);
  `);

  // Миграции: добавить колонки если не существуют
  try {
    db.exec(`ALTER TABLE classes ADD COLUMN ivms_org_guid TEXT DEFAULT ''`);
  } catch {}
  try {
    db.exec(`ALTER TABLE events ADD COLUMN ivms_record_id TEXT DEFAULT ''`);
  } catch {}
  // Уникальный индекс для предотвращения дублей при синхронизации
  try {
    db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS idx_events_dedup ON events(user_id, timestamp, direction)`);
  } catch {}
}

// =================== QUERY HELPERS ===================

export function getTodayStr(): string {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

export function nowStr(): string {
  return new Date().toISOString().replace("T", " ").slice(0, 19);
}

export function getScheduleForUser(userId: string, dayOfWeek: number) {
  const db = getDb();
  let sched = db
    .prepare(
      `SELECT * FROM schedules WHERE target_type='user' AND target_id=? AND day_of_week=?`
    )
    .get(userId, dayOfWeek) as any;

  if (!sched) {
    const user = db
      .prepare(`SELECT class_id FROM users WHERE id=?`)
      .get(userId) as any;
    if (user?.class_id) {
      sched = db
        .prepare(
          `SELECT * FROM schedules WHERE target_type='class' AND target_id=? AND day_of_week=?`
        )
        .get(user.class_id, dayOfWeek) as any;
    }
  }

  if (!sched) {
    const user = db
      .prepare(`SELECT class_id, type FROM users WHERE id=?`)
      .get(userId) as any;
    if (user?.class_id) {
      const cls = db
        .prepare(`SELECT schedule_start, schedule_end FROM classes WHERE id=?`)
        .get(user.class_id) as any;
      if (cls)
        return { start_time: cls.schedule_start, end_time: cls.schedule_end };
    }
    if (user?.type === "teacher")
      return { start_time: "08:00", end_time: "17:00" };
    return { start_time: "08:00", end_time: "14:00" };
  }
  return sched;
}

export interface DashboardStats {
  totalStudents: number;
  totalTeachers: number;
  insideNow: number;
  arrivedToday: number;
  lateToday: number;
  absentToday: number;
  earlyLeaveToday: number;
  lateList: any[];
  absentList: any[];
  insideList: any[];
}

export function getDashboardStats(date?: string): DashboardStats {
  const db = getDb();
  const today = date || getTodayStr();
  const dayOfWeek = new Date(today).getDay() || 7;

  const totalStudents =
    (db.prepare(`SELECT COUNT(*) as c FROM users WHERE type='student'`).get() as any)?.c || 0;
  const totalTeachers =
    (db.prepare(`SELECT COUNT(*) as c FROM users WHERE type='teacher'`).get() as any)?.c || 0;

  const todayEvents = db
    .prepare(
      `SELECT e.*, u.name, u.type, u.class_id, c.name as class_name
       FROM events e
       JOIN users u ON e.user_id = u.id
       LEFT JOIN classes c ON u.class_id = c.id
       WHERE date(e.timestamp) = ?
       ORDER BY e.timestamp ASC`
    )
    .all(today) as any[];

  const userLastDirection: Record<string, string> = {};
  const userFirstIn: Record<string, string> = {};
  const userLastOut: Record<string, string> = {};
  const arrivedSet = new Set<string>();

  for (const ev of todayEvents) {
    userLastDirection[ev.user_id] = ev.direction;
    if (ev.direction === "in") {
      arrivedSet.add(ev.user_id);
      if (!userFirstIn[ev.user_id]) userFirstIn[ev.user_id] = ev.timestamp;
    }
    if (ev.direction === "out") {
      userLastOut[ev.user_id] = ev.timestamp;
    }
  }

  const insideNow = Object.values(userLastDirection).filter((d) => d === "in").length;

  const allUsers = db
    .prepare(
      `SELECT u.id, u.name, u.type, u.class_id, c.name as class_name
       FROM users u LEFT JOIN classes c ON u.class_id = c.id`
    )
    .all() as any[];

  const lateList: any[] = [];
  const absentList: any[] = [];
  const insideList: any[] = [];
  let earlyLeaveCount = 0;

  for (const u of allUsers) {
    const sched = getScheduleForUser(u.id, dayOfWeek);
    const firstIn = userFirstIn[u.id];

    if (!arrivedSet.has(u.id)) {
      absentList.push({
        id: u.id,
        name: u.name,
        type: u.type,
        class_name: u.class_name,
        expected: sched.start_time,
      });
      continue;
    }

    if (firstIn) {
      const inTime = firstIn.slice(11, 16);
      if (inTime > sched.start_time) {
        const mins = timeDiffMinutes(sched.start_time, inTime);
        lateList.push({
          id: u.id,
          name: u.name,
          type: u.type,
          class_name: u.class_name,
          expected: sched.start_time,
          actual: inTime,
          minutes_late: mins,
        });
      }
    }

    if (userLastOut[u.id]) {
      const outTime = userLastOut[u.id].slice(11, 16);
      if (outTime < sched.end_time) earlyLeaveCount++;
    }

    if (userLastDirection[u.id] === "in") {
      insideList.push({
        id: u.id,
        name: u.name,
        type: u.type,
        class_name: u.class_name,
      });
    }
  }

  return {
    totalStudents,
    totalTeachers,
    insideNow,
    arrivedToday: arrivedSet.size,
    lateToday: lateList.length,
    absentToday: absentList.length,
    earlyLeaveToday: earlyLeaveCount,
    lateList,
    absentList,
    insideList,
  };
}

function timeDiffMinutes(t1: string, t2: string): number {
  const [h1, m1] = t1.split(":").map(Number);
  const [h2, m2] = t2.split(":").map(Number);
  return h2 * 60 + m2 - (h1 * 60 + m1);
}

export function getUserProfile(userId: string) {
  const db = getDb();
  const user = db
    .prepare(
      `SELECT u.*, c.name as class_name, c.schedule_start, c.schedule_end
       FROM users u LEFT JOIN classes c ON u.class_id = c.id WHERE u.id=?`
    )
    .get(userId) as any;
  if (!user) return null;

  const events = db
    .prepare(
      `SELECT * FROM events WHERE user_id=? ORDER BY timestamp DESC LIMIT 500`
    )
    .all(userId) as any[];

  const dayMap: Record<string, { firstIn?: string; lastOut?: string }> = {};
  for (const ev of events) {
    const day = ev.timestamp.slice(0, 10);
    if (!dayMap[day]) dayMap[day] = {};
    if (ev.direction === "in" && !dayMap[day].firstIn)
      dayMap[day].firstIn = ev.timestamp;
    if (ev.direction === "out") dayMap[day].lastOut = ev.timestamp;
  }

  let lateCount = 0;
  let earlyLeaveCount = 0;
  let overtimeMinutes = 0;
  let totalDays = 0;
  const lateHistory: any[] = [];
  const overtimeHistory: any[] = [];

  for (const [day, info] of Object.entries(dayMap)) {
    const dow = new Date(day).getDay() || 7;
    if (dow === 6 || dow === 7) continue;
    totalDays++;
    const sched = getScheduleForUser(userId, dow);

    if (info.firstIn) {
      const inTime = info.firstIn.slice(11, 16);
      if (inTime > sched.start_time) {
        lateCount++;
        lateHistory.push({
          date: day,
          expected: sched.start_time,
          actual: inTime,
          minutes: timeDiffMinutes(sched.start_time, inTime),
        });
      }
    }

    if (info.lastOut) {
      const outTime = info.lastOut.slice(11, 16);
      if (outTime < sched.end_time) {
        earlyLeaveCount++;
      }
      if (outTime > sched.end_time) {
        const ot = timeDiffMinutes(sched.end_time, outTime);
        if (ot > 10) {
          overtimeMinutes += ot;
          overtimeHistory.push({ date: day, minutes: ot });
        }
      }
    }
  }

  const latePercent = totalDays > 0 ? Math.round((lateCount / totalDays) * 100) : 0;
  const earlyPercent = totalDays > 0 ? Math.round((earlyLeaveCount / totalDays) * 100) : 0;

  let pattern = "stable";
  if (latePercent > 40) pattern = "chronic_late";
  else if (latePercent > 20) pattern = "frequent_late";
  else if (earlyPercent > 30) pattern = "early_leaver";
  else if (overtimeMinutes > totalDays * 30) pattern = "overworked";

  return {
    ...user,
    stats: {
      totalDays,
      lateCount,
      earlyLeaveCount,
      overtimeMinutes,
      latePercent,
      earlyPercent,
      pattern,
      lateHistory: lateHistory.slice(0, 30),
      overtimeHistory: overtimeHistory.slice(0, 30),
    },
    recentEvents: events.slice(0, 50),
  };
}

export function getClassDetails(classId: string) {
  const db = getDb();
  const cls = db.prepare(`SELECT * FROM classes WHERE id=?`).get(classId) as any;
  if (!cls) return null;

  const students = db
    .prepare(`SELECT * FROM users WHERE class_id=? AND type='student' ORDER BY name`)
    .all(classId) as any[];

  const today = getTodayStr();
  const todayEvents = db
    .prepare(
      `SELECT e.* FROM events e JOIN users u ON e.user_id=u.id
       WHERE u.class_id=? AND date(e.timestamp)=? ORDER BY e.timestamp`
    )
    .all(classId, today) as any[];

  const studentStats = students.map((s: any) => {
    const evs = todayEvents.filter((e: any) => e.user_id === s.id);
    const firstIn = evs.find((e: any) => e.direction === "in")?.timestamp;
    const lastDir = evs.length > 0 ? evs[evs.length - 1].direction : null;

    const dow = new Date(today).getDay() || 7;
    const sched = getScheduleForUser(s.id, dow);
    let status = "absent";
    let lateMinutes = 0;

    if (firstIn) {
      const inTime = firstIn.slice(11, 16);
      if (inTime > sched.start_time) {
        status = "late";
        lateMinutes = timeDiffMinutes(sched.start_time, inTime);
      } else {
        status = lastDir === "in" ? "present" : "left";
      }
    }

    return { ...s, status, lateMinutes, firstIn, isInside: lastDir === "in" };
  });

  const present = studentStats.filter((s) => s.status === "present").length;
  const late = studentStats.filter((s) => s.status === "late").length;
  const absent = studentStats.filter((s) => s.status === "absent").length;
  const left = studentStats.filter((s) => s.status === "left").length;

  return { ...cls, students: studentStats, summary: { present, late, absent, left, total: students.length } };
}

export function getAttendanceReport(params: {
  date?: string;
  type?: string;
  classId?: string;
}) {
  const db = getDb();
  const date = params.date || getTodayStr();
  const dayOfWeek = new Date(date).getDay() || 7;

  let userQuery = `SELECT u.id, u.name, u.type, u.class_id, c.name as class_name
                    FROM users u LEFT JOIN classes c ON u.class_id=c.id WHERE 1=1`;
  const queryParams: any[] = [];

  if (params.type) {
    userQuery += ` AND u.type=?`;
    queryParams.push(params.type);
  }
  if (params.classId) {
    userQuery += ` AND u.class_id=?`;
    queryParams.push(params.classId);
  }
  userQuery += ` ORDER BY c.name, u.name`;

  const users = db.prepare(userQuery).all(...queryParams) as any[];

  const events = db
    .prepare(
      `SELECT * FROM events WHERE date(timestamp)=? ORDER BY timestamp`
    )
    .all(date) as any[];

  const eventsByUser: Record<string, any[]> = {};
  for (const ev of events) {
    if (!eventsByUser[ev.user_id]) eventsByUser[ev.user_id] = [];
    eventsByUser[ev.user_id].push(ev);
  }

  return users.map((u) => {
    const userEvents = eventsByUser[u.id] || [];
    const firstIn = userEvents.find((e) => e.direction === "in")?.timestamp;
    const lastOut = [...userEvents].reverse().find((e) => e.direction === "out")?.timestamp;
    const sched = getScheduleForUser(u.id, dayOfWeek);

    let status = "absent";
    let lateMinutes = 0;
    let earlyMinutes = 0;
    let overtimeMinutes = 0;

    if (firstIn) {
      const inTime = firstIn.slice(11, 16);
      status = inTime > sched.start_time ? "late" : "present";
      if (inTime > sched.start_time)
        lateMinutes = timeDiffMinutes(sched.start_time, inTime);
    }

    if (lastOut) {
      const outTime = lastOut.slice(11, 16);
      if (outTime < sched.end_time) {
        earlyMinutes = timeDiffMinutes(outTime, sched.end_time);
        if (status !== "absent") status = "early_leave";
      }
      if (outTime > sched.end_time) {
        overtimeMinutes = timeDiffMinutes(sched.end_time, outTime);
      }
    }

    return {
      ...u,
      firstIn: firstIn?.slice(11, 16) || null,
      lastOut: lastOut?.slice(11, 16) || null,
      status,
      lateMinutes,
      earlyMinutes,
      overtimeMinutes,
      scheduleStart: sched.start_time,
      scheduleEnd: sched.end_time,
    };
  });
}
