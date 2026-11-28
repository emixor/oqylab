import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { encodeHeaders, refreshMcpServer } from "@/lib/ai/mcp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ============================================================
// /api/ai/mcp — MCP server management.
//   GET              → configured servers (cached tool lists)
//   POST action=add  → {name, url, token?} connect + cache tools
//   POST action=refresh → {id} reconnect + refresh tools
//   POST action=remove  → {id}
// ============================================================

const addSchema = z.object({
  action: z.literal("add"),
  name: z.string().trim().min(1).max(40),
  url: z.string().url().max(300),
  token: z.string().max(400).optional(),
});

const idSchema = z.object({
  action: z.enum(["refresh", "remove"]),
  id: z.string().min(1).max(64),
});

export async function GET() {
  try {
    const rows = await db.mcpServer.findMany({ orderBy: { createdAt: "asc" } });
    return NextResponse.json({
      ok: true,
      data: {
        servers: rows.map((r) => ({
          id: r.id,
          name: r.name,
          url: r.url,
          enabled: r.enabled,
          status: safeJson(r.statusJson),
          hasToken: Boolean(r.headersJson),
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

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "BAD_JSON" }, { status: 400 });
  }

  const add = addSchema.safeParse(body);
  if (add.success) {
    const { name, url, token } = add.data;
    // validate URL scheme (server-side calls only)
    if (!/^https?:\/\//i.test(url)) {
      return NextResponse.json({ ok: false, error: "BAD_URL" }, { status: 400 });
    }
    try {
      const row = await db.mcpServer.create({
        data: {
          name,
          url,
          headersJson: token ? encodeHeaders({ Authorization: `Bearer ${token}` }) : null,
        },
      });
      const status = await refreshMcpServer(row.id);
      return NextResponse.json({ ok: true, data: { id: row.id, status } });
    } catch {
      return NextResponse.json({ ok: false, error: "DB_ERROR" }, { status: 500 });
    }
  }

  const op = idSchema.safeParse(body);
  if (!op.success) {
    return NextResponse.json({ ok: false, error: "BAD_BODY" }, { status: 400 });
  }
  const { action, id } = op.data;
  try {
    if (action === "refresh") {
      const status = await refreshMcpServer(id);
      return NextResponse.json({ ok: true, data: { id, status } });
    }
    const row = await db.mcpServer.findUnique({ where: { id } });
    if (!row) return NextResponse.json({ ok: false, error: "NOT_FOUND" }, { status: 404 });
    await db.mcpServer.delete({ where: { id } });
    return NextResponse.json({ ok: true, data: { removed: id } });
  } catch {
    return NextResponse.json({ ok: false, error: "DB_ERROR" }, { status: 500 });
  }
}
