import fs from "fs";
import path from "path";

const CONFIG_PATH = path.join(process.cwd(), "data", "config.json");

export interface AppConfig {
  ivms: {
    serverPath: string; // путь к папке Server iVMS (напр. D:\Туриникеты\Server)
    attendanceDb: string; // путь к Attendance.benchmark
    personalDb: string; // путь к PersonalManagement.benchmark
    accessDb: string; // путь к AccessController.benchmark
  };
  sqlServer: {
    enabled: boolean;
    host: string;
    port: number;
    database: string;
    user: string;
    password: string;
    tableName: string;
  };
  sync: {
    enabled: boolean;
    intervalSeconds: number; // интервал автосинхронизации
    lastSync: string | null; // ISO datetime последней синхронизации
    lastSyncStatus: "success" | "error" | null;
    lastSyncMessage: string | null;
    lastSyncPersonnel: number;
    lastSyncEvents: number;
  };
}

const DEFAULT_CONFIG: AppConfig = {
  ivms: {
    serverPath: "",
    attendanceDb: "",
    personalDb: "",
    accessDb: "",
  },
  sqlServer: {
    enabled: true,
    host: "localhost",
    port: 1433,
    database: "ivms_attendance",
    user: "ivms_user",
    password: "Ivms2024!",
    tableName: "attendance_records",
  },
  sync: {
    enabled: false,
    intervalSeconds: 60,
    lastSync: null,
    lastSyncStatus: null,
    lastSyncMessage: null,
    lastSyncPersonnel: 0,
    lastSyncEvents: 0,
  },
};

function ensureDataDir() {
  const dir = path.dirname(CONFIG_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

export function getConfig(): AppConfig {
  ensureDataDir();
  if (!fs.existsSync(CONFIG_PATH)) {
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(DEFAULT_CONFIG, null, 2), "utf-8");
    return { ...DEFAULT_CONFIG };
  }
  try {
    const raw = fs.readFileSync(CONFIG_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_CONFIG, ...parsed, ivms: { ...DEFAULT_CONFIG.ivms, ...parsed.ivms }, sqlServer: { ...DEFAULT_CONFIG.sqlServer, ...parsed.sqlServer }, sync: { ...DEFAULT_CONFIG.sync, ...parsed.sync } };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

export function saveConfig(config: Partial<AppConfig>): AppConfig {
  ensureDataDir();
  const current = getConfig();
  const merged: AppConfig = {
    ivms: { ...current.ivms, ...(config.ivms || {}) },
    sqlServer: { ...current.sqlServer, ...(config.sqlServer || {}) },
    sync: { ...current.sync, ...(config.sync || {}) },
  };
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(merged, null, 2), "utf-8");
  return merged;
}

/**
 * Автоматически определяет пути к БД по указанному пути к папке Server
 */
export function autoDetectPaths(serverPath: string): {
  found: boolean;
  attendanceDb: string;
  personalDb: string;
  accessDb: string;
  errors: string[];
} {
  const errors: string[] = [];
  const attendanceDb = path.join(serverPath, "iVMS-4200.Attendance.S", "maintain", "Attendance.benchmark");
  const personalDb = path.join(serverPath, "iVMS-4200.PersonalManagement.S", "maintain", "PersonalManagement.benchmark");
  const accessDb = path.join(serverPath, "iVMS-4200.AccessController.S", "maintain", "AccessController.benchmark");

  if (!fs.existsSync(serverPath)) {
    errors.push(`Папка не найдена: ${serverPath}`);
  }
  if (!fs.existsSync(attendanceDb)) {
    errors.push(`БД посещаемости не найдена: ${attendanceDb}`);
  }
  if (!fs.existsSync(personalDb)) {
    errors.push(`БД персонала не найдена: ${personalDb}`);
  }
  if (!fs.existsSync(accessDb)) {
    errors.push(`БД контроля доступа не найдена: ${accessDb}`);
  }

  return {
    found: errors.length === 0,
    attendanceDb: fs.existsSync(attendanceDb) ? attendanceDb : "",
    personalDb: fs.existsSync(personalDb) ? personalDb : "",
    accessDb: fs.existsSync(accessDb) ? accessDb : "",
    errors,
  };
}

/**
 * Проверяет, что файл является SQLite базой данных
 */
export function validateSqliteFile(filePath: string): boolean {
  if (!fs.existsSync(filePath)) return false;
  try {
    const buf = Buffer.alloc(16);
    const fd = fs.openSync(filePath, "r");
    fs.readSync(fd, buf, 0, 16, 0);
    fs.closeSync(fd);
    return buf.toString("utf-8", 0, 15) === "SQLite format 3";
  } catch {
    return false;
  }
}
