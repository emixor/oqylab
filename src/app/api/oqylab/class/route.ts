import { NextRequest, NextResponse } from "next/server";
import { createHash, randomBytes } from "crypto";
import { db } from "@/lib/db";

export const runtime = "nodejs";

// ============================================================
// /api/oqylab/class (W10) — class codes ABC-123, teacherKey
// hashed at rest (shown once, stored only in the teacher's
// browser — never in URLs), restore by key, roster pull.
// GET ?code=X[&withLearners=1] + x-teacher-key header.
// POST {name} → {code, teacherKey}.
// ============================================================

function hashKey(key: string): string {
  return createHash("sha256").update(key).digest("hex");
}

function randomClassCode(): string {
  const letters = "ABCDEFGHJKMNPQRSTUVWXYZ";
  const l = () => letters[Math.floor(Math.random() * letters.length)];
  return `${l()}${l()}${l()}-${Math.floor(100 + Math.random() * 900)}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = String(body.name ?? "").slice(0, 60).trim() || "Класс";
    const teacherKey = randomBytes(18).toString("base64url");
    let code = randomClassCode();
    // avoid collisions
    for (let i = 0; i < 5; i++) {
      const exists = await db.classRoom.findUnique({ where: { code } });
      if (!exists) break;
      code = randomClassCode();
    }
    const room = await db.classRoom.create({
      data: { code, name, teacherKeyHash: hashKey(teacherKey) },
    });
    return NextResponse.json({
      ok: true,
      data: { id: room.id, code: room.code, teacherKey },
    });
  } catch {
    return NextResponse.json({ ok: false, error: "DB_ERROR" });
  }
}

export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const code = (url.searchParams.get("code") ?? "").toUpperCase().trim();
    const withLearners = url.searchParams.get("withLearners") === "1";
    const key = req.headers.get("x-teacher-key") ?? "";
    if (!code) return NextResponse.json({ ok: false, error: "NO_SOURCE" });

    const room = await db.classRoom.findUnique({ where: { code } });
    if (!room) return NextResponse.json({ ok: false, error: "NOT_FOUND" });

    const authorized = key !== "" && hashKey(key) === room.teacherKeyHash;

    const packs = await db.classPack.findMany({ where: { classId: room.id } });
    const data: Record<string, unknown> = {
      id: room.id,
      code: room.code,
      name: room.name,
      packs: packs.map((p) => p.packId),
      authorized,
    };

    if (withLearners) {
      if (!authorized) {
        return NextResponse.json({ ok: false, error: "FORBIDDEN" });
      }
      const attempts = await db.attempt.findMany({
        where: { classCode: code },
        orderBy: { ts: "asc" },
      });
      // group by student
      const byStudent = new Map<
        string,
        { id: string; name: string; identity: string; grade: number; attempts: unknown[] }
      >();
      for (const a of attempts) {
        if (!byStudent.has(a.studentId)) {
          byStudent.set(a.studentId, {
            id: a.studentId,
            name: a.answer ? a.studentId : a.studentId, // display name sync'd separately
            identity: a.studentId,
            grade: 7,
            attempts: [],
          });
        }
        byStudent.get(a.studentId)!.attempts.push({
          textId: a.textId,
          questionId: a.questionId,
          skill: a.skill,
          level: a.level,
          score: a.score,
          hints: a.hints,
          ts: Number(a.ts),
          outcome: a.outcome ?? undefined,
          evidenceOk: a.evidenceOk ?? undefined,
          confidence: a.confidence ?? undefined,
          firstTry: a.firstTry,
          trap: (a.trap as string) ?? undefined,
        });
      }
      data.learners = Array.from(byStudent.values());
    }

    return NextResponse.json({ ok: true, data });
  } catch {
    return NextResponse.json({ ok: false, error: "DB_ERROR" });
  }
}
