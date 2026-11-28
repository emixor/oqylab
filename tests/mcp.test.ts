// ============================================================
// MCP client tests (v2.2) — a REAL fake MCP server (Bun.serve)
// speaking the Streamable HTTP transport (JSON-RPC 2.0, one
// plain-JSON variant + one SSE-framed variant + one legacy
// HTTP+SSE fallback). Proves: handshake, tool listing, tool
// calls, DB-backed refresh and namespaced agent tools.
// ============================================================

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { db } from "../src/lib/db";
import { mcpConnect, mcpCallTool, refreshMcpServer, mcpAgentTools, encodeHeaders, decodeHeaders } from "../src/lib/ai/mcp";
import { obfuscateSecret, deobfuscateSecret } from "../src/lib/ai/secrets";

const run = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// ---------------- fake MCP servers ----------------

function rpcBody(result: unknown, id: unknown, extraHeaders: Record<string, string> = {}) {
  return new Response(JSON.stringify({ jsonrpc: "2.0", id, result }), {
    status: 200,
    headers: { "Content-Type": "application/json", ...extraHeaders },
  });
}

function rpcError(id: unknown, message: string) {
  return new Response(JSON.stringify({ jsonrpc: "2.0", id, error: { code: -32601, message } }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

/** Modern Streamable HTTP server returning plain JSON. */
let modern: ReturnType<typeof Bun.serve> | null = null;
let modernPort = 0;

/** Streamable HTTP server answering with SSE framing. */
let sseFramed: ReturnType<typeof Bun.serve> | null = null;
let ssePort = 0;

/** Legacy HTTP+SSE server: POST → 404; GET /sse → endpoint event. */
let legacy: ReturnType<typeof Bun.serve> | null = null;
let legacyPort = 0;

const TOOLS = [
  { name: "echo", description: "echo a message", inputSchema: { type: "object", properties: { message: { type: "string" } }, required: ["message"] } },
  { name: "add", description: "add two numbers", inputSchema: { type: "object", properties: { a: { type: "number" }, b: { type: "number" } } } },
];

function handleRpc(body: { id?: unknown; method?: string; params?: Record<string, unknown> }): Response {
  if (body.method === "initialize") {
    return rpcBody(
      { serverInfo: { name: "fake-mcp", version: "1.0.0" }, capabilities: { tools: {} } },
      body.id,
      { "mcp-session-id": "sess-123" }
    );
  }
  if (body.method === "tools/list") {
    return rpcBody({ tools: TOOLS }, body.id);
  }
  if (body.method === "tools/call") {
    const name = (body.params?.name as string) ?? "";
    const args = (body.params?.arguments ?? {}) as Record<string, unknown>;
    if (name === "echo") {
      return rpcBody({ content: [{ type: "text", text: `echo:${String(args.message)}` }] }, body.id);
    }
    if (name === "add") {
      return rpcBody(
        { content: [{ type: "text", text: JSON.stringify({ sum: Number(args.a) + Number(args.b) }) }] },
        body.id
      );
    }
    return rpcBody({ isError: true, content: [{ type: "text", text: "unknown tool" }] }, body.id);
  }
  return rpcError(body.id, "method not found");
}

beforeAll(() => {
  modern = Bun.serve({
    port: 0,
    async fetch(request) {
      const url = new URL(request.url);
      if (url.pathname !== "/mcp") return new Response("nf", { status: 404 });
      return handleRpc(await request.json());
    },
  });
  modernPort = modern.port!;

  sseFramed = Bun.serve({
    port: 0,
    async fetch(request) {
      const url = new URL(request.url);
      if (url.pathname !== "/mcp") return new Response("nf", { status: 404 });
      const body = await request.json();
      const text = await handleRpc(body).text();
      // wrap the JSON-RPC response in a single SSE frame
      return new Response(`event: message\ndata: ${text}\n\n`, {
        status: 200,
        headers: { "Content-Type": "text/event-stream" },
      });
    },
  });
  ssePort = sseFramed.port!;

  legacy = Bun.serve({
    port: 0,
    fetch(request) {
      const url = new URL(request.url);
      if (request.method === "GET" && url.pathname === "/sse") {
        // legacy handshake: the endpoint event tells the client where to POST
        return new Response(`event: endpoint\ndata: /messages?sessionId=legacy-1\n\n`, {
          headers: { "Content-Type": "text/event-stream" },
        });
      }
      if (request.method === "POST" && url.pathname === "/messages") {
        return request.json().then(handleRpc);
      }
      return new Response("nf", { status: 404 });
    },
  });
  legacyPort = legacy.port!;
});

afterAll(async () => {
  modern?.stop(true);
  sseFramed?.stop(true);
  legacy?.stop(true);
  await db.mcpServer.deleteMany({ where: { name: { contains: run } } });
});

// ---------------- tests ----------------

describe("MCP client — Streamable HTTP (plain JSON)", () => {
  test("initialize + tools/list → online with 2 tools", async () => {
    const { session, status } = await mcpConnect(`http://localhost:${modernPort}/mcp`);
    expect(status.state).toBe("online");
    expect(status.transport).toBe("streamable-http");
    expect(status.serverInfo?.name).toBe("fake-mcp");
    expect(status.tools?.map((t) => t.name).sort()).toEqual(["add", "echo"]);
    expect(session.sessionId).toBe("sess-123");
  });

  test("tools/call echo + add round-trip", async () => {
    const { session } = await mcpConnect(`http://localhost:${modernPort}/mcp`);
    const echo = await mcpCallTool(session, "echo", { message: "hello oqylab" });
    expect(echo.ok).toBe(true);
    expect(echo.output).toBe("echo:hello oqylab");

    const add = await mcpCallTool(session, "add", { a: 20, b: 22 });
    expect(add.ok).toBe(true);
    expect(add.output).toEqual({ sum: 42 });
  });

  test("unknown tool → isError surface", async () => {
    const { session } = await mcpConnect(`http://localhost:${modernPort}/mcp`);
    const bad = await mcpCallTool(session, "nope", {});
    expect(bad.ok).toBe(false);
  });
});

describe("MCP client — SSE-framed responses", () => {
  test("parses text/event-stream bodies", async () => {
    const { status } = await mcpConnect(`http://localhost:${ssePort}/mcp`);
    expect(status.state).toBe("online");
    expect(status.tools?.length).toBe(2);
  });
});

describe("MCP client — legacy HTTP+SSE transport fallback", () => {
  test("falls back to GET /sse endpoint discovery", async () => {
    const { session, status } = await mcpConnect(`http://localhost:${legacyPort}/sse`);
    expect(status.state).toBe("online");
    expect(status.transport).toBe("legacy-sse");
    const echo = await mcpCallTool(session, "echo", { message: "legacy works" });
    expect(echo.ok).toBe(true);
    expect(echo.output).toBe("echo:legacy works");
  });
});

describe("MCP client — failures", () => {
  test("dead server → error status, no throw", async () => {
    const { status } = await mcpConnect("http://localhost:9400/mcp");
    expect(status.state).toBe("error");
  });

  test("non-MCP URL (404) → error status", async () => {
    // point at the modern server's wrong path
    const { status } = await mcpConnect(`http://localhost:${modernPort}/nope`);
    expect(status.state).toBe("error");
  });
});

describe("DB-backed MCP management + agent tool namespacing", () => {
  test("refreshMcpServer connects and caches tools", async () => {
    const row = await db.mcpServer.create({
      data: { name: `fake-${run}`, url: `http://localhost:${modernPort}/mcp` },
    });
    const status = await refreshMcpServer(row.id);
    expect(status.state).toBe("online");
    expect(status.tools?.length).toBe(2);

    const stored = await db.mcpServer.findUnique({ where: { id: row.id } });
    expect(stored?.statusJson).toContain("fake-mcp");

    // namespaced agent tools appear
    const tools = await mcpAgentTools();
    const names = tools.map((t) => t.schema.function.name);
    expect(names.some((n) => n.startsWith("mcp_fake") && n.endsWith("__echo"))).toBe(true);
    expect(names.some((n) => n.startsWith("mcp_fake") && n.endsWith("__add"))).toBe(true);

    // and a namespaced tool actually calls the server
    const echoTool = tools.find((t) => t.schema.function.name.endsWith("__echo"));
    expect(echoTool).toBeDefined();
    const res = await echoTool!.run({ message: "via agent" }, {
      lang: "en",
      allowReveal: false,
      sessionId: "x",
      online: true,
    });
    expect(res.ok).toBe(true);
    expect(res.output).toBe("echo:via agent");
  });

  test("header encoding round-trips obfuscated bearer tokens", () => {
    const enc = encodeHeaders({ Authorization: "Bearer sekret-token" });
    expect(enc).not.toContain("sekret-token");
    const dec = decodeHeaders(enc);
    expect(dec.Authorization).toBe("Bearer sekret-token");
    expect(decodeHeaders(null)).toEqual({});
  });
});
