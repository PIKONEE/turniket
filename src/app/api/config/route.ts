import { NextRequest, NextResponse } from "next/server";
import { getConfig, saveConfig, autoDetectPaths, validateSqliteFile } from "@/lib/config";

export async function GET() {
  const config = getConfig();
  return NextResponse.json(config);
}

export async function POST(req: NextRequest) {
  const body = await req.json();

  // Если передан serverPath — автоопределение путей
  if (body.serverPath) {
    const detected = autoDetectPaths(body.serverPath);
    const config = saveConfig({
      ivms: {
        serverPath: body.serverPath,
        attendanceDb: detected.attendanceDb,
        personalDb: detected.personalDb,
        accessDb: detected.accessDb,
      },
    });

    return NextResponse.json({
      config,
      detected,
      validation: {
        attendanceDb: detected.attendanceDb ? validateSqliteFile(detected.attendanceDb) : false,
        personalDb: detected.personalDb ? validateSqliteFile(detected.personalDb) : false,
        accessDb: detected.accessDb ? validateSqliteFile(detected.accessDb) : false,
      },
    });
  }

  // Ручная установка путей
  if (body.ivms) {
    const validation: Record<string, boolean> = {};
    if (body.ivms.attendanceDb) validation.attendanceDb = validateSqliteFile(body.ivms.attendanceDb);
    if (body.ivms.personalDb) validation.personalDb = validateSqliteFile(body.ivms.personalDb);
    if (body.ivms.accessDb) validation.accessDb = validateSqliteFile(body.ivms.accessDb);

    const config = saveConfig({ ivms: body.ivms });
    return NextResponse.json({ config, validation });
  }

  // Обновление настроек синхронизации
  if (body.sync !== undefined) {
    const config = saveConfig({ sync: body.sync });
    return NextResponse.json({ config });
  }

  return NextResponse.json({ error: "Неизвестный запрос" }, { status: 400 });
}
