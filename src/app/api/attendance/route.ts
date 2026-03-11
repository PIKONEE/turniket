import { NextRequest, NextResponse } from "next/server";
import { getAttendanceReport } from "@/lib/db";

export async function GET(req: NextRequest) {
  const date = req.nextUrl.searchParams.get("date") || undefined;
  const type = req.nextUrl.searchParams.get("type") || undefined;
  const classId = req.nextUrl.searchParams.get("classId") || undefined;
  try {
    const report = getAttendanceReport({ date, type, classId });
    return NextResponse.json(report);
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
