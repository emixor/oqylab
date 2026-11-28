import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  catalogForClient,
  removeProvider,
  resolveChain,
  upsertProvider,
  validateProviderInput,
  BUILTIN_ZAI_ID,
} from "@/lib/ai/providers";
import { usageSummary } from "@/lib/ai/usage";
import { maskSecret } from "@/lib/ai/secrets";
import { isAiMock } from "@/lib/oqylab/aimock";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ============================================================
// /api/ai/providers — the multi-provider control surface.
//   GET    → catalog + configured chain (secrets masked) + usage
//   POST   → upsert a provider (validate first)
//   DELETE ?id= → remove (the built-in z.ai row can only be
//            disabled, never removed)
// ============================================================

const providerSchema = z.object({
  id: z.string().max(64).optional(),
  kind: z.string().min(1).max(40),
  name: z.string().max(60).optional(),
  baseUrl: z.string().max(300).optional(),
  model: z.string().max(200).optional(),
  apiKey: z.string().max(400).optional(),
  enabled: z.boolean().optional(),
  priority: z.number().int().min(1).max(1000).optional(),
  timeoutMs: z.number().int().min(2000).max(120000).optional(),
  dailyLimitCalls: z.number().int().min(0).max(1000000).nullable().optional(),
  dailyLimitTokens: z.number().int().min(0).max(100000000).nullable().optional(),
  supportsTools: z.boolean().optional(),
  notes: z.string().max(500).optional(),
});

export async function GET() {
  try {
    const chain = await resolveChain({ includeDisabled: true, refresh: true });
    const usage = await usageSummary();
    return NextResponse.json({
      ok: true,
      data: {
        catalog: catalogForClient(),
        mock: isAiMock(),
        providers: chain.map((p) => ({
          id: p.id,
          kind: p.kind,
          name: p.name,
          baseUrl: p.baseUrl ?? null,
          model: p.model ?? null,
          apiKeyMasked: maskSecret(p.apiKey ? p.apiKey : null),
          hasApiKey: Boolean(p.apiKey),
          enabled: p.enabled,
          priority: p.priority,
          timeoutMs: p.timeoutMs,
          dailyLimitCalls: p.dailyLimitCalls ?? null,
          dailyLimitTokens: p.dailyLimitTokens ?? null,
          supportsTools: p.supportsTools,
          notes: p.notes ?? null,
          status: p.status ?? { state: "unverified" },
          builtin: Boolean(p.builtin),
        })),
        usage,
      },
    });
  } catch {
    return NextResponse.json({ ok: false, error: "DB_ERROR" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "BAD_JSON" }, { status: 400 });
  }
  const parsed = providerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "BAD_BODY" }, { status: 400 });
  }
  const invalid = validateProviderInput(parsed.data);
  if (invalid) {
    return NextResponse.json({ ok: false, error: invalid }, { status: 400 });
  }
  try {
    const p = await upsertProvider(parsed.data);
    return NextResponse.json({
      ok: true,
      data: {
        id: p.id,
        kind: p.kind,
        name: p.name,
        enabled: p.enabled,
        priority: p.priority,
      },
    });
  } catch {
    return NextResponse.json({ ok: false, error: "DB_ERROR" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ ok: false, error: "NO_ID" }, { status: 400 });
  if (id === BUILTIN_ZAI_ID) {
    return NextResponse.json({ ok: false, error: "BUILTIN_IMMORTAL" }, { status: 400 });
  }
  try {
    const removed = await removeProvider(id);
    if (!removed) return NextResponse.json({ ok: false, error: "NOT_FOUND" }, { status: 404 });
    return NextResponse.json({ ok: true, data: { removed: id } });
  } catch {
    return NextResponse.json({ ok: false, error: "DB_ERROR" }, { status: 500 });
  }
}
