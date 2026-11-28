// ============================================================
// MCP client (v2.2) — Model Context Protocol over HTTP.
// Speaks the modern "Streamable HTTP" transport (JSON-RPC 2.0
// POSTs, session header, SSE-framed or plain JSON responses)
// and falls back to the legacy HTTP+SSE handshake (GET /sse →
// endpoint event → POST messages) for older servers. Tool lists
// are cached per server in the McpServer row; the agent exposes
// remote tools as mcp_<server>__<tool>.
// ============================================================

import { db } from "@/lib/db";
import { deobfuscateSecret, obfuscateSecret } from "./secrets";
import type { AgentTool } from "./agent/tools";

const PROTOCOL_VERSION = "2024-11-05";
const CLIENT_INFO = { name: "oqylab-agent", version: "1.0.0" };

export interface McpToolInfo {
  name: string;
  description?: string;
  inputSchema?: Record<string, unknown>;
}

export interface McpServerStatus {
  state: "online" | "error";
  serverInfo?: { name?: string; version?: string };
  transport?: "streamable-http" | "legacy-sse";
  tools?: McpToolInfo[];
  error?: string;
  checkedAt: number;
}

interface JsonRpcResponse {
  jsonrpc?: string;
  id?: number | string | null;
  result?: unknown;
  error?: { code?: number; message?: string };
}

// ---------------- low-level transport ----------------

function parseMaybeSse(text: string): JsonRpcResponse[] {
  // Handles both plain JSON and text/event-stream bodies.
  const trimmed = text.trim();
  if (trimmed.startsWith("{")) {
    try {
      return [JSON.parse(trimmed) as JsonRpcResponse];
    } catch {
      return [];
    }
  }
  const out: JsonRpcResponse[] = [];
  for (const line of trimmed.split(/\r?\n/)) {
    if (!line.startsWith("data:")) continue;
    const payload = line.slice(5).trim();
    if (!payload || payload === "[DONE]") continue;
    try {
      out.push(JSON.parse(payload) as JsonRpcResponse);
    } catch {
      /* skip malformed frame */
    }
  }
  return out;
}

async function rpcPost(
  url: string,
  body: unknown,
  headers: Record<string, string>,
  sessionId?: string,
  timeoutMs = 15000
): Promise<{ responses: JsonRpcResponse[]; sessionId?: string }> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        ...headers,
        ...(sessionId ? { "Mcp-Session-Id": sessionId } : {}),
      },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    const sid = res.headers.get("mcp-session-id") ?? undefined;
    const text = await res.text();
    if (!res.ok) {
      throw Object.assign(new Error(`HTTP_${res.status}: ${text.slice(0, 160)}`), {
        status: res.status,
      });
    }
    return { responses: parseMaybeSse(text), sessionId: sid };
  } finally {
    clearTimeout(timer);
  }
}

async function legacySseEndpoint(
  sseUrl: string,
  headers: Record<string, string>,
  timeoutMs = 8000
): Promise<string | null> {
  // Legacy transport: GET /sse, read the first `endpoint` event.
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(sseUrl, {
      headers: { Accept: "text/event-stream", ...headers },
      signal: ctrl.signal,
    });
    if (!res.ok || !res.body) return null;
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const match = buffer.match(/data:\s*(\/[^\s"']+)/);
      if (match) {
        reader.cancel().catch(() => {});
        const base = new URL(sseUrl);
        return new URL(match[1], base).toString();
      }
    }
    reader.cancel().catch(() => {});
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export interface McpSession {
  postUrl: string;
  headers: Record<string, string>;
  sessionId?: string;
  transport: "streamable-http" | "legacy-sse";
}

/** Handshake: initialize + tools/list. Returns a reusable session. */
export async function mcpConnect(
  url: string,
  rawHeaders: Record<string, string> = {}
): Promise<{ session: McpSession; status: McpServerStatus }> {
  const headers = { ...rawHeaders };
  // ---- try modern Streamable HTTP first ----
  try {
    const init = await rpcPost(
      url,
      {
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: { protocolVersion: PROTOCOL_VERSION, capabilities: {}, clientInfo: CLIENT_INFO },
      },
      headers
    );
    const initResult = init.responses.find((r) => r.result) ?? init.responses[0];
    if (initResult?.error) throw new Error(initResult.error.message ?? "INIT_ERROR");
    // initialized notification (fire-and-forget)
    await rpcPost(
      url,
      { jsonrpc: "2.0", method: "notifications/initialized" },
      headers,
      init.sessionId,
      8000
    ).catch(() => {});
    const session: McpSession = {
      postUrl: url,
      headers,
      sessionId: init.sessionId,
      transport: "streamable-http",
    };
    const status = await mcpListTools(session, initResult);
    return { session, status };
  } catch (modernErr) {
    // ---- legacy HTTP+SSE fallback ----
    const endpoint = await legacySseEndpoint(url, headers);
    if (endpoint) {
      try {
        const init = await rpcPost(
          endpoint,
          {
            jsonrpc: "2.0",
            id: 1,
            method: "initialize",
            params: { protocolVersion: PROTOCOL_VERSION, capabilities: {}, clientInfo: CLIENT_INFO },
          },
          headers
        );
        const initResult = init.responses.find((r) => r.result) ?? init.responses[0];
        const session: McpSession = {
          postUrl: endpoint,
          headers,
          sessionId: init.sessionId,
          transport: "legacy-sse",
        };
        const status = await mcpListTools(session, initResult);
        return { session, status };
      } catch (legacyErr) {
        return {
          session: { postUrl: endpoint, headers, transport: "legacy-sse" },
          status: {
            state: "error",
            error: legacyErr instanceof Error ? legacyErr.message.slice(0, 200) : "LEGACY_FAILED",
            checkedAt: Date.now(),
          },
        };
      }
    }
    return {
      session: { postUrl: url, headers, transport: "streamable-http" },
      status: {
        state: "error",
        error:
          modernErr instanceof Error ? modernErr.message.slice(0, 200) : "CONNECT_FAILED",
        checkedAt: Date.now(),
      },
    };
  }
}

async function mcpListTools(
  session: McpSession,
  initResult?: JsonRpcResponse
): Promise<McpServerStatus> {
  const list = await rpcPost(
    session.postUrl,
    { jsonrpc: "2.0", id: 2, method: "tools/list" },
    session.headers,
    session.sessionId
  );
  const listResult = list.responses.find((r) => r.result);
  const serverInfoRaw = (initResult?.result ?? {}) as {
    serverInfo?: { name?: string; version?: string };
  };
  const toolsRaw = ((listResult?.result ?? {}) as { tools?: McpToolInfo[] }).tools ?? [];
  return {
    state: "online",
    serverInfo: serverInfoRaw.serverInfo,
    transport: session.transport,
    tools: toolsRaw.slice(0, 100),
    checkedAt: Date.now(),
  };
}

/** Call one tool on a connected server. */
export async function mcpCallTool(
  session: McpSession,
  name: string,
  args: Record<string, unknown>
): Promise<{ ok: boolean; output: unknown; error?: string }> {
  try {
    const res = await rpcPost(
      session.postUrl,
      { jsonrpc: "2.0", id: Date.now() % 100000, method: "tools/call", params: { name, arguments: args } },
      session.headers,
      session.sessionId,
      30000
    );
    const payload = res.responses.find((r) => r.result);
    if (payload?.error) {
      return { ok: false, output: null, error: payload.error.message ?? "TOOL_ERROR" };
    }
    const result = (payload?.result ?? {}) as {
      isError?: boolean;
      content?: Array<{ type: string; text?: string }>;
    };
    const text = (result.content ?? [])
      .filter((c) => c.type === "text")
      .map((c) => c.text ?? "")
      .join("\n");
    if (result.isError) return { ok: false, output: null, error: text.slice(0, 300) || "TOOL_ERROR" };
    // try to parse structured JSON, else keep text
    let parsed: unknown = text;
    try {
      parsed = JSON.parse(text);
    } catch {
      /* plain text is fine */
    }
    return { ok: true, output: parsed };
  } catch (e) {
    return {
      ok: false,
      output: null,
      error: e instanceof Error ? e.message.slice(0, 200) : "CALL_FAILED",
    };
  }
}

// ---------------- DB-backed server management ----------------

export function decodeHeaders(headersJson: string | null): Record<string, string> {
  if (!headersJson) return {};
  try {
    const raw = JSON.parse(headersJson) as Record<string, string>;
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(raw)) {
      out[k] = deobfuscateSecret(v) ?? v;
    }
    return out;
  } catch {
    return {};
  }
}

export function encodeHeaders(headers: Record<string, string>): string {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(headers)) {
    out[k] = obfuscateSecret(v);
  }
  return JSON.stringify(out);
}

/** Reconnect + refresh the cached tool list for one server row. */
export async function refreshMcpServer(id: string): Promise<McpServerStatus> {
  const row = await db.mcpServer.findUnique({ where: { id } });
  if (!row) {
    return { state: "error", error: "NOT_FOUND", checkedAt: Date.now() };
  }
  const headers = decodeHeaders(row.headersJson);
  const { status } = await mcpConnect(row.url, headers);
  await db.mcpServer.update({
    where: { id },
    data: { statusJson: JSON.stringify(status) },
  });
  return status;
}

/** All agent-ready MCP tools from enabled, connected servers. */
export async function mcpAgentTools(): Promise<AgentTool[]> {
  let rows;
  try {
    rows = await db.mcpServer.findMany({ where: { enabled: true } });
  } catch {
    return [];
  }
  const tools: AgentTool[] = [];
  for (const row of rows) {
    let status: McpServerStatus | null = null;
    try {
      status = row.statusJson ? (JSON.parse(row.statusJson) as McpServerStatus) : null;
    } catch {
      status = null;
    }
    if (!status || status.state !== "online" || !status.tools) continue;
    for (const t of status.tools) {
      tools.push({
        source: "mcp",
        schema: {
          type: "function",
          function: {
            name: `mcp_${row.name.replace(/[^a-z0-9]+/gi, "_").toLowerCase()}__${t.name}`,
            description: `[MCP:${row.name}] ${t.description ?? t.name}`,
            parameters:
              (t.inputSchema as Record<string, unknown>) ?? { type: "object", properties: {} },
          },
        },
        run: async (args) => {
          const headers = decodeHeaders(row.headersJson);
          const { session } = await mcpConnect(row.url, headers);
          return mcpCallTool(session, t.name, args);
        },
      });
    }
  }
  return tools;
}
