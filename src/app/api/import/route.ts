import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { v4 as uuid } from "uuid";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    if (body.type === "csv") {
      return importCSV(body.data);
    }

    if (body.type === "events") {
      return importEvents(body.events);
    }

    return NextResponse.json({ error: "Unknown import type" }, { status: 400 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

function importCSV(csvText: string) {
  const db = getDb();
  const lines = csvText.trim().split("\n");
  if (lines.length < 2) {
    return NextResponse.json({ error: "Empty CSV" }, { status: 400 });
  }

  const header = lines[0].split(",").map((h: string) => h.trim().toLowerCase());
  let imported = 0;
  let skipped = 0;

  const insertEvent = db.prepare(
    `INSERT INTO events (user_id, timestamp, direction, gate_id, source, raw_data)
     VALUES (?, ?, ?, ?, 'ivms', ?)`
  );

  const findUser = db.prepare(`SELECT id FROM users WHERE ivms_id=?`);

  const tx = db.transaction(() => {
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(",").map((c: string) => c.trim());
      if (cols.length < 3) { skipped++; continue; }

      const idIdx = header.indexOf("id") >= 0 ? header.indexOf("id") : header.indexOf("card_no") >= 0 ? header.indexOf("card_no") : header.indexOf("person_id") >= 0 ? header.indexOf("person_id") : 0;
      const timeIdx = header.indexOf("time") >= 0 ? header.indexOf("time") : header.indexOf("timestamp") >= 0 ? header.indexOf("timestamp") : header.indexOf("event_time") >= 0 ? header.indexOf("event_time") : 1;
      const dirIdx = header.indexOf("direction") >= 0 ? header.indexOf("direction") : header.indexOf("event_type") >= 0 ? header.indexOf("event_type") : 2;
      const gateIdx = header.indexOf("gate") >= 0 ? header.indexOf("gate") : header.indexOf("door") >= 0 ? header.indexOf("door") : header.indexOf("gate_id") >= 0 ? header.indexOf("gate_id") : -1;

      const ivmsId = cols[idIdx];
      const timestamp = cols[timeIdx];
      let direction = cols[dirIdx]?.toLowerCase();
      const gate = gateIdx >= 0 ? cols[gateIdx] : "";

      if (direction.includes("entry") || direction.includes("in") || direction === "1" || direction.includes("вход")) {
        direction = "in";
      } else if (direction.includes("exit") || direction.includes("out") || direction === "2" || direction.includes("выход")) {
        direction = "out";
      } else {
        skipped++;
        continue;
      }

      const user = findUser.get(ivmsId) as any;
      if (!user) { skipped++; continue; }

      insertEvent.run(user.id, timestamp, direction, gate, lines[i]);
      imported++;
    }
  });

  tx();
  return NextResponse.json({ imported, skipped });
}

function importEvents(events: any[]) {
  const db = getDb();
  let imported = 0;
  let skipped = 0;

  const insertEvent = db.prepare(
    `INSERT INTO events (user_id, timestamp, direction, gate_id, source, raw_data)
     VALUES (?, ?, ?, ?, 'ivms', ?)`
  );

  const findUser = db.prepare(`SELECT id FROM users WHERE ivms_id=?`);

  const tx = db.transaction(() => {
    for (const ev of events) {
      const user = findUser.get(ev.id || ev.ivms_id || ev.card_no) as any;
      if (!user) { skipped++; continue; }

      let direction = (ev.direction || ev.event_type || "").toLowerCase();
      if (direction.includes("entry") || direction.includes("in") || direction === "1") {
        direction = "in";
      } else if (direction.includes("exit") || direction.includes("out") || direction === "2") {
        direction = "out";
      } else {
        skipped++;
        continue;
      }

      insertEvent.run(user.id, ev.timestamp || ev.time, direction, ev.gate_id || ev.door || "", JSON.stringify(ev));
      imported++;
    }
  });

  tx();
  return NextResponse.json({ imported, skipped });
}
