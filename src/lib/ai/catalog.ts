// ============================================================
// Provider catalog (v2.2) — every supported AI runtime with its
// defaults, wire style and local discovery ports. The engine
// walks enabled providers by priority; this catalog defines what
// each "kind" means. Server-side only.
// ============================================================

export type WireStyle = "zai" | "openai" | "ollama" | "anthropic";

export interface CatalogEntry {
  kind: string;
  label: string;
  group: "cloud" | "local" | "custom";
  wire: WireStyle;
  defaultBaseUrl?: string;
  defaultModel?: string;
  /** Ports probed by "discover local servers" for this kind. */
  localPorts?: number[];
  modelsPath?: string; // GET path returning the model list
  needsApiKey?: boolean;
  supportsToolsNative: boolean; // OpenAI-style `tools` request field
  docs: string;
  hint: string;
}

export const PROVIDER_CATALOG: CatalogEntry[] = [
  // ---- cloud ----
  {
    kind: "zai",
    label: "Z.AI Cloud (built-in)",
    group: "cloud",
    wire: "zai",
    supportsToolsNative: false, // agent uses the ReAct protocol on z.ai
    docs: "z-ai-web-dev-sdk — bundled credentials, no setup needed",
    hint: "The default online brain. Always tried first unless disabled.",
  },
  {
    kind: "openai",
    label: "OpenAI API",
    group: "cloud",
    wire: "openai",
    defaultBaseUrl: "https://api.openai.com/v1",
    defaultModel: "gpt-4o-mini",
    modelsPath: "/models",
    needsApiKey: true,
    supportsToolsNative: true,
    docs: "https://platform.openai.com/docs/api-reference/chat",
    hint: "Bring your own key (sk-…). Key stays on the server.",
  },
  {
    kind: "anthropic",
    label: "Anthropic API",
    group: "cloud",
    wire: "anthropic",
    defaultBaseUrl: "https://api.anthropic.com",
    defaultModel: "claude-3-5-haiku-latest",
    needsApiKey: true,
    supportsToolsNative: true,
    docs: "https://docs.anthropic.com/en/api/messages",
    hint: "Claude models via the Messages API.",
  },
  {
    kind: "groq",
    label: "Groq Cloud",
    group: "cloud",
    wire: "openai",
    defaultBaseUrl: "https://api.groq.com/openai/v1",
    defaultModel: "llama-3.3-70b-versatile",
    modelsPath: "/models",
    needsApiKey: true,
    supportsToolsNative: true,
    docs: "https://console.groq.com/docs/openai",
    hint: "Very fast llama/mixtral inference, OpenAI-compatible.",
  },
  {
    kind: "mistral",
    label: "Mistral AI",
    group: "cloud",
    wire: "openai",
    defaultBaseUrl: "https://api.mistral.ai/v1",
    defaultModel: "mistral-small-latest",
    modelsPath: "/models",
    needsApiKey: true,
    supportsToolsNative: true,
    docs: "https://docs.mistral.ai",
    hint: "OpenAI-compatible endpoint.",
  },
  {
    kind: "deepseek",
    label: "DeepSeek API",
    group: "cloud",
    wire: "openai",
    defaultBaseUrl: "https://api.deepseek.com/v1",
    defaultModel: "deepseek-chat",
    modelsPath: "/models",
    needsApiKey: true,
    supportsToolsNative: true,
    docs: "https://api-docs.deepseek.com",
    hint: "OpenAI-compatible.",
  },
  {
    kind: "openrouter",
    label: "OpenRouter",
    group: "cloud",
    wire: "openai",
    defaultBaseUrl: "https://openrouter.ai/api/v1",
    defaultModel: "openrouter/auto",
    modelsPath: "/models",
    needsApiKey: true,
    supportsToolsNative: true,
    docs: "https://openrouter.ai/docs",
    hint: "One key, hundreds of models.",
  },
  {
    kind: "together",
    label: "Together AI",
    group: "cloud",
    wire: "openai",
    defaultBaseUrl: "https://api.together.xyz/v1",
    defaultModel: "meta-llama/Llama-3.3-70B-Instruct-Turbo",
    modelsPath: "/models",
    needsApiKey: true,
    supportsToolsNative: true,
    docs: "https://docs.together.ai",
    hint: "OpenAI-compatible hosted open models.",
  },
  {
    kind: "custom-cloud",
    label: "Custom cloud API",
    group: "custom",
    wire: "openai",
    modelsPath: "/models",
    needsApiKey: false,
    supportsToolsNative: true,
    docs: "Any OpenAI-compatible /chat/completions endpoint",
    hint: "Gateways, proxies, private deployments.",
  },

  // ---- local runtimes (offline-first) ----
  {
    kind: "ollama",
    label: "Ollama",
    group: "local",
    wire: "ollama",
    defaultBaseUrl: "http://localhost:11434",
    localPorts: [11434],
    modelsPath: "/api/tags",
    supportsToolsNative: true,
    docs: "https://ollama.com — `ollama serve`",
    hint: "The easiest local runtime: `ollama pull llama3.1`.",
  },
  {
    kind: "lmstudio",
    label: "LM Studio",
    group: "local",
    wire: "openai",
    defaultBaseUrl: "http://localhost:1234/v1",
    localPorts: [1234],
    modelsPath: "/models",
    supportsToolsNative: true,
    docs: "https://lmstudio.ai — Local Server tab",
    hint: "Start the local server; GGUF models with tool support work best.",
  },
  {
    kind: "llamacpp",
    label: "llama.cpp server",
    group: "local",
    wire: "openai",
    defaultBaseUrl: "http://localhost:8080/v1",
    localPorts: [8080],
    modelsPath: "/models",
    supportsToolsNative: true,
    docs: "`llama-server -m model.gguf --port 8080`",
    hint: "Native llama.cpp OpenAI-compatible server.",
  },
  {
    kind: "mlx",
    label: "MLX / MLX-LM (Apple)",
    group: "local",
    wire: "openai",
    defaultBaseUrl: "http://localhost:8080/v1",
    localPorts: [8080],
    modelsPath: "/models",
    supportsToolsNative: false,
    docs: "`mlx_lm.server --model mlx-community/…`",
    hint: "Apple-silicon MLX serving (OpenAI-compatible).",
  },
  {
    kind: "vllm",
    label: "vLLM",
    group: "local",
    wire: "openai",
    defaultBaseUrl: "http://localhost:8000/v1",
    localPorts: [8000],
    modelsPath: "/models",
    supportsToolsNative: true,
    docs: "`vllm serve <model> --enable-auto-tool-choice`",
    hint: "High-throughput local serving; enable tool choice for agent mode.",
  },
  {
    kind: "sglang",
    label: "SGLang",
    group: "local",
    wire: "openai",
    defaultBaseUrl: "http://localhost:30000/v1",
    localPorts: [30000],
    modelsPath: "/models",
    supportsToolsNative: true,
    docs: "`python -m sglang.launch_server --model …`",
    hint: "Fast structured serving, OpenAI-compatible.",
  },
  {
    kind: "tensorrt-llm",
    label: "TensorRT-LLM",
    group: "local",
    wire: "openai",
    defaultBaseUrl: "http://localhost:8000/v1",
    localPorts: [8000],
    modelsPath: "/models",
    supportsToolsNative: true,
    docs: "TensorRT-LLM OpenAI-compatible Triton/server",
    hint: "NVIDIA-optimized inference server.",
  },
  {
    kind: "exllama",
    label: "ExLlamaV2 / V3",
    group: "local",
    wire: "openai",
    defaultBaseUrl: "http://localhost:5000/v1",
    localPorts: [5000],
    modelsPath: "/models",
    supportsToolsNative: false,
    docs: "TabbyAPI / exllamav2 OpenAI extension",
    hint: "Serve via TabbyAPI for the OpenAI-compatible route.",
  },
  {
    kind: "jan",
    label: "Jan",
    group: "local",
    wire: "openai",
    defaultBaseUrl: "http://localhost:1337/v1",
    localPorts: [1337],
    modelsPath: "/models",
    supportsToolsNative: false,
    docs: "https://jan.ai — Local API server",
    hint: "Desktop app with a local OpenAI-compatible API.",
  },
  {
    kind: "koboldcpp",
    label: "KoboldCpp",
    group: "local",
    wire: "openai",
    defaultBaseUrl: "http://localhost:5001/v1",
    localPorts: [5001],
    modelsPath: "/models",
    supportsToolsNative: false,
    docs: "https://github.com/LostRuins/koboldcpp",
    hint: "One-file llama.cpp fork with an OpenAI-compatible API.",
  },
  {
    kind: "openai-compat",
    label: "Generic OpenAI-compatible",
    group: "custom",
    wire: "openai",
    modelsPath: "/models",
    supportsToolsNative: true,
    docs: "Any /v1/chat/completions server",
    hint: "Point at any endpoint the world dreams up.",
  },
];

export function catalogEntry(kind: string): CatalogEntry | undefined {
  return PROVIDER_CATALOG.find((c) => c.kind === kind);
}

export const LOCAL_KINDS = PROVIDER_CATALOG.filter((c) => c.group === "local").map(
  (c) => c.kind
);

/** All (kind, port) candidates for the local discovery scan. */
export function discoveryCandidates(): Array<{ kind: string; port: number }> {
  const out: Array<{ kind: string; port: number }> = [];
  for (const c of PROVIDER_CATALOG) {
    for (const port of c.localPorts ?? []) {
      if (!out.some((x) => x.port === port && x.kind === c.kind)) {
        out.push({ kind: c.kind, port });
      }
    }
  }
  return out;
}
