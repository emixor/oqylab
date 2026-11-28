import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { obfuscateSecret, maskSecret, deobfuscateSecret } from "@/lib/ai/secrets";
import { OAUTH_PRESETS, buildAuthorizeUrl, exchangeOauthCode } from "@/lib/ai/connectors";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ============================================================
// /api/ai/connectors — the agent's service connections.
//   GET                    → rows (secrets masked) + OAuth presets
//   POST action=add        → custom/builtin connector or OAuth app
//   POST action=remove     → {id}
//   POST action=test       → {id} probe the base URL
//   POST action=oauth-start   → {id} → {authorizeUrl}
//   POST action=oauth-exchange→ {state, code} → token exchange
// The OAuth redirect lands back on "/" with ?code&state; the
// client hands them to this route (single-page constraint).
// ============================================================

const addSchema = z.object({
  action: z.literal("add"),
  kind: z.enum(["custom", "oauth"]),
  name: z.string().trim().min(1).max(40),
  baseUrl: z.string().max(300).optional(),
  authType: z.enum(["none", "header", "bearer"]).optional(),
  authKey: z.string().max(400).optional(),
  oauth: z
    .object({
      authorizeUrl: z.string().max(300),
      tokenUrl: z.string().max(300),
      clientId: z.string().max(200),
      clientSecret: z.string().max(400).optional(),
      scopes: z.string().max(300).optional(),
    })
    .optional(),
});

const idActionSchema = z.object({
  action: z.enum(["remove", "test", "oauth-start"]),
  id: z.string().min(1).max(64),
});

const exchangeSchema = z.object({
  action: z.literal("oauth-exchange"),
  state: z.string().min(4).max(64),
  code: z.string().min(4).max(800),
});

export async function GET() {
  try {
    const rows = await db.connector.findMany({ orderBy: { createdAt: "asc" } });
    return NextResponse.json({
      ok: true,
      data: {
        presets: OAUTH_PRESETS,
        connectors: rows.map((r) => ({
          id: r.id,
          name: r.name,
          kind: r.kind,
          baseUrl: r.baseUrl,
          authType: r.authType,
          authKeyMasked: maskSecret(r.authKeyEnc),
          hasKey: Boolean(r.authKeyEnc),
          enabled: r.enabled,
          oauth: r.oauthConfigJson
            ? {
                ...(safeJson(r.oauthConfigJson) as Record<string, unknown>),
                clientSecret: undefined,
                clientSecretEnc: undefined,
              }
            : null,
          oauthStatus: r.oauthStatusJson
            ? {
                ...(safeJson(r.oauthStatusJson) as Record<string, unknown>),
                accessTokenEnc: undefined,
                refreshTokenEnc: undefined,
              }
            : null,
        })),
      },
    });
  } catch {
    return NextResponse.json({ ok: false, error: "DB_ERROR" }, { status: 500 });
  }
}

function safeJson(raw: string | null): unknown {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function originOf(req: NextRequest): string {
  const proto = req.headers.get("x-forwarded-proto") ?? "http";
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "localhost:3000";
  return `${proto}://${host}`;
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "BAD_JSON" }, { status: 400 });
  }

  const add = addSchema.safeParse(body);
  if (add.success) {
    const { kind, name, baseUrl, authType, authKey, oauth } = add.data;
    if (kind === "custom") {
      if (!baseUrl || !/^https?:\/\//i.test(baseUrl)) {
        return NextResponse.json({ ok: false, error: "BAD_BASE_URL" }, { status: 400 });
      }
      try {
        const row = await db.connector.create({
          data: {
            name,
            kind: "custom",
            baseUrl,
            authType: authType ?? "none",
            authKeyEnc: authKey ? obfuscateSecret(authKey) : null,
          },
        });
        return NextResponse.json({ ok: true, data: { id: row.id } });
      } catch {
        return NextResponse.json({ ok: false, error: "DB_ERROR" }, { status: 500 });
      }
    }
    // oauth connector
    if (!oauth?.authorizeUrl || !oauth.tokenUrl || !oauth.clientId) {
      return NextResponse.json({ ok: false, error: "OAUTH_INCOMPLETE" }, { status: 400 });
    }
    try {
      const row = await db.connector.create({
        data: {
          name,
          kind: "oauth",
          baseUrl: baseUrl ?? null,
          authType: "oauth",
          oauthConfigJson: JSON.stringify({
            authorizeUrl: oauth.authorizeUrl,
            tokenUrl: oauth.tokenUrl,
            clientId: oauth.clientId,
            clientSecretEnc: oauth.clientSecret ? obfuscateSecret(oauth.clientSecret) : null,
            scopes: oauth.scopes ?? "",
            redirectPath: "/",
          }),
        },
      });
      return NextResponse.json({ ok: true, data: { id: row.id } });
    } catch {
      return NextResponse.json({ ok: false, error: "DB_ERROR" }, { status: 500 });
    }
  }

  const ex = exchangeSchema.safeParse(body);
  if (ex.success) {
    const res = await exchangeOauthCode(ex.data.state, ex.data.code, originOf(req));
    if (!res.ok) return NextResponse.json({ ok: false, error: res.error }, { status: 400 });
    return NextResponse.json({ ok: true, data: { connected: true } });
  }

  const op = idActionSchema.safeParse(body);
  if (!op.success) {
    return NextResponse.json({ ok: false, error: "BAD_BODY" }, { status: 400 });
  }
  const { action, id } = op.data;

  if (action === "remove") {
    try {
      const row = await db.connector.findUnique({ where: { id } });
      if (!row) return NextResponse.json({ ok: false, error: "NOT_FOUND" }, { status: 404 });
      await db.connector.delete({ where: { id } });
      return NextResponse.json({ ok: true, data: { removed: id } });
    } catch {
      return NextResponse.json({ ok: false, error: "DB_ERROR" }, { status: 500 });
    }
  }

  if (action === "oauth-start") {
    const res = await buildAuthorizeUrl(id, originOf(req));
    if (!res.ok) return NextResponse.json({ ok: false, error: res.error }, { status: 400 });
    return NextResponse.json({ ok: true, data: { authorizeUrl: res.url } });
  }

  // test
  try {
    const row = await db.connector.findUnique({ where: { id } });
    if (!row) return NextResponse.json({ ok: false, error: "NOT_FOUND" }, { status: 404 });
    if (row.kind === "oauth") {
      // OAuth health = connection state (no request spent)
      const status = safeJson(row.oauthStatusJson) as { state?: string } | null;
      return NextResponse.json({ ok: true, data: { state: status?.state ?? "disconnected" } });
    }
    const base = row.baseUrl ?? "";
    if (!base) return NextResponse.json({ ok: false, error: "NO_BASE_URL" }, { status: 400 });
    const headers: Record<string, string> = {};
    const key = deobfuscateSecret(row.authKeyEnc);
    if (key && row.authType === "bearer") headers["Authorization"] = `Bearer ${key}`;
    if (key && row.authType === "header") headers["X-Api-Key"] = key;
    const res = await fetch(base, {
      headers,
      signal: AbortSignal.timeout(10000),
    }).catch(() => null);
    return NextResponse.json({
      ok: true,
      data: { reachable: Boolean(res), httpStatus: res?.status ?? null },
    });
  } catch {
    return NextResponse.json({ ok: false, error: "TEST_FAILED" }, { status: 500 });
  }
}
