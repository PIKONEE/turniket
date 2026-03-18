import { NextRequest, NextResponse } from "next/server";
import { runSync, startAutoSync, stopAutoSync } from "@/lib/sync";
import { getConfig, saveConfig } from "@/lib/config";
import { testConnection } from "@/lib/mssql-reader";

export async function GET() {
  const config = getConfig();
  let connection = { success: false, message: "Не проверено" };
  try {
    connection = await testConnection();
  } catch (err: any) {
    connection = { success: false, message: err.message };
  }

  return NextResponse.json({
    sync: config.sync,
    sqlServer: {
      enabled: config.sqlServer.enabled,
      host: config.sqlServer.host,
      port: config.sqlServer.port,
      database: config.sqlServer.database,
      tableName: config.sqlServer.tableName,
    },
    connection,
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json();

  // Ручной запуск синхронизации
  if (body.action === "sync") {
    const result = await runSync();
    return NextResponse.json(result);
  }

  // Включение/выключение автосинхронизации
  if (body.action === "auto") {
    const config = getConfig();
    const enabled = body.enabled !== false;
    const interval = body.intervalSeconds || config.sync.intervalSeconds || 60;

    saveConfig({
      sync: { ...config.sync, enabled, intervalSeconds: interval },
    });

    if (enabled) {
      startAutoSync();
    } else {
      stopAutoSync();
    }

    return NextResponse.json({
      enabled,
      intervalSeconds: interval,
      message: enabled
        ? `Автосинхронизация включена (каждые ${interval}с)`
        : "Автосинхронизация выключена",
    });
  }

  // Тест подключения к SQL Server
  if (body.action === "test") {
    try {
      const connection = await testConnection();
      return NextResponse.json(connection);
    } catch (err: any) {
      return NextResponse.json({ success: false, message: err.message });
    }
  }

  // Сохранение настроек SQL Server
  if (body.action === "saveSqlServer") {
    saveConfig({
      sqlServer: {
        enabled: body.enabled ?? true,
        host: body.host || "localhost",
        port: body.port || 1433,
        database: body.database || "ivms_attendance",
        user: body.user || "ivms_user",
        password: body.password || "",
        tableName: body.tableName || "attendance_records",
      },
    });
    return NextResponse.json({ success: true, message: "Настройки SQL Server сохранены" });
  }

  return NextResponse.json({ error: "Неизвестное действие" }, { status: 400 });
}
