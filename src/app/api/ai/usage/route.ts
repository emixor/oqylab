import { NextResponse } from "next/server";
import { usageSummary } from "@/lib/ai/usage";
import { isAiMock } from "@/lib/oqylab/aimock";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ============================================================
// GET /api/ai/usage — today's per-provider usage snapshot
// (calls, ok/fail split, tokens, avg latency) for the AI
// Settings panel and quota meters.
// ============================================================

export async function GET() {
  try {
    const usage = await usageSummary();
    return NextResponse.json({ ok: true, data: { usage, mock: isAiMock() } });
  } catch {
    return NextResponse.json({ ok: false, error: "DB_ERROR" }, { status: 500 });
  }
}
