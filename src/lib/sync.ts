import { getConfig, saveConfig } from "./config";
import { getDb } from "./db";
import { readAttendanceRecords, type AttendanceRecord } from "./mssql-reader";
import { v4 as uuidv4 } from "uuid";

export interface SyncResult {
  success: boolean;
  message: string;
  personnel: number;
  organizations: number;
  cards: number;
  events: number;
  attendanceDetails: number;
  checkpoints: number;
  duration: number;
}

/**
 * Синхронизация из SQL Server (Third Party Database от iVMS).
 * iVMS пишет записи проходов в SQL Server, мы читаем и заносим в нашу SQLite БД.
 */
export async function runSync(): Promise<SyncResult> {
  const startTime = Date.now();
  const result: SyncResult = {
    success: false,
    message: "",
    personnel: 0,
    organizations: 0,
    cards: 0,
    events: 0,
    attendanceDetails: 0,
    checkpoints: 0,
    duration: 0,
  };

  try {
    const config = getConfig();
    if (!config.sqlServer.enabled) {
      result.message = "SQL Server не настроен. Откройте Настройки.";
      return result;
    }

    const db = getDb();

    // Читаем записи из SQL Server
    const lastSyncDate = config.sync.lastSync
      ? new Date(config.sync.lastSync).toISOString().slice(0, 10)
      : undefined;

    const records = await readAttendanceRecords(lastSyncDate);

    if (records.length === 0) {
      result.success = true;
      result.message = "Нет новых записей для синхронизации.";
      result.duration = Date.now() - startTime;
      return result;
    }

    // ── 1. Авто-создание пользователей по person_name ──
    const knownUsers = new Map<string, string>(); // person_name → user_id
    const existingUsers = db.prepare(`SELECT id, name, ivms_id FROM users`).all() as any[];
    for (const u of existingUsers) {
      knownUsers.set(u.name, u.id);
      if (u.ivms_id) knownUsers.set(u.ivms_id, u.id);
    }

    const upsertUser = db.prepare(`
      INSERT INTO users (id, ivms_id, name, type, class_id)
      VALUES (?, ?, ?, 'student', null)
      ON CONFLICT(id) DO UPDATE SET name=excluded.name, ivms_id=excluded.ivms_id
    `);

    // ── 2. Авто-создание турникетов по device_name ──
    const upsertGate = db.prepare(`
      INSERT INTO gates (id, name, location)
      VALUES (?, ?, 'iVMS')
      ON CONFLICT(id) DO UPDATE SET name=excluded.name
    `);

    // ── 3. Вставка событий ──
    const upsertEvent = db.prepare(`
      INSERT OR IGNORE INTO events (user_id, timestamp, direction, gate_id, source, raw_data)
      VALUES (?, ?, ?, ?, 'ivms-sqlserver', ?)
    `);

    const newUsers = new Set<string>();
    const newGates = new Set<string>();

    const txSync = db.transaction(() => {
      for (const rec of records) {
        if (!rec.person_name) continue;

        // Найти или создать пользователя
        let userId = knownUsers.get(rec.person_name);
        if (!userId && rec.card_no) {
          userId = knownUsers.get(rec.card_no);
        }
        if (!userId) {
          userId = uuidv4();
          const cardNo = rec.card_no || "";
          upsertUser.run(userId, cardNo, rec.person_name);
          knownUsers.set(rec.person_name, userId);
          if (cardNo) knownUsers.set(cardNo, userId);
          newUsers.add(rec.person_name);
        }

        // Создать турникет
        if (rec.device_name && !newGates.has(rec.device_name)) {
          const gateId = rec.device_serial || rec.device_name;
          upsertGate.run(gateId, rec.device_name);
          newGates.add(rec.device_name);
        }

        // Определяем timestamp
        let timestamp = "";
        if (rec.auth_datetime) {
          const dt = new Date(rec.auth_datetime);
          timestamp = dt.toISOString().replace("T", " ").slice(0, 19);
        } else if (rec.auth_date && rec.auth_time) {
          timestamp = `${rec.auth_date} ${rec.auth_time}`;
        }
        if (!timestamp) continue;

        // Определяем направление
        let direction: "in" | "out" = "in";
        if (rec.direction) {
          const dirLower = rec.direction.toLowerCase();
          if (dirLower === "exit" || dirLower === "out" || dirLower === "выход") {
            direction = "out";
          }
        } else {
          // Эвристика по времени
          const hour = rec.auth_datetime
            ? new Date(rec.auth_datetime).getHours()
            : parseInt(rec.auth_time?.split(":")[0] || "12");
          direction = hour < 12 ? "in" : "out";
        }

        const gateId = rec.device_serial || rec.device_name || "";

        upsertEvent.run(
          userId,
          timestamp,
          direction,
          gateId,
          JSON.stringify({ sqlserver_id: rec.id, card: rec.card_no })
        );
        result.events++;
      }
    });
    txSync();

    result.personnel = newUsers.size;
    result.checkpoints = newGates.size;

    // Обновляем конфиг
    result.success = true;
    result.message = `Синхронизация: ${result.events} событий, ${result.personnel} новых пользователей`;
    result.duration = Date.now() - startTime;

    saveConfig({
      sync: {
        ...config.sync,
        lastSync: new Date().toISOString(),
        lastSyncStatus: "success",
        lastSyncMessage: result.message,
        lastSyncPersonnel: result.personnel,
        lastSyncEvents: result.events,
      },
    });

    return result;
  } catch (err: any) {
    result.message = `Ошибка синхронизации: ${err.message}`;
    result.duration = Date.now() - startTime;

    try {
      const config = getConfig();
      saveConfig({
        sync: {
          ...config.sync,
          lastSync: new Date().toISOString(),
          lastSyncStatus: "error",
          lastSyncMessage: result.message,
        },
      });
    } catch {}

    return result;
  }
}

// ─── Автосинхронизация ───

let syncInterval: ReturnType<typeof setInterval> | null = null;

export function startAutoSync() {
  stopAutoSync();
  const config = getConfig();
  if (!config.sync.enabled) return;
  const ms = (config.sync.intervalSeconds || 60) * 1000;
  console.log(`[sync] Автосинхронизация запущена, интервал: ${config.sync.intervalSeconds}с`);
  syncInterval = setInterval(async () => {
    try {
      console.log("[sync] Автосинхронизация...");
      const result = await runSync();
      console.log(`[sync] ${result.message}`);
    } catch (err) {
      console.error("[sync] Ошибка автосинхронизации:", err);
    }
  }, ms);
  // Также запускаем первую синхронизацию сразу
  runSync().catch(() => {});
}

export function stopAutoSync() {
  if (syncInterval) {
    clearInterval(syncInterval);
    syncInterval = null;
    console.log("[sync] Автосинхронизация остановлена");
  }
}
