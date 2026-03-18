import sql from "mssql";
import { getConfig } from "./config";

export interface AttendanceRecord {
  id: number;
  auth_datetime: Date | null;
  auth_date: string | null;
  auth_time: string | null;
  direction: string | null;
  device_name: string | null;
  device_serial: string | null;
  person_name: string | null;
  card_no: string | null;
  created_at: Date | null;
}

let _pool: sql.ConnectionPool | null = null;

function getSqlConfig(): sql.config {
  const config = getConfig();
  return {
    server: config.sqlServer.host,
    port: config.sqlServer.port,
    database: config.sqlServer.database,
    user: config.sqlServer.user,
    password: config.sqlServer.password,
    options: {
      encrypt: false,
      trustServerCertificate: true,
    },
  };
}

async function getPool(): Promise<sql.ConnectionPool> {
  if (_pool && _pool.connected) return _pool;
  if (_pool) {
    try { await _pool.close(); } catch {}
  }
  _pool = await new sql.ConnectionPool(getSqlConfig()).connect();
  return _pool;
}

export async function testConnection(): Promise<{ success: boolean; message: string; recordCount?: number }> {
  try {
    const pool = await getPool();
    const config = getConfig();
    const result = await pool.request().query(
      `SELECT COUNT(*) as cnt FROM [${config.sqlServer.tableName}]`
    );
    const count = result.recordset[0]?.cnt || 0;
    return {
      success: true,
      message: `Подключение успешно! Записей в таблице: ${count}`,
      recordCount: count,
    };
  } catch (err: any) {
    return {
      success: false,
      message: `Ошибка подключения: ${err.message}`,
    };
  }
}

export async function readAttendanceRecords(sinceDate?: string): Promise<AttendanceRecord[]> {
  try {
    const pool = await getPool();
    const config = getConfig();
    const table = config.sqlServer.tableName;

    let query = `SELECT * FROM [${table}]`;
    if (sinceDate) {
      query += ` WHERE auth_date >= @sinceDate`;
    }
    query += ` ORDER BY auth_datetime ASC`;

    const request = pool.request();
    if (sinceDate) {
      request.input("sinceDate", sql.Date, sinceDate);
    }

    const result = await request.query(query);
    return result.recordset as AttendanceRecord[];
  } catch (err: any) {
    console.error("[mssql-reader] Error reading records:", err.message);
    return [];
  }
}

export async function readNewRecordsSince(lastId: number): Promise<AttendanceRecord[]> {
  try {
    const pool = await getPool();
    const config = getConfig();
    const table = config.sqlServer.tableName;

    const result = await pool.request()
      .input("lastId", sql.Int, lastId)
      .query(`SELECT * FROM [${table}] WHERE id > @lastId ORDER BY id ASC`);

    return result.recordset as AttendanceRecord[];
  } catch (err: any) {
    console.error("[mssql-reader] Error reading new records:", err.message);
    return [];
  }
}

export async function getRecordCount(): Promise<number> {
  try {
    const pool = await getPool();
    const config = getConfig();
    const result = await pool.request().query(
      `SELECT COUNT(*) as cnt FROM [${config.sqlServer.tableName}]`
    );
    return result.recordset[0]?.cnt || 0;
  } catch {
    return 0;
  }
}

export async function getLastRecordId(): Promise<number> {
  try {
    const pool = await getPool();
    const config = getConfig();
    const result = await pool.request().query(
      `SELECT MAX(id) as maxId FROM [${config.sqlServer.tableName}]`
    );
    return result.recordset[0]?.maxId || 0;
  } catch {
    return 0;
  }
}

export async function closePool() {
  if (_pool) {
    try { await _pool.close(); } catch {}
    _pool = null;
  }
}
