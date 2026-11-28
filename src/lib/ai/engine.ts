// ============================================================
// The fallback engine (v2.2) — ONE entry point for every AI call
// in OqyLab. Walks the provider chain by priority (z.ai cloud →
// local runtimes → custom endpoints), enforcing per-provider
// timeouts and daily quotas, logging usage, and degrading
// gracefully: the caller decides what "all providers failed"
// means (existing routes fall back to their offline banks).
//
//   aiChat({messages, …}, {feature: "tutor"})
//     → {ok:true, result, trail} | {ok:false, error, trail}
//
// Mock mode (OQYLAB_AI_MOCK=1, used by tests + offline demos):
// the engine short-circuits with a deterministic reply through a
// virtual "mock" provider — zero network, zero quota.
// ============================================================

import { callProvider, setFetchForTests } from "./adapters";
import { resolveChain, setProviderStatus } from "./providers";
import { isOverLimit, logUsage } from "./usage";
import type {
  AiChatOutcome,
  AiChatRequest,
  AiChatResult,
  FallbackStep,
  ProviderConfig,
} from "./types";

export { setFetchForTests };

export interface EngineOptions {
  /** Feature tag for the usage log (tutor | hint | generate | agent | chat | …). */
  feature: string;
  /**
   * Only dial providers with native tool-call support. When none is
   * configured the engine fails fast with NO_TOOL_PROVIDER so the
   * agent can retry in ReAct mode (works on ANY provider, even a
   * 2 GB local model).
   */
  requireTools?: boolean;
  /** Hard ceiling for the whole chain (default 60s). */
  totalTimeoutMs?: number;
}

function isMock(): boolean {
  return process.env.OQYLAB_AI_MOCK === "1";
}

function classifyError(err: unknown): { code: string; offline: boolean } {
  const msg = err instanceof Error ? err.message : String(err);
  if (/abort/i.test(msg)) return { code: "TIMEOUT", offline: false };
  if (/ECONNREFUSED|fetch failed|ENOTFOUND|ECONNRESET|network/i.test(msg)) {
    return { code: "UNREACHABLE", offline: true };
  }
  const http = msg.match(/HTTP_(\d+)/);
  if (http) return { code: `HTTP_${http[1]}`, offline: false };
  return { code: "PROVIDER_ERROR", offline: false };
}

async function tryOne(
  p: ProviderConfig,
  req: AiChatRequest,
  feature: string
): Promise<{ step: FallbackStep; result?: AiChatResult }> {
  const started = Date.now();
  try {
    const result = await callProvider(p, req);
    const step: FallbackStep = {
      providerId: p.id,
      providerKind: p.kind,
      providerName: p.name,
      ok: true,
      latencyMs: result.latencyMs,
    };
    await logUsage({
      providerId: p.id,
      providerKind: p.kind,
      feature,
      ok: true,
      latencyMs: result.latencyMs,
      usage: result.usage,
    });
    return { step, result };
  } catch (err) {
    const { code, offline } = classifyError(err);
    const latencyMs = Date.now() - started;
    const step: FallbackStep = {
      providerId: p.id,
      providerKind: p.kind,
      providerName: p.name,
      ok: false,
      latencyMs,
      error: err instanceof Error ? err.message.slice(0, 200) : code,
    };
    await logUsage({
      providerId: p.id,
      providerKind: p.kind,
      feature,
      ok: false,
      latencyMs,
      error: step.error,
    });
    await setProviderStatus(p.id, {
      state: offline ? "offline" : "error",
      detail: step.error,
      checkedAt: Date.now(),
      models: p.status?.models,
    });
    return { step };
  }
}

export async function aiChat(
  req: AiChatRequest,
  opts: EngineOptions
): Promise<AiChatOutcome> {
  // 1) mock mode — deterministic, zero network (tests + offline demos)
  if (isMock()) {
    return {
      ok: true,
      result: {
        text: `[mock:${opts.feature}] ok`,
        providerId: "builtin-mock",
        providerKind: "mock",
        providerName: "Offline mock",
        model: "mock",
        latencyMs: 0,
      },
      trail: [
        {
          providerId: "builtin-mock",
          providerKind: "mock",
          providerName: "Offline mock",
          ok: true,
          latencyMs: 0,
        },
      ],
    };
  }

  // 2) resolve the chain
  let chain = await resolveChain();
  if (opts.requireTools) {
    chain = chain.filter((p) => p.supportsTools);
    if (chain.length === 0) {
      return { ok: false, error: "NO_TOOL_PROVIDER", trail: [] };
    }
  }
  if (chain.length === 0) {
    return { ok: false, error: "NO_PROVIDERS", trail: [] };
  }

  const deadline = Date.now() + (opts.totalTimeoutMs ?? 60000);
  const trail: FallbackStep[] = [];

  // 3) walk the chain
  for (const p of chain) {
    if (Date.now() > deadline) {
      return { ok: false, error: "CHAIN_TIMEOUT", trail };
    }
    // quota guard
    const limit = await isOverLimit(p);
    if (limit.over) {
      trail.push({
        providerId: p.id,
        providerKind: p.kind,
        providerName: p.name,
        ok: false,
        latencyMs: 0,
        skipped: true,
        error: `OVER_LIMIT: ${limit.reason}`,
      });
      await setProviderStatus(p.id, {
        state: "over-limit",
        detail: limit.reason,
        checkedAt: Date.now(),
        models: p.status?.models,
      });
      continue;
    }
    const { step, result } = await tryOne(p, req, opts.feature);
    trail.push(step);
    if (step.ok && result) {
      const hasText = result.text.trim().length > 0;
      const hasToolCalls = Boolean(result.toolCalls?.length);
      if (hasText || hasToolCalls) {
        await setProviderStatus(p.id, {
          state: "online",
          detail: "ok",
          checkedAt: Date.now(),
          models: p.status?.models,
        });
        return { ok: true, result, trail };
      }
      // empty reply → soft failure, keep walking the chain
      trail[trail.length - 1] = { ...step, ok: false, error: "EMPTY_REPLY" };
    }
  }

  return { ok: false, error: "ALL_PROVIDERS_FAILED", trail };
}

/**
 * Convenience wrapper for simple "one text in, one text out" calls
 * (used when refactoring the existing routes; keeps their shape).
 * Returns null on total failure — callers apply their own offline
 * banks exactly as before.
 */
export async function aiText(
  messages: AiChatRequest["messages"],
  opts: EngineOptions & { maxTokens?: number; temperature?: number; jsonMode?: boolean }
): Promise<{ text: string; provider: string; model?: string } | null> {
  const out = await aiChat(
    { messages, maxTokens: opts.maxTokens, temperature: opts.temperature, jsonMode: opts.jsonMode },
    opts
  );
  if (!out.ok) return null;
  return { text: out.result.text, provider: out.result.providerKind, model: out.result.model };
}
