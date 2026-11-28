import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";

// ============================================================
// POST /api/oqylab/quiz-attempt — fire-and-forget persistence
// of a finished quiz run. Client ignores errors by design.
// Finds-or-creates the Quiz row (topic+lang), then appends a
// QuizAttempt. studentId is the ANONYMOUS identity code from
// the client store — never a real name.
// ============================================================

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  topic: z.string().trim().min(1).max(120),
  lang: z.enum(["kk", "ru", "en"]),
  score: z.number().int().min(0),
  total: z.number().int().min(1).max(40),
  studentId: z.string().trim().min(1).max(64).optional(),
  questions: z
    .array(
      z.object({
        q: z.string().max(500),
        options: z.array(z.string().max(200)).length(4),
        correct: z.number().int().min(0).max(3),
      })
    )
    .max(10)
    .optional(),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "BAD_JSON" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "BAD_BODY" }, { status: 400 });
  }
  const { topic, lang, score, total, studentId, questions } = parsed.data;

  try {
    let quiz = await db.quiz.findFirst({
      where: { topic, lang },
      orderBy: { createdAt: "desc" },
    });
    if (!quiz) {
      quiz = await db.quiz.create({
        data: {
          title: topic.slice(0, 120),
          topic: topic.slice(0, 120),
          lang,
          questions: JSON.stringify(questions ?? []),
        },
      });
    }
    await db.quizAttempt.create({
      data: {
        quizId: quiz.id,
        studentId: studentId ?? "anon",
        score,
        total,
        ts: BigInt(Date.now()),
      },
    });
    return NextResponse.json({ ok: true, data: { saved: true } }, { status: 200 });
  } catch {
    // fire-and-forget: the client keeps its local history anyway
    return NextResponse.json({ ok: false, error: "DB_ERROR" }, { status: 200 });
  }
}
