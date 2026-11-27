// GET /api/district — anonymised school-level skill stats (the B2G payer view).
// Prisma + SQLite. Children NEVER appear here: only schools × three skills.

import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function ensureSchema() {
  const { db } = await import("@/lib/db");
  await db.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS SchoolStat (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    schoolName TEXT NOT NULL,
    region TEXT NOT NULL,
    kind TEXT NOT NULL,
    skillFind REAL NOT NULL DEFAULT 0,
    skillInfer REAL NOT NULL DEFAULT 0,
    skillEvaluate REAL NOT NULL DEFAULT 0
  )`);
  const count = await db.$queryRawUnsafe<{ n: number | bigint }[]>(
    "SELECT COUNT(*) as n FROM SchoolStat"
  );
  if (Number(count[0]?.n ?? 0) === 0) {
    await db.$executeRawUnsafe(
      `INSERT INTO SchoolStat (schoolName, region, kind, skillFind, skillInfer, skillEvaluate) VALUES
       ('QCS (Астана)', 'Astana', 'city-ib', 71, 58, 44),
       ('Школа №67 (Астана, переполненная)', 'Astana', 'city', 62, 47, 35),
       ('Коргалжынская СШ (село)', 'Akmola', 'village', 54, 38, 29)`
    );
  }
  return db;
}

export async function GET() {
  try {
    const db = await ensureSchema();
    const schools = await db.$queryRawUnsafe(
      "SELECT id, schoolName, region, kind, skillFind, skillInfer, skillEvaluate FROM SchoolStat ORDER BY skillEvaluate ASC"
    );
    return NextResponse.json({ schools });
  } catch {
    return NextResponse.json({ schools: [] }, { status: 200 });
  }
}
