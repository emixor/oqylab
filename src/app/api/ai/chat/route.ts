import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { aiChat } from "@/lib/ai/engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// ============================================================
// POST /api/ai/chat — the unified multi-provider chat surface.
// Walks the full fallback chain (z.ai cloud → local runtimes →
// custom endpoints) and returns the reply + the trail so the
// UI can show which brain answered. Existing feature routes
// (tutor, hint, …) keep their own contracts; this is the
// power-user / settings-panel / test surface.
// ============================================================

const msgSchema = z.object({
  role: z.enum(["system", "user", "assistant"]),
  content: z.string().trim().min(1).max(4000),
});

const bodySchema = z.object({
  messages: z.array(msgSchema).min(1).max(24),
  maxTokens: z.number().int().min(16).max(4096).optional(),
  temperature: z.number().min(0).max(2).optional(),
  jsonMode: z.boolean().optional(),
  feature: z.string().max(40).optional(),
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
  const { messages, maxTokens, temperature, jsonMode } = parsed.data;
  const feature = parsed.data.feature ?? "chat";

  const out = await aiChat(
    { messages, maxTokens, temperature, jsonMode },
    { feature, totalTimeoutMs: 55000 }
  );
  if (!out.ok) {
    return NextResponse.json({
      ok: true,
      data: { reply: null, error: out.error, trail: out.trail },
    });
  }
  return NextResponse.json({
    ok: true,
    data: {
      reply: out.result.text,
      provider: out.result.providerKind,
      providerName: out.result.providerName,
      model: out.result.model ?? null,
      usage: out.result.usage ?? null,
      trail: out.trail,
    },
  });
}
