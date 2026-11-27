import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";

// ============================================================
// POST /api/oqylab/sync (W8/W10) — chunked (≤200) idempotent
// upsert of attempts. Client-generated ids → re-sending the same
// chunk is safe. v1 contract preserved; v2 fields optional.
// Auto-sync after each graded answer when online.
// ============================================================

interface SyncAttempt {
  id: string;
  studentId: string;
  textId: string;
  questionId: string;
  skill: string;
  level: number;
  score: number;
  hints: number;
  answer?: string | null;
  ts: number;
  outcome?: string | null;
  evidenceOk?: number | null;
  reasonOk?: boolean | null;
  confidence?: number | null;
  firstTry?: boolean;
  withHelp?: boolean;
  diagnostic?: string | null;
  trap?: string | null;
  demo?: boolean;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const attempts: SyncAttempt[] = Array.isArray(body.attempts) ? body.attempts : [];
    const classCode = body.classCode ? String(body.classCode).toUpperCase().slice(0, 12) : null;
    if (attempts.length === 0) return NextResponse.json({ ok: false, error: "NO_SOURCE" });
    if (attempts.length > 200) return NextResponse.json({ ok: false, error: "TOO_MANY" });

    let saved = 0;
    for (const a of attempts.slice(0, 200)) {
      if (!a.id || !a.studentId || !a.textId || !a.questionId) continue;
      await db.attempt.upsert({
        where: { id: a.id },
        update: {},
        create: {
          id: String(a.id).slice(0, 64),
          studentId: String(a.studentId).slice(0, 64),
          textId: String(a.textId).slice(0, 64),
          questionId: String(a.questionId).slice(0, 64),
          skill: String(a.skill ?? "locate").slice(0, 16),
          level: Number(a.level ?? 1),
          score: Number(a.score ?? 0),
          hints: Number(a.hints ?? 0),
          answer: a.answer ? String(a.answer).slice(0, 64) : null,
          ts: BigInt(Math.trunc(Number(a.ts ?? Date.now()))),
          outcome: a.outcome ? String(a.outcome).slice(0, 20) : null,
          evidenceOk: a.evidenceOk != null ? Number(a.evidenceOk) : null,
          reasonOk: a.reasonOk ?? null,
          confidence: a.confidence != null ? Number(a.confidence) : null,
          firstTry: a.firstTry ?? true,
          withHelp: a.withHelp ?? false,
          diagnostic: a.diagnostic ? String(a.diagnostic).slice(0, 10) : null,
          trap: a.trap ? String(a.trap).slice(0, 24) : null,
          classCode,
          demo: a.demo ?? false,
        },
      });
      saved++;
    }
    return NextResponse.json({ ok: true, data: { saved } });
  } catch {
    return NextResponse.json({ ok: false, error: "DB_ERROR" });
  }
}
