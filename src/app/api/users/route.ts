import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { v4 as uuid } from "uuid";

export async function GET(req: NextRequest) {
  const type = req.nextUrl.searchParams.get("type");
  const classId = req.nextUrl.searchParams.get("classId");
  const search = req.nextUrl.searchParams.get("q");
  const db = getDb();

  let query = `SELECT u.*, c.name as class_name FROM users u LEFT JOIN classes c ON u.class_id=c.id WHERE 1=1`;
  const params: any[] = [];

  if (type) { query += ` AND u.type=?`; params.push(type); }
  if (classId) { query += ` AND u.class_id=?`; params.push(classId); }
  if (search) { query += ` AND u.name LIKE ?`; params.push(`%${search}%`); }
  query += ` ORDER BY c.name, u.name`;

  const users = db.prepare(query).all(...params);
  return NextResponse.json(users);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const db = getDb();
  const id = body.id || uuid();

  db.prepare(
    `INSERT INTO users (id, ivms_id, name, type, class_id, phone, email) VALUES (?,?,?,?,?,?,?)`
  ).run(id, body.ivms_id || id, body.name, body.type, body.class_id || null, body.phone || "", body.email || "");

  return NextResponse.json({ id });
}
