"use client";

import { useEffect, useState, useCallback } from "react";
import {
  Info,
  FolderSearch,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Database,
  Loader2,
  Play,
  Pause,
  Plug,
  Clock,
  Users,
  CalendarCheck,
} from "lucide-react";

interface AppConfig {
  ivms: {
    serverPath: string;
    attendanceDb: string;
    personalDb: string;
    accessDb: string;
  };
  sync: {
    enabled: boolean;
    intervalSeconds: number;
    lastSync: string | null;
    lastSyncStatus: "success" | "error" | null;
    lastSyncMessage: string | null;
    lastSyncPersonnel: number;
    lastSyncEvents: number;
  };
}

interface ConnectionStatus {
  attendance: { connected: boolean; tables: number; records: number };
  personal: { connected: boolean; personnel: number; orgs: number };
  access: { connected: boolean };
}

export default function SettingsPage() {
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [connection, setConnection] = useState<ConnectionStatus | null>(null);
  const [serverPath, setServerPath] = useState("");
  const [syncInterval, setSyncInterval] = useState(60);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [testing, setTesting] = useState(false);
  const [syncResult, setSyncResult] = useState<any>(null);
  const [detectResult, setDetectResult] = useState<any>(null);

  const loadConfig = useCallback(async () => {
    setLoading(true);
    try {
      const [cfgRes, syncRes] = await Promise.all([
        fetch("/api/config"),
        fetch("/api/sync"),
      ]);
      const cfg = await cfgRes.json();
      const sync = await syncRes.json();
      setConfig(cfg);
      setConnection(sync.connection);
      setServerPath(cfg.ivms?.serverPath || "");
      setSyncInterval(cfg.sync?.intervalSeconds || 60);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadConfig(); }, [loadConfig]);

  const handleDetect = async () => {
    if (!serverPath.trim()) return;
    setDetecting(true);
    setDetectResult(null);
    try {
      const res = await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ serverPath: serverPath.trim() }),
      });
      const data = await res.json();
      setDetectResult(data);
      setConfig(data.config);
      // Автоматически тестируем подключение
      handleTest();
    } catch (err) {
      console.error(err);
    } finally {
      setDetecting(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    try {
      const res = await fetch("/api/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "test" }),
      });
      const data = await res.json();
      setConnection(data);
    } catch (err) {
      console.error(err);
    } finally {
      setTesting(false);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    setSyncResult(null);
    try {
      const res = await fetch("/api/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sync" }),
      });
      const data = await res.json();
      setSyncResult(data);
      loadConfig();
    } catch (err) {
      console.error(err);
    } finally {
      setSyncing(false);
    }
  };

  const handleAutoSync = async (enabled: boolean) => {
    try {
      await fetch("/api/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "auto", enabled, intervalSeconds: syncInterval }),
      });
      loadConfig();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 text-primary-500 animate-spin" />
      </div>
    );
  }

  const isConfigured = config?.ivms?.attendanceDb || config?.ivms?.personalDb;

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Настройки</h1>

      {/* Блок: О системе */}
      <div className="card p-6 mb-6">
        <div className="flex items-start gap-3">
          <Info className="w-5 h-5 text-blue-500 mt-0.5" />
          <div>
            <h2 className="font-semibold text-gray-900">О системе</h2>
            <p className="text-sm text-gray-600 mt-1">
              Система учёта посещаемости. Подключается к базе данных iVMS-4200 в режиме
              <strong> только чтение</strong> — не влияет на работу турникетов. Данные
              синхронизируются автоматически.
            </p>
          </div>
        </div>
      </div>

      {/* Блок: Подключение к iVMS */}
      <div className="card p-6 mb-6">
        <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <Plug className="w-5 h-5 text-primary-500" />
          Подключение к iVMS-4200
        </h2>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Путь к папке Server iVMS-4200
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={serverPath}
                onChange={(e) => setServerPath(e.target.value)}
                placeholder="D:\Туриникеты\Server"
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
              <button
                onClick={handleDetect}
                disabled={detecting || !serverPath.trim()}
                className="btn-primary px-4 py-2 flex items-center gap-2 disabled:opacity-50"
              >
                {detecting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <FolderSearch className="w-4 h-4" />
                )}
                Найти БД
              </button>
            </div>
            <p className="text-xs text-gray-400 mt-1">
              Укажите путь к папке Server установки iVMS-4200. Система автоматически найдёт файлы баз данных.
            </p>
          </div>

          {/* Результат автоопределения */}
          {detectResult && (
            <div className={`p-4 rounded-lg border text-sm ${
              detectResult.detected?.found
                ? "bg-green-50 border-green-200"
                : "bg-yellow-50 border-yellow-200"
            }`}>
              <p className="font-medium mb-2">
                {detectResult.detected?.found
                  ? "✅ Все файлы БД найдены!"
                  : "⚠️ Некоторые файлы не найдены:"}
              </p>
              {detectResult.detected?.errors?.map((err: string, i: number) => (
                <p key={i} className="text-red-600 text-xs">{err}</p>
              ))}
            </div>
          )}

          {/* Статус файлов БД */}
          {isConfigured && (
            <div className="space-y-2">
              <h3 className="text-sm font-medium text-gray-600">Файлы баз данных:</h3>
              {[
                { label: "Посещаемость", path: config?.ivms?.attendanceDb, key: "attendance" },
                { label: "Персонал", path: config?.ivms?.personalDb, key: "personal" },
                { label: "Контроль доступа", path: config?.ivms?.accessDb, key: "access" },
              ].map((db) => (
                <div key={db.key} className="flex items-center gap-2 text-sm">
                  {db.path ? (
                    <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-400 shrink-0" />
                  )}
                  <span className="font-medium text-gray-700 w-40">{db.label}:</span>
                  <span className="text-xs text-gray-500 truncate">{db.path || "не найден"}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Блок: Статус подключения */}
      {isConfigured && (
        <div className="card p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900 flex items-center gap-2">
              <Database className="w-5 h-5 text-primary-500" />
              Статус подключения
            </h2>
            <button
              onClick={handleTest}
              disabled={testing}
              className="text-sm text-primary-600 hover:text-primary-800 flex items-center gap-1"
            >
              {testing ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
              Проверить
            </button>
          </div>

          {connection && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className={`p-4 rounded-lg border ${connection.attendance.connected ? "bg-green-50 border-green-200" : "bg-red-50 border-red-200"}`}>
                <div className="flex items-center gap-2 mb-1">
                  {connection.attendance.connected ? (
                    <CheckCircle2 className="w-4 h-4 text-green-600" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-500" />
                  )}
                  <span className="font-medium text-sm">Посещаемость</span>
                </div>
                {connection.attendance.connected && (
                  <div className="text-xs text-gray-500 ml-6">
                    <p>{connection.attendance.tables} таблиц</p>
                    <p>{connection.attendance.records} записей проходов</p>
                  </div>
                )}
              </div>

              <div className={`p-4 rounded-lg border ${connection.personal.connected ? "bg-green-50 border-green-200" : "bg-red-50 border-red-200"}`}>
                <div className="flex items-center gap-2 mb-1">
                  {connection.personal.connected ? (
                    <CheckCircle2 className="w-4 h-4 text-green-600" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-500" />
                  )}
                  <span className="font-medium text-sm">Персонал</span>
                </div>
                {connection.personal.connected && (
                  <div className="text-xs text-gray-500 ml-6">
                    <p>{connection.personal.personnel} человек</p>
                    <p>{connection.personal.orgs} организаций</p>
                  </div>
                )}
              </div>

              <div className={`p-4 rounded-lg border ${connection.access.connected ? "bg-green-50 border-green-200" : "bg-red-50 border-red-200"}`}>
                <div className="flex items-center gap-2 mb-1">
                  {connection.access.connected ? (
                    <CheckCircle2 className="w-4 h-4 text-green-600" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-500" />
                  )}
                  <span className="font-medium text-sm">Контроль доступа</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Блок: Синхронизация */}
      {isConfigured && (
        <div className="card p-6 mb-6">
          <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <RefreshCw className="w-5 h-5 text-primary-500" />
            Синхронизация данных
          </h2>

          <div className="space-y-4">
            {/* Ручная синхронизация */}
            <div className="flex items-center gap-3">
              <button
                onClick={handleSync}
                disabled={syncing}
                className="btn-primary px-6 py-2 flex items-center gap-2 disabled:opacity-50"
              >
                {syncing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
                {syncing ? "Синхронизация..." : "Синхронизировать сейчас"}
              </button>
            </div>

            {/* Результат синхронизации */}
            {syncResult && (
              <div className={`p-4 rounded-lg border text-sm ${
                syncResult.success ? "bg-green-50 border-green-200" : "bg-red-50 border-red-200"
              }`}>
                <p className="font-medium mb-2">
                  {syncResult.success ? "✅ " : "❌ "}{syncResult.message}
                </p>
                {syncResult.success && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-2 text-xs text-gray-600">
                    <div className="flex items-center gap-1">
                      <Users className="w-3 h-3" />
                      <span>Пользователи: {syncResult.personnel}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <CalendarCheck className="w-3 h-3" />
                      <span>События: {syncResult.events}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Database className="w-3 h-3" />
                      <span>Посещаемость: {syncResult.attendanceDetails}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span>{syncResult.duration}мс</span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Автосинхронизация */}
            <div className="border-t pt-4">
              <h3 className="text-sm font-medium text-gray-700 mb-3">Автосинхронизация</h3>
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 text-sm">
                  <span className="text-gray-600">Интервал (сек):</span>
                  <input
                    type="number"
                    value={syncInterval}
                    onChange={(e) => setSyncInterval(Math.max(10, parseInt(e.target.value) || 60))}
                    min={10}
                    max={3600}
                    className="w-20 px-2 py-1 border border-gray-300 rounded text-sm"
                  />
                </label>
                {config?.sync?.enabled ? (
                  <button
                    onClick={() => handleAutoSync(false)}
                    className="px-4 py-1.5 bg-red-100 text-red-700 rounded-lg text-sm flex items-center gap-1 hover:bg-red-200"
                  >
                    <Pause className="w-3.5 h-3.5" />
                    Остановить
                  </button>
                ) : (
                  <button
                    onClick={() => handleAutoSync(true)}
                    className="px-4 py-1.5 bg-green-100 text-green-700 rounded-lg text-sm flex items-center gap-1 hover:bg-green-200"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Запустить
                  </button>
                )}
              </div>
              {config?.sync?.enabled && (
                <p className="text-xs text-green-600 mt-2">
                  ● Автосинхронизация активна — обновление каждые {config.sync.intervalSeconds}с
                </p>
              )}
            </div>

            {/* Последняя синхронизация */}
            {config?.sync?.lastSync && (
              <div className="border-t pt-4">
                <h3 className="text-sm font-medium text-gray-700 mb-2">Последняя синхронизация</h3>
                <div className="text-sm text-gray-600 space-y-1">
                  <p>
                    <span className="text-gray-400">Время:</span>{" "}
                    {new Date(config.sync.lastSync).toLocaleString("ru-RU")}
                  </p>
                  <p>
                    <span className="text-gray-400">Статус:</span>{" "}
                    <span className={config.sync.lastSyncStatus === "success" ? "text-green-600" : "text-red-600"}>
                      {config.sync.lastSyncStatus === "success" ? "Успешно" : "Ошибка"}
                    </span>
                  </p>
                  {config.sync.lastSyncMessage && (
                    <p className="text-xs text-gray-500">{config.sync.lastSyncMessage}</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Блок: Архитектура */}
      <div className="card p-6 mb-6">
        <h2 className="font-semibold text-gray-900 mb-4">Архитектура</h2>
        <div className="space-y-3 text-sm text-gray-600">
          <div className="flex items-start gap-3">
            <span className="w-2 h-2 rounded-full bg-green-500 mt-1.5 shrink-0" />
            <p><strong>Независимость:</strong> Наша система не влияет на работу iVMS-4200. Подключение к БД iVMS в режиме только чтения. Турникеты работают автономно.</p>
          </div>
          <div className="flex items-start gap-3">
            <span className="w-2 h-2 rounded-full bg-blue-500 mt-1.5 shrink-0" />
            <p><strong>Портативность:</strong> Устанавливается на любой компьютер с iVMS-4200. Достаточно указать путь к папке Server.</p>
          </div>
          <div className="flex items-start gap-3">
            <span className="w-2 h-2 rounded-full bg-purple-500 mt-1.5 shrink-0" />
            <p><strong>Своя БД:</strong> <code className="bg-gray-100 px-1 rounded">data/school.db</code> — все данные копируются из iVMS и хранятся отдельно.</p>
          </div>
          <div className="flex items-start gap-3">
            <span className="w-2 h-2 rounded-full bg-orange-500 mt-1.5 shrink-0" />
            <p><strong>Синхронизация:</strong> Фоновый процесс периодически читает БД iVMS и обновляет нашу БД. Также доступен ручной импорт CSV.</p>
          </div>
        </div>
      </div>

      {/* Блок: API */}
      <div className="card p-6">
        <h2 className="font-semibold text-gray-900 mb-4">API эндпоинты</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr className="text-left text-gray-500">
                <th className="px-3 py-2 font-medium">Метод</th>
                <th className="px-3 py-2 font-medium">URL</th>
                <th className="px-3 py-2 font-medium">Описание</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 font-mono text-xs">
              {[
                ["GET", "/api/dashboard", "Статистика дашборда"],
                ["GET", "/api/attendance", "Отчёт по посещаемости"],
                ["GET", "/api/users", "Список пользователей"],
                ["GET", "/api/users/[id]", "Профиль пользователя"],
                ["GET", "/api/classes", "Список классов"],
                ["GET", "/api/classes/[id]", "Детали класса"],
                ["POST", "/api/import", "Импорт данных из CSV"],
                ["GET", "/api/config", "Текущая конфигурация"],
                ["POST", "/api/config", "Обновить конфигурацию"],
                ["GET", "/api/sync", "Статус синхронизации"],
                ["POST", "/api/sync", "Запуск синхронизации"],
              ].map(([method, url, desc]) => (
                <tr key={url} className="hover:bg-gray-50">
                  <td className="px-3 py-2">
                    <span className={method === "GET" ? "badge-green" : "badge-blue"}>{method}</span>
                  </td>
                  <td className="px-3 py-2 text-gray-700">{url}</td>
                  <td className="px-3 py-2 text-gray-500 font-sans">{desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
