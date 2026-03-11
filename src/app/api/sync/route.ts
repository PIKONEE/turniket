import { NextRequest, NextResponse } from "next/server";
import { runSync, startAutoSync, stopAutoSync } from "@/lib/sync";
import { getConfig, saveConfig } from "@/lib/config";
import { testConnection } from "@/lib/ivms-reader";

export async function GET() {
  const config = getConfig();
  const connection = testConnection();

  return NextResponse.json({
    sync: config.sync,
    connection,
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json();

  // Ручной запуск синхронизации
  if (body.action === "sync") {
    const result = runSync();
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

  // Тест подключения
  if (body.action === "test") {
    const connection = testConnection();
    return NextResponse.json(connection);
  }

  return NextResponse.json({ error: "Неизвестное действие" }, { status: 400 });
}
