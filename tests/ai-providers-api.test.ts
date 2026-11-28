// ============================================================
// Provider + chat + usage API tests (v2.2) — direct handler
// invocation against the test SQLite DB. A real fake OpenAI-
// compatible server (Bun.serve) proves the test/health-probe
// path works against actual HTTP without touching any cloud.
// ============================================================

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { NextRequest } from "next/server";
import { db } from "../src/lib/db";
import { GET as providersGet, POST as providersPost, DELETE as providersDelete } from "../src/app/api/ai/providers/route";
import { POST as providersTest } from "../src/app/api/ai/providers/test/route";
import { POST as discoverPost } from "../src/app/api/ai/providers/discover/route";
import { POST as chatPost } from "../src/app/api/ai/chat/route";
import { GET as usageGet } from "../src/app/api/ai/usage/route";
import { invalidateChainCache } from "../src/lib/ai/providers";

const run = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

function req(url: string, body?: unknown, method = "POST"): NextRequest {
  return new NextRequest(`http://localhost${url}`, {
    method,
    ...(body !== undefined
      ? { body: JSON.stringify(body), headers: { "content-type": "application/json" } }
      : {}),
  });
}

// ---- a real fake OpenAI-compatible server ----
let fakeServer: ReturnType<typeof Bun.serve> | null = null;
let fakePort = 0;
let chatHits = 0;

beforeAll(() => {
  fakeServer = Bun.serve({
    port: 0,
    fetch(request) {
      const url = new URL(request.url);
      if (url.pathname === "/v1/models" && request.method === "GET") {
        return Response.json({
          data: [{ id: "llama-3.1-8b" }, { id: "qwen2.5-7b" }],
        });
      }
      if (url.pathname === "/v1/chat/completions" && request.method === "POST") {
        chatHits++;
        return Response.json({
          choices: [{ message: { content: "fake local reply" }, finish_reason: "stop" }],
          usage: { prompt_tokens: 7, completion_tokens: 4, total_tokens: 11 },
        });
      }
      return new Response("not found", { status: 404 });
    },
  });
  fakePort = fakeServer.port!;
});

afterAll(async () => {
  fakeServer?.stop(true);
  await db.aiProvider.deleteMany({ where: { name: { contains: run } } });
  await db.aiProvider.deleteMany({ where: { name: "Fake Local Llama" } });
  invalidateChainCache();
});

describe("GET /api/ai/providers", () => {
  test("returns catalog + built-in z.ai + usage, secrets never raw", async () => {
    const json = await (await providersGet()).json();
    expect(json.ok).toBe(true);
    // catalog: every runtime kind
    const kinds = json.data.catalog.map((c: { kind: string }) => c.kind);
    for (const k of [
      "zai", "ollama", "lmstudio", "llamacpp", "mlx", "vllm", "sglang",
      "tensorrt-llm", "exllama", "openai", "anthropic", "groq",
    ]) {
      expect(kinds).toContain(k);
    }
    // built-in z.ai virtual provider present and immortal
    const zai = json.data.providers.find((p: { id: string }) => p.id === "builtin-zai");
    expect(zai).toBeDefined();
    expect(zai.builtin).toBe(true);
    expect(zai.apiKeyMasked).toBeNull();
  });
});

describe("POST /api/ai/providers (upsert + validation)", () => {
  test("add a local OpenAI-compatible provider → appears in chain", async () => {
    const json = await (
      await providersPost(
        req("/api/ai/providers", {
          kind: "openai-compat",
          name: `local-${run}`,
          baseUrl: `http://localhost:${fakePort}/v1`,
          model: "llama-3.1-8b",
          priority: 15,
        })
      )
    ).json();
    expect(json.ok).toBe(true);
    expect(json.data.kind).toBe("openai-compat");

    const list = await (await providersGet()).json();
    const added = list.data.providers.find((p: { name: string }) => p.name === `local-${run}`);
    expect(added).toBeDefined();
    expect(added.priority).toBe(15);
  });

  test("unknown kind → UNKNOWN_KIND", async () => {
    const json = await (
      await providersPost(req("/api/ai/providers", { kind: "not-a-real-kind" }))
    ).json();
    expect(json.ok).toBe(false);
    expect(json.error).toBe("UNKNOWN_KIND");
  });

  test("bad URL scheme → BAD_BASE_URL", async () => {
    const json = await (
      await providersPost(
        req("/api/ai/providers", { kind: "ollama", baseUrl: "ftp://nope" })
      )
    ).json();
    expect(json.ok).toBe(false);
    expect(json.error).toBe("BAD_BASE_URL");
  });

  test("malformed body → BAD_BODY", async () => {
    const json = await (
      await providersPost(req("/api/ai/providers", { kind: 42 }))
    ).json();
    expect(json.ok).toBe(false);
    expect(json.error).toBe("BAD_BODY");
  });
});

describe("POST /api/ai/providers/test — live probe against a real local server", () => {
  test("probes the fake OpenAI-compatible server: reachable + models + ping", async () => {
    const json = await (
      await providersTest(
        req("/api/ai/providers/test", {
          kind: "openai-compat",
          baseUrl: `http://localhost:${fakePort}/v1`,
          model: "llama-3.1-8b",
          ping: true,
        })
      )
    ).json();
    expect(json.ok).toBe(true);
    expect(json.data.reachable).toBe(true);
    expect(json.data.models).toContain("llama-3.1-8b");
    expect(json.data.pingOk).toBe(true);
  });

  test("dead port → unreachable, never throws", async () => {
    const json = await (
      await providersTest(
        req("/api/ai/providers/test", {
          kind: "ollama",
          baseUrl: "http://localhost:9399",
        })
      )
    ).json();
    expect(json.ok).toBe(true);
    expect(json.data.reachable).toBe(false);
  });

  test("built-in z.ai probe reports bundled credentials without network", async () => {
    const json = await (
      await providersTest(req("/api/ai/providers/test", { id: "builtin-zai" }))
    ).json();
    expect(json.ok).toBe(true);
    expect(json.data.reachable).toBe(true);
    expect(json.data.detail).toBe("bundled credentials");
  });
});

describe("DELETE /api/ai/providers", () => {
  test("removes a custom provider; built-in z.ai is immortal", async () => {
    const added = await (
      await providersPost(
        req("/api/ai/providers", {
          kind: "openai-compat",
          name: `temp-${run}`,
          baseUrl: `http://localhost:${fakePort}/v1`,
        })
      )
    ).json();
    expect(added.ok).toBe(true);

    const gone = await (
      await providersDelete(new NextRequest(`http://localhost/api/ai/providers?id=${added.data.id}`))
    ).json();
    expect(gone.ok).toBe(true);

    const immortal = await (
      await providersDelete(new NextRequest("http://localhost/api/ai/providers?id=builtin-zai"))
    ).json();
    expect(immortal.ok).toBe(false);
    expect(immortal.error).toBe("BUILTIN_IMMORTAL");

    const missing = await (
      await providersDelete(new NextRequest("http://localhost/api/ai/providers?id=nope"))
    ).json();
    expect(missing.ok).toBe(false);
    expect(missing.error).toBe("NOT_FOUND");
  });
});

describe("POST /api/ai/providers/discover", () => {
  test("scan returns ok (catalog ports only — fake server on a random port stays hidden)", async () => {
    const json = await (await discoverPost()).json();
    expect(json.ok).toBe(true);
    expect(Array.isArray(json.data.servers)).toBe(true);
    // our fake server is NOT on a catalog port → must not appear
    const urls = json.data.servers.map((s: { baseUrl: string }) => s.baseUrl);
    expect(urls.some((u: string) => u.includes(`:${fakePort}`))).toBe(false);
  });
});

describe("POST /api/ai/chat — unified multi-provider surface", () => {
  test("mock mode → deterministic reply + trail (no network)", async () => {
    const json = await (
      await chatPost(
        req("/api/ai/chat", {
          messages: [{ role: "user", content: "ping" }],
          feature: "apitest",
        })
      )
    ).json();
    expect(json.ok).toBe(true);
    expect(json.data.reply).toBe("[mock:apitest] ok");
    expect(json.data.provider).toBe("mock");
    expect(Array.isArray(json.data.trail)).toBe(true);
  });

  test("validation: empty messages → BAD_BODY", async () => {
    const json = await (await chatPost(req("/api/ai/chat", { messages: [] }))).json();
    expect(json.ok).toBe(false);
    expect(json.error).toBe("BAD_BODY");
  });
});

describe("GET /api/ai/usage", () => {
  test("returns the usage snapshot array", async () => {
    const json = await (await usageGet()).json();
    expect(json.ok).toBe(true);
    expect(Array.isArray(json.data.usage)).toBe(true);
    expect(json.data.mock).toBe(true); // tests run in mock mode
  });
});
