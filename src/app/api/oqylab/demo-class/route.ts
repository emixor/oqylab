import { NextResponse } from "next/server";
import { generateDemoClass } from "@/lib/oqylab/demo";

export const runtime = "nodejs";

// ============================================================
// GET /api/oqylab/demo-class — the probabilistic demo roster
// (W5): 12 fictional students, deterministic LCG seed 2026,
// flagged «демо». Same route used by the client-side generator —
// the teacher analytics pipeline is uniform either way.
// ============================================================

export async function GET() {
  const learners = generateDemoClass(2026);
  return NextResponse.json({
    ok: true,
    data: {
      demo: true,
      learners,
    },
  });
}
