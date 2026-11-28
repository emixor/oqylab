// ============================================================
// OqyLab AI layer — shared types (v2.2, ADDITIVE).
// One chat contract across every provider: the z.ai cloud SDK,
// local runtimes (Ollama, LM Studio, llama.cpp, MLX, vLLM,
// SGLang, TensorRT-LLM, ExLlama…), and custom OpenAI-compatible
// or Anthropic-compatible endpoints. Server-side only.
// ============================================================

export type AiRole = "system" | "user" | "assistant" | "tool";

export interface AiChatMessage {
  role: AiRole;
  content: string;
  /** Native tool-calling: id of the tool call this "tool" message answers. */
  toolCallId?: string;
  /** OpenAI-style assistant tool_calls echoed back to the provider. */
  toolCalls?: RawToolCall[];
}

/** A provider-level tool-call request as returned by a model. */
export interface RawToolCall {
  id: string;
  type: "function";
  function: { name: string; arguments: string };
}

/** JSON-Schema tool definition passed to providers that support tools. */
export interface ToolSchema {
  type: "function";
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>; // JSON Schema
  };
}

export interface AiChatRequest {
  messages: AiChatMessage[];
  maxTokens?: number;
  temperature?: number;
  jsonMode?: boolean;
  /** When set, providers with native tool support receive these tools. */
  tools?: ToolSchema[];
  signal?: AbortSignal;
}

export interface AiUsageInfo {
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
}

export interface AiChatResult {
  text: string;
  providerId: string;
  providerKind: string;
  providerName: string;
  model?: string;
  usage?: AiUsageInfo;
  latencyMs: number;
  /** Native tool calls requested by the model (OpenAI style). */
  toolCalls?: RawToolCall[];
  finishReason?: string;
}

export type ProviderState =
  | "unverified"
  | "online"
  | "offline"
  | "error"
  | "over-limit";

export interface ProviderStatus {
  state: ProviderState;
  detail?: string;
  models?: string[];
  checkedAt?: number;
}

/** The runtime view of one provider (DB row + resolved config). */
export interface ProviderConfig {
  id: string;
  kind: string;
  name: string;
  baseUrl?: string | null;
  model?: string | null;
  apiKey?: string | null; // de-obfuscated, server-side only
  enabled: boolean;
  priority: number;
  timeoutMs: number;
  dailyLimitCalls?: number | null;
  dailyLimitTokens?: number | null;
  supportsTools: boolean;
  notes?: string | null;
  status?: ProviderStatus;
  builtin?: boolean;
}

export interface FallbackStep {
  providerId: string;
  providerKind: string;
  providerName: string;
  ok: boolean;
  latencyMs: number;
  error?: string;
  skipped?: boolean;
}

export type AiChatOutcome =
  | { ok: true; result: AiChatResult; trail: FallbackStep[] }
  | { ok: false; error: string; trail: FallbackStep[] };

/** Injectable fetch so tests can fake providers without network. */
export type FetchLike = (url: string, init?: RequestInit) => Promise<Response>;
