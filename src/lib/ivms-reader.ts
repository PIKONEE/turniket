import Database from "better-sqlite3";
import { getConfig, validateSqliteFile } from "./config";

/**
 * Открывает iVMS БД в режиме ТОЛЬКО ЧТЕНИЕ.
 * Никогда не модифицирует данные iVMS — только читает.
 */
function openReadOnly(dbPath: string): Database.Database | null {
  if (!dbPath || !validateSqliteFile(dbPath)) return null;
  try {
    const db = new Database(dbPath, { readonly: true, fileMustExist: true });
    // Не используем pragma, так как даже в read-only режиме это может вызывать ошибки
    return db;
  } catch (err) {
    console.error(`[ivms-reader] Не удалось открыть БД: ${dbPath}`, err);
    return null;
  }
}

// ─── Типы данных iVMS ───

export interface IvmsPersonnel {
  PersonnelGUID: string;
  OrgGUID: string;
  Name: string;
  Gender: number; // 0-unknown, 1-male, 2-female
  SN: string; // табельный номер
  Email: string | null;
  Phone: string | null;
  Remark: string | null;
  EffectiveTime: string | null;
  ExpireTime: string | null;
}

export interface IvmsOrganization {
  OrgGUID: string;
  OrgParentGUID: string;
  OrgName: string;
  OrgLevel: number;
  OrgIndex: number;
}

export interface IvmsCard {
  PersonnelGUID: string;
  CardNo: string;
  CardType: number;
}

export interface IvmsOriginalRecord {
  OriginalRecordID: string;
  PersonnelID: string;
  OccurDate: string;
  OccurTime: string;
  ShiftType: number;
  CheckPointID: string;
  AuthenticationType: number;
}

export interface IvmsTempRecord {
  RecordID: string;
  JobNumber: string;
  PersonnelID: string;
  OccurDateTime: number;
  Direction: number; // -1=unknown, 0=in?, 1=out?
  DeviceName: string;
  DeviceSn: string;
  PersonName: string;
  CardNo: string;
}

export interface IvmsAttendanceDetail {
  PersonnelID: string;
  AttendanceDate: string;
  StartWorkStatus: number;
  EndWorkStatus: number;
  CheckInTime: string | null;
  CheckOutTime: string | null;
  LateDuration: number; // минуты опоздания
  EarlyDuration: number; // минуты раннего ухода
  AttendanceDuration: number;
  AbsenceDuration: number;
  IsHoliday: number;
  IsWeekend: number;
  ShiftID: string | null;
  TimePeriodID: string | null;
}

export interface IvmsCheckpoint {
  CheckPointID: string;
  CheckPointName: string;
  CheckPointType: number;
}

// ─── Функции чтения ───

/**
 * Получить всех сотрудников/учеников из PersonalManagement БД
 */
export function readPersonnel(): IvmsPersonnel[] {
  const config = getConfig();
  const db = openReadOnly(config.ivms.personalDb);
  if (!db) return [];
  try {
    const rows = db.prepare(`
      SELECT PersonnelGUID, OrgGUID, Name, Gender, SN, Email, Phone, Remark, EffectiveTime, ExpireTime
      FROM PersonnelBasic
    `).all() as IvmsPersonnel[];
    return rows;
  } catch (err) {
    console.error("[ivms-reader] Ошибка чтения персонала:", err);
    return [];
  } finally {
    db.close();
  }
}

/**
 * Получить структуру организации (классы, отделы)
 */
export function readOrganizations(): IvmsOrganization[] {
  const config = getConfig();
  const db = openReadOnly(config.ivms.personalDb);
  if (!db) return [];
  try {
    const rows = db.prepare(`
      SELECT OrgGUID, OrgParentGUID, OrgName, OrgLevel, OrgIndex
      FROM Organization
      ORDER BY OrgLevel, OrgIndex
    `).all() as IvmsOrganization[];
    return rows;
  } catch (err) {
    console.error("[ivms-reader] Ошибка чтения организаций:", err);
    return [];
  } finally {
    db.close();
  }
}

/**
 * Получить привязки карт к персоналу
 */
export function readCards(): IvmsCard[] {
  const config = getConfig();
  const db = openReadOnly(config.ivms.personalDb);
  if (!db) return [];
  try {
    const rows = db.prepare(`
      SELECT PersonnelGUID, CardNo, CardType
      FROM Card
    `).all() as IvmsCard[];
    return rows;
  } catch (err) {
    console.error("[ivms-reader] Ошибка чтения карт:", err);
    return [];
  } finally {
    db.close();
  }
}

/**
 * Получить оригинальные записи проходов (все или с определённой даты)
 */
export function readOriginalRecords(sinceDate?: string): IvmsOriginalRecord[] {
  const config = getConfig();
  const db = openReadOnly(config.ivms.attendanceDb);
  if (!db) return [];
  try {
    let sql = `SELECT OriginalRecordID, PersonnelID, OccurDate, OccurTime, ShiftType, CheckPointID, AuthenticationType FROM OriginalRecord`;
    const params: any[] = [];
    if (sinceDate) {
      sql += ` WHERE OccurDate >= ?`;
      params.push(sinceDate);
    }
    sql += ` ORDER BY OccurDate DESC, OccurTime DESC`;
    return db.prepare(sql).all(...params) as IvmsOriginalRecord[];
  } catch (err) {
    console.error("[ivms-reader] Ошибка чтения OriginalRecord:", err);
    return [];
  } finally {
    db.close();
  }
}

/**
 * Получить временные записи (содержат Direction — направление прохода)
 */
export function readTempRecords(sinceTimestamp?: number): IvmsTempRecord[] {
  const config = getConfig();
  const db = openReadOnly(config.ivms.attendanceDb);
  if (!db) return [];
  try {
    let sql = `SELECT RecordID, JobNumber, PersonnelID, OccurDateTime, Direction, DeviceName, DeviceSn, PersonName, CardNo FROM TempOriginalRecord`;
    const params: any[] = [];
    if (sinceTimestamp) {
      sql += ` WHERE OccurDateTime >= ?`;
      params.push(sinceTimestamp);
    }
    sql += ` ORDER BY OccurDateTime DESC`;
    return db.prepare(sql).all(...params) as IvmsTempRecord[];
  } catch (err) {
    console.error("[ivms-reader] Ошибка чтения TempOriginalRecord:", err);
    return [];
  } finally {
    db.close();
  }
}

/**
 * Получить рассчитанные данные посещаемости
 */
export function readAttendanceDetails(sinceDate?: string): IvmsAttendanceDetail[] {
  const config = getConfig();
  const db = openReadOnly(config.ivms.attendanceDb);
  if (!db) return [];
  try {
    let sql = `SELECT PersonnelID, AttendanceDate, StartWorkStatus, EndWorkStatus, CheckInTime, CheckOutTime, LateDuration, EarlyDuration, AttendanceDuration, AbsenceDuration, IsHoliday, IsWeekend, ShiftID, TimePeriodID FROM AttendanceDetail`;
    const params: any[] = [];
    if (sinceDate) {
      sql += ` WHERE AttendanceDate >= ?`;
      params.push(sinceDate);
    }
    sql += ` ORDER BY AttendanceDate DESC`;
    return db.prepare(sql).all(...params) as IvmsAttendanceDetail[];
  } catch (err) {
    console.error("[ivms-reader] Ошибка чтения AttendanceDetail:", err);
    return [];
  } finally {
    db.close();
  }
}

/**
 * Получить контрольные точки (турникеты, входы)
 */
export function readCheckpoints(): IvmsCheckpoint[] {
  const config = getConfig();
  const db = openReadOnly(config.ivms.attendanceDb);
  if (!db) return [];
  try {
    return db.prepare(`SELECT CheckPointID, CheckPointName, CheckPointType FROM Checkpoint`).all() as IvmsCheckpoint[];
  } catch (err) {
    console.error("[ivms-reader] Ошибка чтения Checkpoint:", err);
    return [];
  } finally {
    db.close();
  }
}

/**
 * Проверить подключение к iVMS БД
 */
export function testConnection(): {
  attendance: { connected: boolean; tables: number; records: number };
  personal: { connected: boolean; personnel: number; orgs: number };
  access: { connected: boolean };
} {
  const config = getConfig();
  const result = {
    attendance: { connected: false, tables: 0, records: 0 },
    personal: { connected: false, personnel: 0, orgs: 0 },
    access: { connected: false },
  };

  // Test Attendance DB
  const attDb = openReadOnly(config.ivms.attendanceDb);
  if (attDb) {
    try {
      const tables = attDb.prepare(`SELECT COUNT(*) as cnt FROM sqlite_master WHERE type='table'`).get() as any;
      result.attendance.connected = true;
      result.attendance.tables = tables?.cnt || 0;
      try {
        const records = attDb.prepare(`SELECT COUNT(*) as cnt FROM OriginalRecord`).get() as any;
        result.attendance.records = records?.cnt || 0;
      } catch {}
    } catch {} finally { attDb.close(); }
  }

  // Test Personal DB
  const perDb = openReadOnly(config.ivms.personalDb);
  if (perDb) {
    try {
      result.personal.connected = true;
      const pers = perDb.prepare(`SELECT COUNT(*) as cnt FROM PersonnelBasic`).get() as any;
      result.personal.personnel = pers?.cnt || 0;
      const orgs = perDb.prepare(`SELECT COUNT(*) as cnt FROM Organization`).get() as any;
      result.personal.orgs = orgs?.cnt || 0;
    } catch {} finally { perDb.close(); }
  }

  // Test Access DB
  const accDb = openReadOnly(config.ivms.accessDb);
  if (accDb) {
    result.access.connected = true;
    accDb.close();
  }

  return result;
}
