import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { runAgentTurn } from "@/lib/ai/agent/run";
import type { Lang } from "@/lib/oqylab/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// ============================================================
// POST /api/ai/agent — one agentic AI Tutor turn.
// Body: { messages (last ≤12), lang, skillSlug?, role?, sessionId,
//         context {tab, grade, θ, streak, online, phase} }.
// The context carries NO personal data — only anonymous skill
// scores. app_control actions are validated server-side and
// executed by the client dispatcher after the reply renders.
// ============================================================

const msgSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(4000),
});

const bodySchema = z.object({
  messages: z.array(msgSchema).min(1).max(12),
  lang: z.enum(["kk", "ru", "en"]),
  skillSlug: z.string().max(60).optional(),
  role: z.enum(["student", "teacher", "judge"]).optional(),
  sessionId: z.string().min(4).max(64),
  context: z
    .object({
      tab: z.string().max(30).optional(),
      grade: z.number().int().min(1).max(12).optional(),
      theta: z.record(z.string(), z.number()).optional(),
      streakDays: z.number().int().min(0).max(3650).optional(),
      online: z.boolean().optional(),
      phase: z.string().max(20).optional(),
    })
    .optional(),
});

export async function POST(req: NextRequest) {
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

  try {
    const out = await runAgentTurn({
      ...parsed.data,
      lang: parsed.data.lang as Lang,
    });
    if (out.reply === "RATE_LIMIT") {
      return NextResponse.json({ ok: false, error: "RATE_LIMIT" }, { status: 429 });
    }
    return NextResponse.json({ ok: true, data: out });
  } catch {
    return NextResponse.json({ ok: false, error: "AGENT_CRASH" }, { status: 500 });
  }
}
