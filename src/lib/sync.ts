import { getConfig, saveConfig } from "./config";
import { getDb } from "./db";
import {
  readPersonnel,
  readOrganizations,
  readCards,
  readOriginalRecords,
  readTempRecords,
  readAttendanceDetails,
  readCheckpoints,
} from "./ivms-reader";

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
 * Полная синхронизация: читает все данные из iVMS БД и записывает в нашу БД.
 * iVMS БД открывается ТОЛЬКО НА ЧТЕНИЕ — мы ничего не пишем в неё.
 */
export function runSync(): SyncResult {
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
    if (!config.ivms.personalDb && !config.ivms.attendanceDb) {
      result.message = "Пути к БД iVMS не настроены. Откройте Настройки.";
      return result;
    }

    const db = getDb();

    // ── 1. Синхронизация организаций (классы/отделы) ──
    const orgs = readOrganizations();
    if (orgs.length > 0) {
      const upsertOrg = db.prepare(`
        INSERT INTO classes (id, name, grade, schedule_start, schedule_end, ivms_org_guid)
        VALUES (?, ?, ?, '08:00', '14:00', ?)
        ON CONFLICT(id) DO UPDATE SET name=excluded.name, ivms_org_guid=excluded.ivms_org_guid
      `);
      const txOrgs = db.transaction(() => {
        for (const org of orgs) {
          // Пропускаем корневую организацию (уровень 0)
          if (org.OrgLevel === 0) continue;
          // Пытаемся извлечь номер класса из имени (напр. "5А" → grade=5)
          const gradeMatch = org.OrgName.match(/^(\d+)/);
          const grade = gradeMatch ? parseInt(gradeMatch[1]) : org.OrgLevel;
          upsertOrg.run(org.OrgGUID, org.OrgName, grade, org.OrgGUID);
          result.organizations++;
        }
      });
      txOrgs();
    }

    // ── 2. Синхронизация персонала ──
    const personnel = readPersonnel();
    const cards = readCards();
    // Создаём маппинг карт: PersonnelGUID → CardNo
    const cardMap = new Map<string, string>();
    for (const card of cards) {
      cardMap.set(card.PersonnelGUID, card.CardNo);
    }

    if (personnel.length > 0) {
      const upsertUser = db.prepare(`
        INSERT INTO users (id, ivms_id, name, type, class_id, phone, email)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          name=excluded.name, class_id=excluded.class_id,
          phone=excluded.phone, email=excluded.email,
          ivms_id=excluded.ivms_id
      `);
      const txUsers = db.transaction(() => {
        for (const p of personnel) {
          const cardNo = cardMap.get(p.PersonnelGUID) || p.SN || p.PersonnelGUID;
          // Определяем тип по организации — если OrgGUID соответствует классу, это ученик
          // Иначе — учитель/персонал. Можно уточнить позже.
          const type = detectUserType(p, orgs);
          upsertUser.run(
            p.PersonnelGUID,
            cardNo,
            p.Name,
            type,
            type === "student" ? p.OrgGUID : null,
            p.Phone || null,
            p.Email || null
          );
          result.personnel++;
        }
      });
      txUsers();
      result.cards = cards.length;
    }

    // ── 3. Синхронизация контрольных точек (турникеты) ──
    const checkpoints = readCheckpoints();
    if (checkpoints.length > 0) {
      const upsertGate = db.prepare(`
        INSERT INTO gates (id, name, location)
        VALUES (?, ?, 'iVMS')
        ON CONFLICT(id) DO UPDATE SET name=excluded.name
      `);
      const txGates = db.transaction(() => {
        for (const cp of checkpoints) {
          upsertGate.run(cp.CheckPointID, cp.CheckPointName);
          result.checkpoints++;
        }
      });
      txGates();
    }

    // ── 4. Синхронизация событий проходов ──
    // Используем OriginalRecord — основные записи проходов
    const lastSyncDate = config.sync.lastSync
      ? new Date(config.sync.lastSync).toISOString().slice(0, 10)
      : undefined;
    const records = readOriginalRecords(lastSyncDate);

    if (records.length > 0) {
      const upsertEvent = db.prepare(`
        INSERT OR IGNORE INTO events (user_id, timestamp, direction, gate_id, source, raw_data)
        VALUES (?, ?, ?, ?, 'ivms-sync', ?)
      `);

      // Также получаем TempOriginalRecord для информации о направлении
      const tempRecords = readTempRecords();
      // Маппинг PersonnelID+DateTime → Direction
      const directionMap = new Map<string, number>();
      for (const tr of tempRecords) {
        if (tr.PersonnelID && tr.OccurDateTime) {
          directionMap.set(`${tr.PersonnelID}_${tr.OccurDateTime}`, tr.Direction);
        }
      }

      const txEvents = db.transaction(() => {
        for (const rec of records) {
          const timestamp = `${rec.OccurDate} ${rec.OccurTime}`;
          // Определяем направление: из TempOriginalRecord или по ShiftType
          const direction = guessDirection(rec, directionMap);
          upsertEvent.run(
            rec.PersonnelID,
            timestamp,
            direction,
            rec.CheckPointID,
            JSON.stringify({ id: rec.OriginalRecordID, auth: rec.AuthenticationType })
          );
          result.events++;
        }
      });
      txEvents();
    }

    // ── 5. Синхронизация деталей посещаемости ──
    const details = readAttendanceDetails(lastSyncDate);
    if (details.length > 0) {
      const upsertDetail = db.prepare(`
        INSERT INTO attendance_details (user_id, date, check_in, check_out, late_minutes, early_leave_minutes, status, is_holiday, is_weekend, ivms_shift_id)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id, date) DO UPDATE SET
          check_in=excluded.check_in, check_out=excluded.check_out,
          late_minutes=excluded.late_minutes, early_leave_minutes=excluded.early_leave_minutes,
          status=excluded.status, is_holiday=excluded.is_holiday, is_weekend=excluded.is_weekend
      `);
      const txDetails = db.transaction(() => {
        for (const d of details) {
          const status = resolveAttendanceStatus(d.StartWorkStatus, d.EndWorkStatus, d.LateDuration, d.AbsenceDuration);
          upsertDetail.run(
            d.PersonnelID,
            d.AttendanceDate,
            d.CheckInTime || null,
            d.CheckOutTime || null,
            d.LateDuration,
            d.EarlyDuration,
            status,
            d.IsHoliday,
            d.IsWeekend,
            d.ShiftID || null
          );
          result.attendanceDetails++;
        }
      });
      txDetails();
    }

    // Обновляем конфиг
    result.success = true;
    result.message = `Синхронизация завершена: ${result.personnel} пользователей, ${result.events} событий, ${result.attendanceDetails} записей посещаемости`;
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

// ─── Вспомогательные функции ───

/**
 * Определяет тип пользователя на основе организационной структуры
 */
function detectUserType(
  personnel: { OrgGUID: string; Name: string; Remark: string | null },
  organizations: { OrgGUID: string; OrgName: string; OrgLevel: number }[]
): "student" | "teacher" | "staff" {
  const org = organizations.find((o) => o.OrgGUID === personnel.OrgGUID);
  if (!org) return "staff";

  const orgName = org.OrgName.toLowerCase();
  // Если название организации похоже на класс (цифра + буква)
  if (/^\d+[а-яa-z]/i.test(org.OrgName)) return "student";
  // Если содержит ключевые слова
  if (orgName.includes("класс") || orgName.includes("class") || orgName.includes("grade")) return "student";
  if (orgName.includes("учител") || orgName.includes("teacher") || orgName.includes("преподав")) return "teacher";
  if (orgName.includes("персонал") || orgName.includes("staff") || orgName.includes("админ") || orgName.includes("охран")) return "staff";

  // По уровню организации: высокие уровни — это отделы (учителя/персонал)
  if (org.OrgLevel >= 3) return "student";
  return "teacher";
}

/**
 * Определяет направление прохода (вход/выход)
 */
function guessDirection(
  record: { PersonnelID: string; OccurDate: string; OccurTime: string; ShiftType: number },
  directionMap: Map<string, number>
): "in" | "out" {
  // Пробуем найти в TempOriginalRecord
  // Direction: обычно 0=in, 1=out, -1=unknown
  // ShiftType в OriginalRecord: может указывать на начало/конец смены

  // Простая эвристика по времени: утро = вход, вечер = выход
  const timeParts = record.OccurTime.split(":");
  const hour = parseInt(timeParts[0] || "12");
  if (hour < 12) return "in";
  return "out";
}

/**
 * Определяет статус посещаемости по данным iVMS
 */
function resolveAttendanceStatus(
  startStatus: number,
  endStatus: number,
  lateDuration: number,
  absenceDuration: number
): "present" | "late" | "absent" | "left" {
  // iVMS статусы: обычно 0=нормально, 1=опоздание, 2=отсутствие и т.д.
  if (absenceDuration > 0 && lateDuration === 0 && startStatus !== 0) return "absent";
  if (lateDuration > 0) return "late";
  if (endStatus !== 0 && startStatus === 0) return "left";
  return "present";
}

// ─── Автосинхронизация ───

let syncInterval: ReturnType<typeof setInterval> | null = null;

export function startAutoSync() {
  stopAutoSync();
  const config = getConfig();
  if (!config.sync.enabled) return;
  const ms = (config.sync.intervalSeconds || 60) * 1000;
  console.log(`[sync] Автосинхронизация запущена, интервал: ${config.sync.intervalSeconds}с`);
  syncInterval = setInterval(() => {
    try {
      console.log("[sync] Автосинхронизация...");
      const result = runSync();
      console.log(`[sync] ${result.message}`);
    } catch (err) {
      console.error("[sync] Ошибка автосинхронизации:", err);
    }
  }, ms);
  // Также запускаем первую синхронизацию сразу
  try { runSync(); } catch {}
}

export function stopAutoSync() {
  if (syncInterval) {
    clearInterval(syncInterval);
    syncInterval = null;
    console.log("[sync] Автосинхронизация остановлена");
  }
}
