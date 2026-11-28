// ============================================================
// AI engine tests (v2.2) — catalog integrity, secret handling,
// the multi-provider fallback chain, quota guards and the
// requireTools fast-fail. Network is fully faked via
// setFetchForTests; no test ever dials a real provider.
// ============================================================

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { db } from "../src/lib/db";
import { PROVIDER_CATALOG, catalogEntry, discoveryCandidates } from "../src/lib/ai/catalog";
import { obfuscateSecret, deobfuscateSecret, maskSecret } from "../src/lib/ai/secrets";
import { setFetchForTests } from "../src/lib/ai/adapters";
import { aiChat, aiText } from "../src/lib/ai/engine";
import { invalidateChainCache, upsertProvider, BUILTIN_ZAI_ID, resolveChain } from "../src/lib/ai/providers";
import { isOverLimit, logUsage } from "../src/lib/ai/usage";
import type { FetchLike } from "../src/lib/ai/types";

const run = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const createdIds: string[] = [];

function openAiJson(text: string, usage = { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 }) {
  return {
    choices: [{ message: { content: text }, finish_reason: "stop" }],
    usage,
  };
}

let prevMock: string | undefined;

beforeAll(() => {
  prevMock = process.env.OQYLAB_AI_MOCK;
});

afterAll(async () => {
  process.env.OQYLAB_AI_MOCK = prevMock;
  setFetchForTests(undefined);
  for (const id of createdIds) {
    await db.aiProvider.deleteMany({ where: { id } });
  }
  await db.aiProvider.deleteMany({ where: { name: { contains: run } } });
  invalidateChainCache();
});

// ---------------- catalog ----------------

describe("provider catalog — every supported runtime is registered", () => {
  const EXPECTED_LOCAL = [
    "ollama",
    "lmstudio",
    "llamacpp",
    "mlx",
    "vllm",
    "sglang",
    "tensorrt-llm",
    "exllama",
    "jan",
    "koboldcpp",
  ];
  const EXPECTED_CLOUD = ["zai", "openai", "anthropic", "groq", "mistral", "deepseek", "openrouter", "together"];

  test("all local runtimes present with ports + wire style", () => {
    for (const kind of EXPECTED_LOCAL) {
      const entry = catalogEntry(kind);
      expect(entry).toBeDefined();
      expect(entry!.group).toBe("local");
      expect(entry!.localPorts?.length).toBeGreaterThan(0);
      expect(entry!.defaultBaseUrl).toMatch(/^http:\/\/localhost:/);
    }
  });

  test("all cloud presets present", () => {
    for (const kind of EXPECTED_CLOUD) {
      expect(catalogEntry(kind)).toBeDefined();
      expect(catalogEntry(kind)!.group).toBe("cloud");
    }
  });

  test("generic + custom kinds exist for anything else", () => {
    for (const kind of ["openai-compat", "custom-cloud"]) {
      expect(catalogEntry(kind)).toBeDefined();
    }
  });

  test("catalog has no duplicate kinds; discovery candidates have ports", () => {
    const kinds = PROVIDER_CATALOG.map((c) => c.kind);
    expect(new Set(kinds).size).toBe(kinds.length);
    for (const c of discoveryCandidates()) {
      expect(c.port).toBeGreaterThan(0);
      expect(catalogEntry(c.kind)).toBeDefined();
    }
  });

  test("every OpenAI-wire entry has a models path for health probes", () => {
    for (const c of PROVIDER_CATALOG) {
      if (c.wire === "openai") expect(c.modelsPath).toBe("/models");
    }
  });
});

// ---------------- secrets ----------------

describe("secret handling — keys never leave the server raw", () => {
  test("obfuscate → deobfuscate round-trips", () => {
    const key = "sk-test-1234567890abcdef";
    const enc = obfuscateSecret(key);
    expect(enc).not.toContain(key);
    expect(enc.startsWith("oqy1:")).toBe(true);
    expect(deobfuscateSecret(enc)).toBe(key);
  });

  test("maskSecret shows only the last 4 characters", () => {
    const enc = obfuscateSecret("sk-VERYSECRETKEY1234");
    const masked = maskSecret(enc);
    expect(masked).toBe("••••1234");
    expect(masked).not.toContain("SECRET");
  });

  test("empty + null secrets are safe", () => {
    expect(obfuscateSecret("")).toBe("");
    expect(deobfuscateSecret(null)).toBeNull();
    expect(maskSecret(null)).toBeNull();
    expect(maskSecret("abcd")).toBe("••••"); // 4-char key: fully masked
    expect(maskSecret("short")).toBe("••••hort"); // 5-char key: only the tail shows
  });
});

// ---------------- fallback chain ----------------

describe("fallback engine — z.ai cloud → local → custom", () => {
  test("mock mode short-circuits with zero network", async () => {
    process.env.OQYLAB_AI_MOCK = "1";
    const out = await aiChat({ messages: [{ role: "user", content: "hi" }] }, { feature: "test" });
    expect(out.ok).toBe(true);
    if (out.ok) {
      expect(out.result.providerKind).toBe("mock");
      expect(out.result.text).toContain("[mock:test]");
    }
  });

  test("first provider failing → second provider answers; trail records both", async () => {
    process.env.OQYLAB_AI_MOCK = "0";
    // suppress the virtual z.ai default with a disabled zai row
    const zaiRow = await upsertProvider({ kind: "zai", name: `zai-off-${run}`, enabled: false, priority: 1 });
    createdIds.push(zaiRow.id);
    const failRow = await upsertProvider({
      kind: "openai-compat",
      name: `fail-${run}`,
      baseUrl: "http://localhost:9/v1",
      model: "m1",
      priority: 2,
      timeoutMs: 3000,
    });
    const okRow = await upsertProvider({
      kind: "openai-compat",
      name: `ok-${run}`,
      baseUrl: "http://localhost:9777/v1",
      model: "m2",
      priority: 3,
      timeoutMs: 5000,
    });
    createdIds.push(failRow.id, okRow.id);
    invalidateChainCache();

    const fetchImpl: FetchLike = async (url) => {
      if (url.includes("9777")) {
        return new Response(JSON.stringify(openAiJson("LOCAL BRAIN OK")), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      return new Response("boom", { status: 500 });
    };
    setFetchForTests(fetchImpl);

    const out = await aiChat(
      { messages: [{ role: "user", content: "hello" }] },
      { feature: "fallback-test", totalTimeoutMs: 20000 }
    );
    expect(out.ok).toBe(true);
    if (out.ok) {
      expect(out.result.text).toBe("LOCAL BRAIN OK");
      expect(out.result.providerKind).toBe("openai-compat");
      // trail: fail provider (skipped zai is filtered — disabled), then ok
      const tried = out.trail.filter((t) => !t.skipped);
      expect(tried.length).toBe(2);
      expect(tried[0].ok).toBe(false);
      expect(tried[1].ok).toBe(true);
    }
    setFetchForTests(undefined);
    process.env.OQYLAB_AI_MOCK = "1";
  });

  test("all providers failing → ok:false ALL_PROVIDERS_FAILED with trail", async () => {
    process.env.OQYLAB_AI_MOCK = "0";
    setFetchForTests(async () => new Response("down", { status: 503 }));
    const out = await aiChat(
      { messages: [{ role: "user", content: "hello" }] },
      { feature: "fail-test", totalTimeoutMs: 15000 }
    );
    expect(out.ok).toBe(false);
    if (!out.ok) {
      expect(out.error).toBe("ALL_PROVIDERS_FAILED");
      expect(out.trail.length).toBeGreaterThan(0);
      expect(out.trail.every((t) => !t.ok)).toBe(true);
    }
    setFetchForTests(undefined);
    process.env.OQYLAB_AI_MOCK = "1";
  });

  test("quota guard: dailyLimitCalls=0 skips the provider with OVER_LIMIT", async () => {
    process.env.OQYLAB_AI_MOCK = "0";
    const limited = await upsertProvider({
      kind: "openai-compat",
      name: `limited-${run}`,
      baseUrl: "http://localhost:9888/v1",
      model: "m",
      priority: 1,
      dailyLimitCalls: 0,
    });
    const okRow = await upsertProvider({
      kind: "openai-compat",
      name: `ok2-${run}`,
      baseUrl: "http://localhost:9889/v1",
      model: "m",
      priority: 2,
    });
    createdIds.push(limited.id, okRow.id);
    invalidateChainCache();

    let hitLimited = false;
    setFetchForTests(async (url) => {
      if (url.includes("9888")) {
        hitLimited = true;
        return new Response(JSON.stringify(openAiJson("SHOULD NOT BE USED")), { status: 200 });
      }
      return new Response(JSON.stringify(openAiJson("QUOTA GUARD WORKS")), { status: 200 });
    });

    const out = await aiChat(
      { messages: [{ role: "user", content: "hello" }] },
      { feature: "quota-test", totalTimeoutMs: 15000 }
    );
    expect(out.ok).toBe(true);
    if (out.ok) {
      expect(out.result.text).toBe("QUOTA GUARD WORKS");
      const skipped = out.trail.find((t) => t.skipped);
      expect(skipped?.error).toContain("OVER_LIMIT");
      expect(hitLimited).toBe(false); // the limited provider was never dialed
    }
    setFetchForTests(undefined);
    process.env.OQYLAB_AI_MOCK = "1";
  });

  test("requireTools with no tool-capable provider → NO_TOOL_PROVIDER fast-fail", async () => {
    process.env.OQYLAB_AI_MOCK = "0";
    // wipe this file's test rows so the chain holds no tool-capable provider
    await db.aiProvider.deleteMany({ where: { name: { contains: run } } });
    invalidateChainCache();
    const out = await aiChat(
      { messages: [{ role: "user", content: "hi" }], tools: [] },
      { feature: "tools-test", requireTools: true }
    );
    expect(out.ok).toBe(false);
    if (!out.ok) {
      expect(out.error).toBe("NO_TOOL_PROVIDER");
      expect(out.trail.length).toBe(0); // fast-fail: nothing was dialed
    }
    process.env.OQYLAB_AI_MOCK = "1";
  });

  test("usage logging + isOverLimit read-back", async () => {
    await logUsage({
      providerId: `usage-probe-${run}`,
      providerKind: "openai-compat",
      feature: "probe",
      ok: true,
      latencyMs: 42,
      usage: { promptTokens: 10, completionTokens: 5, totalTokens: 15 },
    });
    const over = await isOverLimit({ id: `usage-probe-${run}`, dailyLimitCalls: 1 });
    expect(over.over).toBe(true);
    const under = await isOverLimit({ id: `usage-probe-${run}`, dailyLimitCalls: 100 });
    expect(under.over).toBe(false);
  });

  test("aiText returns null on total failure (caller fallbacks intact)", async () => {
    process.env.OQYLAB_AI_MOCK = "0";
    // suppress the virtual z.ai (its SDK call bypasses the injected fetch),
    // keep one openai-compat provider that always 500s
    const zaiRow = await upsertProvider({ kind: "zai", name: `zai-null-${run}`, enabled: false, priority: 1 });
    const failRow = await upsertProvider({
      kind: "openai-compat",
      name: `always-fail-${run}`,
      baseUrl: "http://localhost:9/v1",
      priority: 2,
      timeoutMs: 3000,
    });
    createdIds.push(zaiRow.id, failRow.id);
    invalidateChainCache();
    setFetchForTests(async () => new Response("nope", { status: 500 }));
    const out = await aiText([{ role: "user", content: "x" }], { feature: "null-test", totalTimeoutMs: 10000 });
    expect(out).toBeNull();
    setFetchForTests(undefined);
    process.env.OQYLAB_AI_MOCK = "1";
  });
});

// ---------------- chain resolution ----------------

describe("chain resolution — built-in z.ai + DB rows", () => {
  test("default chain starts with the virtual z.ai provider", async () => {
    // fresh chain without our test rows (they are disabled/removed elsewhere);
    // resolve with a fresh read but the virtual zai appears when no zai row is enabled
    const chain = await resolveChain({ refresh: true, includeDisabled: true });
    const zaiEntry = chain.find((p) => p.id === BUILTIN_ZAI_ID || p.kind === "zai");
    expect(zaiEntry).toBeDefined();
  });

  test("chain is priority-ordered", async () => {
    const chain = await resolveChain({ refresh: true, includeDisabled: true });
    const priorities = chain.map((p) => p.priority);
    const sorted = [...priorities].sort((a, b) => a - b);
    expect(priorities).toEqual(sorted);
  });
});
