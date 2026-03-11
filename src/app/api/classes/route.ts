import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { v4 as uuid } from "uuid";

export async function GET() {
  const db = getDb();
  const classes = db.prepare(
    `SELECT c.*, COUNT(u.id) as student_count
     FROM classes c LEFT JOIN users u ON u.class_id=c.id AND u.type='student'
     GROUP BY c.id ORDER BY c.grade, c.section`
  ).all();
  return NextResponse.json(classes);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const db = getDb();
  const id = body.id || uuid();

  db.prepare(
    `INSERT INTO classes (id, name, grade, section, schedule_start, schedule_end)
     VALUES (?,?,?,?,?,?)`
  ).run(id, body.name, body.grade, body.section || "", body.schedule_start || "08:00", body.schedule_end || "14:00");

  return NextResponse.json({ id });
}
