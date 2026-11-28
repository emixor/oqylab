// ============================================================
// Wire adapters (v2.2) — one chat call per wire style:
//   zai       → z-ai-web-dev-sdk (bundled cloud credentials)
//   openai    → POST {base}/chat/completions (Ollama's compat,
//               LM Studio, llama.cpp, vLLM, SGLang, TensorRT-LLM,
//               MLX, ExLlama/TabbyAPI, Jan, KoboldCpp, OpenAI,
//               Groq, Mistral, DeepSeek, OpenRouter, Together, …)
//   ollama    → native /api/chat + /api/tags
//   anthropic → POST {base}/v1/messages
// All adapters accept an injectable fetch (tests fake the wire).
// ============================================================

import type {
  AiChatRequest,
  AiChatResult,
  FetchLike,
  ProviderConfig,
  RawToolCall,
} from "./types";
import { catalogEntry } from "./catalog";

const globalForAdapters = globalThis as unknown as { __oqyAiFetch?: FetchLike };

/** Tests inject a fetch here; production uses the platform fetch. */
export function setFetchForTests(f: FetchLike | undefined) {
  globalForAdapters.__oqyAiFetch = f;
}

function getFetch(): FetchLike {
  return globalForAdapters.__oqyAiFetch ?? ((u, i) => fetch(u, i));
}

function timeoutSignal(ms: number, external?: AbortSignal): AbortSignal {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  if (external) {
    if (external.aborted) ctrl.abort();
    else external.addEventListener("abort", () => ctrl.abort(), { once: true });
  }
  // Node keeps the process alive until the timer clears.
  return Object.assign(ctrl.signal, {
    __clear: () => clearTimeout(t),
  }) as AbortSignal & { __clear?: () => void };
}

function clearSig(sig: AbortSignal) {
  (sig as AbortSignal & { __clear?: () => void }).__clear?.();
}

class WireError extends Error {
  constructor(message: string, public code: string) {
    super(message);
  }
}

// ---------------- z.ai (bundled SDK) ----------------

async function callZai(
  p: ProviderConfig,
  req: AiChatRequest
): Promise<AiChatResult> {
  const { default: ZAI } = await import("z-ai-web-dev-sdk");
  const zai = await ZAI.create();
  const started = Date.now();
  const completion = (await Promise.race([
    zai.chat.completions.create({
      messages: req.messages.map((m) => ({
        role: m.role === "tool" ? "user" : m.role, // z.ai has no tool role
        content:
          m.role === "tool"
            ? `TOOL_RESULT: ${m.content}`
            : m.content,
      })),
      thinking: { type: "disabled" },
    }),
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("TIMEOUT")), p.timeoutMs || 25000)
    ),
  ])) as {
    choices?: Array<{ message?: { content?: string } }>;
    usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
  };
  const text: string = completion?.choices?.[0]?.message?.content ?? "";
  return {
    text: typeof text === "string" ? text : String(text ?? ""),
    providerId: p.id,
    providerKind: p.kind,
    providerName: p.name,
    model: p.model ?? "zai-default",
    usage: {
      promptTokens: completion?.usage?.prompt_tokens,
      completionTokens: completion?.usage?.completion_tokens,
      totalTokens: completion?.usage?.total_tokens,
    },
    latencyMs: Date.now() - started,
  };
}

// ---------------- OpenAI-compatible ----------------

interface OpenAiMsg {
  role: string;
  content: string | null;
  tool_calls?: RawToolCall[];
  tool_call_id?: string;
}

function toOpenAiMessages(req: AiChatRequest): OpenAiMsg[] {
  return req.messages.map((m) => {
    if (m.role === "tool") {
      return { role: "tool", content: m.content, tool_call_id: m.toolCallId ?? "" };
    }
    if (m.role === "assistant" && m.toolCalls?.length) {
      return { role: "assistant", content: m.content || null, tool_calls: m.toolCalls };
    }
    return { role: m.role, content: m.content };
  });
}

async function callOpenAiCompat(
  p: ProviderConfig,
  req: AiChatRequest,
  fetchImpl: FetchLike
): Promise<AiChatResult> {
  const entry = catalogEntry(p.kind);
  const base = (p.baseUrl || entry?.defaultBaseUrl || "").replace(/\/+$/, "");
  if (!base) throw new WireError("NO_BASE_URL", "NO_BASE_URL");
  const url = /\/(chat\/completions|v1\/chat\/completions)$/.test(base)
    ? base
    : `${base}/chat/completions`;
  const model = p.model || entry?.defaultModel || "local-model";
  const started = Date.now();

  const body: Record<string, unknown> = {
    model,
    messages: toOpenAiMessages(req),
    stream: false,
  };
  if (req.maxTokens) body.max_tokens = req.maxTokens;
  if (typeof req.temperature === "number") body.temperature = req.temperature;
  if (req.jsonMode) body.response_format = { type: "json_object" };
  if (req.tools?.length && p.supportsTools) {
    body.tools = req.tools;
    body.tool_choice = "auto";
  }

  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (p.apiKey) headers["Authorization"] = `Bearer ${p.apiKey}`;

  const sig = timeoutSignal(p.timeoutMs, req.signal);
  let res: Response;
  try {
    res = await fetchImpl(url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: sig,
    });
  } finally {
    clearSig(sig);
  }
  if (!res.ok) {
    const detail = (await res.text().catch(() => "")).slice(0, 300);
    throw new WireError(
      `HTTP_${res.status}${detail ? `: ${detail}` : ""}`,
      `HTTP_${res.status}`
    );
  }
  const json = (await res.json()) as {
    choices?: Array<{
      message?: {
        content?: string | null;
        tool_calls?: RawToolCall[];
      };
      finish_reason?: string;
    }>;
    usage?: {
      prompt_tokens?: number;
      completion_tokens?: number;
      total_tokens?: number;
    };
  };
  const choice = json.choices?.[0];
  const text = choice?.message?.content ?? "";
  const toolCalls = choice?.message?.tool_calls?.filter(Boolean);
  return {
    text,
    providerId: p.id,
    providerKind: p.kind,
    providerName: p.name,
    model,
    usage: {
      promptTokens: json.usage?.prompt_tokens,
      completionTokens: json.usage?.completion_tokens,
      totalTokens: json.usage?.total_tokens,
    },
    latencyMs: Date.now() - started,
    toolCalls: toolCalls?.length ? toolCalls : undefined,
    finishReason: choice?.finish_reason,
  };
}

// ---------------- Ollama native ----------------

async function callOllama(
  p: ProviderConfig,
  req: AiChatRequest,
  fetchImpl: FetchLike
): Promise<AiChatResult> {
  const base = (p.baseUrl || "http://localhost:11434").replace(/\/+$/, "");
  const model = p.model || "llama3.1";
  const started = Date.now();
  const body: Record<string, unknown> = {
    model,
    messages: toOpenAiMessages(req),
    stream: false,
  };
  if (req.maxTokens) body.options = { num_predict: req.maxTokens };
  if (typeof req.temperature === "number") {
    body.options = { ...((body.options as object) ?? {}), temperature: req.temperature };
  }
  if (req.tools?.length && p.supportsTools) {
    body.tools = req.tools;
  }
  const sig = timeoutSignal(p.timeoutMs, req.signal);
  let res: Response;
  try {
    res = await fetchImpl(`${base}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: sig,
    });
  } finally {
    clearSig(sig);
  }
  if (!res.ok) {
    const detail = (await res.text().catch(() => "")).slice(0, 300);
    throw new WireError(`HTTP_${res.status}${detail ? `: ${detail}` : ""}`, `HTTP_${res.status}`);
  }
  const json = (await res.json()) as {
    message?: { content?: string; tool_calls?: Array<Record<string, unknown>> };
    prompt_eval_count?: number;
    eval_count?: number;
  };
  // Ollama native tool_calls have a slightly different shape → normalize.
  const rawCalls = json.message?.tool_calls;
  let toolCalls: RawToolCall[] | undefined;
  if (Array.isArray(rawCalls) && rawCalls.length) {
    toolCalls = rawCalls.map((c, i) => {
      const fn = (c.function ?? {}) as { name?: string; arguments?: unknown };
      const args =
        typeof fn.arguments === "string"
          ? fn.arguments
          : JSON.stringify(fn.arguments ?? {});
      return {
        id: `oll-${i}-${Date.now().toString(36)}`,
        type: "function" as const,
        function: { name: fn.name ?? "unknown", arguments: args },
      };
    });
  }
  return {
    text: json.message?.content ?? "",
    providerId: p.id,
    providerKind: p.kind,
    providerName: p.name,
    model,
    usage: {
      promptTokens: json.prompt_eval_count,
      completionTokens: json.eval_count,
      totalTokens:
        (json.prompt_eval_count ?? 0) + (json.eval_count ?? 0) || undefined,
    },
    latencyMs: Date.now() - started,
    toolCalls,
  };
}

// ---------------- Anthropic ----------------

async function callAnthropic(
  p: ProviderConfig,
  req: AiChatRequest,
  fetchImpl: FetchLike
): Promise<AiChatResult> {
  const base = (p.baseUrl || "https://api.anthropic.com").replace(/\/+$/, "");
  const model = p.model || "claude-3-5-haiku-latest";
  const started = Date.now();
  const system = req.messages
    .filter((m) => m.role === "system")
    .map((m) => m.content)
    .join("\n\n");
  const messages = req.messages
    .filter((m) => m.role === "user" || m.role === "assistant" || m.role === "tool")
    .map((m) => ({
      role: m.role === "tool" || m.role === "user" ? "user" : "assistant",
      content:
        m.role === "tool"
          ? `TOOL_RESULT: ${m.content}`
          : Array.isArray(m.toolCalls) && m.toolCalls.length
            ? [
                ...(m.content ? [{ type: "text", text: m.content }] : []),
                ...m.toolCalls.map((tc) => ({
                  type: "tool_use",
                  id: tc.id,
                  name: tc.function.name,
                  input: safeJson(tc.function.arguments),
                })),
              ]
            : m.content,
    }));
  const body: Record<string, unknown> = {
    model,
    max_tokens: req.maxTokens ?? 1024,
    messages,
  };
  if (system) body.system = system;
  if (typeof req.temperature === "number") body.temperature = req.temperature;
  if (req.tools?.length && p.supportsTools) {
    body.tools = req.tools.map((t) => ({
      name: t.function.name,
      description: t.function.description,
      input_schema: t.function.parameters,
    }));
  }
  const sig = timeoutSignal(p.timeoutMs, req.signal);
  let res: Response;
  try {
    res = await fetchImpl(`${base}/v1/messages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": p.apiKey ?? "",
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify(body),
      signal: sig,
    });
  } finally {
    clearSig(sig);
  }
  if (!res.ok) {
    const detail = (await res.text().catch(() => "")).slice(0, 300);
    throw new WireError(`HTTP_${res.status}${detail ? `: ${detail}` : ""}`, `HTTP_${res.status}`);
  }
  const json = (await res.json()) as {
    content?: Array<{ type: string; text?: string; id?: string; name?: string; input?: unknown }>;
    usage?: { input_tokens?: number; output_tokens?: number };
    stop_reason?: string;
  };
  const text = (json.content ?? [])
    .filter((c) => c.type === "text")
    .map((c) => c.text ?? "")
    .join("");
  const nativeCalls = (json.content ?? []).filter((c) => c.type === "tool_use");
  const toolCalls: RawToolCall[] | undefined = nativeCalls.length
    ? nativeCalls.map((c) => ({
        id: c.id ?? `ant-${Date.now()}`,
        type: "function" as const,
        function: { name: c.name ?? "unknown", arguments: JSON.stringify(c.input ?? {}) },
      }))
    : undefined;
  return {
    text,
    providerId: p.id,
    providerKind: p.kind,
    providerName: p.name,
    model,
    usage: {
      promptTokens: json.usage?.input_tokens,
      completionTokens: json.usage?.output_tokens,
      totalTokens:
        (json.usage?.input_tokens ?? 0) + (json.usage?.output_tokens ?? 0) || undefined,
    },
    latencyMs: Date.now() - started,
    toolCalls,
    finishReason: json.stop_reason,
  };
}

function safeJson(s: string): unknown {
  try {
    return JSON.parse(s);
  } catch {
    return {};
  }
}

// ---------------- dispatcher ----------------

export async function callProvider(
  p: ProviderConfig,
  req: AiChatRequest
): Promise<AiChatResult> {
  const entry = catalogEntry(p.kind);
  const wire = entry?.wire ?? (p.kind === "zai" ? "zai" : "openai");
  const fetchImpl = getFetch();
  switch (wire) {
    case "zai":
      return callZai(p, req);
    case "ollama":
      return callOllama(p, req, fetchImpl);
    case "anthropic":
      return callAnthropic(p, req, fetchImpl);
    default:
      return callOpenAiCompat(p, req, fetchImpl);
  }
}

/** Health probe: list models without spending chat quota. */
export async function probeProvider(
  p: ProviderConfig,
  fetchImpl: FetchLike = getFetch()
): Promise<{ ok: boolean; models: string[]; detail?: string }> {
  const entry = catalogEntry(p.kind);
  try {
    if (p.kind === "zai") {
      // The SDK holds bundled credentials; a live ping would spend quota,
      // so z.ai is reported as ready-unverified unless usage proved it.
      return { ok: true, models: ["zai-default"], detail: "bundled credentials" };
    }
    const wire = entry?.wire ?? "openai";
    const base = (p.baseUrl || entry?.defaultBaseUrl || "").replace(/\/+$/, "");
    if (!base) return { ok: false, models: [], detail: "NO_BASE_URL" };
    let url: string;
    if (wire === "ollama") url = `${base}/api/tags`;
    else if (entry?.modelsPath) url = `${base}${entry.modelsPath}`;
    else url = `${base}/models`;
    const headers: Record<string, string> = {};
    if (p.apiKey) headers["Authorization"] = `Bearer ${p.apiKey}`;
    if (wire === "anthropic") {
      headers["x-api-key"] = p.apiKey ?? "";
      headers["anthropic-version"] = "2023-06-01";
    }
    const sig = timeoutSignal(Math.min(p.timeoutMs, 6000));
    let res: Response;
    try {
      res = await fetchImpl(url, { method: "GET", headers, signal: sig });
    } finally {
      clearSig(sig);
    }
    if (!res.ok) return { ok: false, models: [], detail: `HTTP_${res.status}` };
    const json = (await res.json()) as {
      models?: Array<{ name?: string }>;
      data?: Array<{ id?: string }>;
    };
    const models =
      json.models?.map((m) => m.name ?? "").filter(Boolean) ??
      json.data?.map((m) => m.id ?? "").filter(Boolean) ??
      [];
    return { ok: true, models };
  } catch (e) {
    return {
      ok: false,
      models: [],
      detail: e instanceof Error ? e.message.slice(0, 120) : "PROBE_FAILED",
    };
  }
}
