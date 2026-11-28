"use client";

// ============================================================
// ConnectionsSheet (v2.2) — manage the agent's brains & hands:
//   • AI providers: cloud + local runtimes (Ollama, LM Studio,
//     llama.cpp, MLX, vLLM, SGLang, TensorRT-LLM, ExLlama,
//     Jan, KoboldCpp) + custom OpenAI-compatible endpoints,
//     with priority ordering, health tests, daily quotas and
//     one-click local discovery.
//   • MCP servers: connect Model Context Protocol endpoints.
//   • Connectors: custom HTTP + OAuth 2.0 services.
//   • Skills: the built-in gallery + create your own.
//   • Usage: today's per-provider calls/tokens/latency.
// API keys are stored server-side and never displayed raw.
// ============================================================

import { useCallback, useEffect, useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { t } from "@/lib/oqylab/i18n";
import type { Lang } from "@/lib/oqylab/schema";
import { apiGet, apiPost, apiDelete } from "./agentApi";
import {
  Bot,
  CheckCircle2,
  Cpu,
  Loader2,
  Plug,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";

// ---------------- shared shapes ----------------

interface CatalogEntryView {
  kind: string;
  label: string;
  group: string;
  defaultBaseUrl: string | null;
  defaultModel: string | null;
  needsApiKey: boolean;
  supportsToolsNative: boolean;
  docs: string;
  hint: string;
}

interface ProviderView {
  id: string;
  kind: string;
  name: string;
  baseUrl: string | null;
  model: string | null;
  apiKeyMasked: string | null;
  hasApiKey: boolean;
  enabled: boolean;
  priority: number;
  timeoutMs: number;
  supportsTools: boolean;
  notes: string | null;
  status: { state?: string; detail?: string; models?: string[] };
  builtin: boolean;
}

interface UsageView {
  providerId: string;
  calls: number;
  okCalls: number;
  failCalls: number;
  tokens: number;
  latencyAvgMs: number;
}

interface McpView {
  id: string;
  name: string;
  url: string;
  enabled: boolean;
  status: { state?: string; tools?: Array<{ name: string }>; error?: string } | null;
  hasToken: boolean;
}

interface ConnectorView {
  id: string;
  name: string;
  kind: string;
  baseUrl: string | null;
  authType: string;
  authKeyMasked: string | null;
  hasKey: boolean;
  enabled: boolean;
  oauth: { authorizeUrl?: string; tokenUrl?: string; clientId?: string; scopes?: string } | null;
  oauthStatus: { state?: string } | null;
}

interface OauthPreset {
  id: string;
  label: string;
  authorizeUrl: string;
  tokenUrl: string;
  scopes: string;
  baseUrl: string;
  docs: string;
}

interface SkillView {
  slug: string;
  title: string;
  description: string;
  systemPrompt: string;
  starters: string[];
  icon: string;
  builtin: boolean;
}

const inputCls =
  "w-full rounded-md border-2 border-ink bg-card px-3 py-2 text-sm min-h-10";
const labelCls = "text-xs font-semibold text-ink-soft";

function StateDot({ state }: { state?: string }) {
  const color =
    state === "online"
      ? "bg-success"
      : state === "offline" || state === "error" || state === "over-limit"
        ? "bg-coral"
        : "bg-ink-faint";
  return <span className={`inline-block h-2.5 w-2.5 rounded-full ${color} shrink-0`} aria-hidden />;
}

// ---------------- Providers tab ----------------

function ProvidersTab({ lang, reloadKey, onReload }: { lang: Lang; reloadKey: number; onReload: () => void }) {
  const d = t(lang);
  const a = d.agent;
  const [data, setData] = useState<{
    catalog: CatalogEntryView[];
    providers: ProviderView[];
    usage: UsageView[];
    mock: boolean;
  } | null>(null);
  const [discovering, setDiscovering] = useState(false);
  const [discovered, setDiscovered] = useState<Array<{ kind: string; label: string; baseUrl: string; models: string[] }> | null>(null);
  const [testing, setTesting] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<Record<string, { reachable: boolean; models: string[] }>>({});
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ kind: "ollama", name: "", baseUrl: "", model: "", apiKey: "", priority: "100" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(() => {
    return apiGet<{ catalog: CatalogEntryView[]; providers: ProviderView[]; usage: UsageView[]; mock: boolean }>("/api/ai/providers").then(
      (res) => {
        if (res.ok) setData(res.data);
      }
    );
  }, []);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  const discover = async () => {
    setDiscovering(true);
    setDiscovered(null);
    const res = await apiPost<{ servers: Array<{ kind: string; label: string; baseUrl: string; models: string[] }> }>("/api/ai/providers/discover", {});
    setDiscovered(res.ok ? res.data.servers : []);
    setDiscovering(false);
  };

  const addDiscovered = async (s: { kind: string; label: string; baseUrl: string; models: string[] }) => {
    await apiPost("/api/ai/providers", {
      kind: s.kind,
      name: s.label,
      baseUrl: s.baseUrl,
      model: s.models[0] ?? undefined,
      priority: 20,
    });
    onReload();
  };

  const test = async (id: string) => {
    setTesting(id);
    const res = await apiPost<{ reachable: boolean; models: string[] }>("/api/ai/providers/test", { id });
    if (res.ok) {
      setTestResult((prev) => ({ ...prev, [id]: { reachable: res.data.reachable, models: res.data.models } }));
    } else {
      setTestResult((prev) => ({ ...prev, [id]: { reachable: false, models: [] } }));
    }
    setTesting(null);
    load();
  };

  const toggle = async (p: ProviderView) => {
    await apiPost("/api/ai/providers", {
      id: p.id,
      kind: p.kind,
      enabled: !p.enabled,
      name: p.name,
      baseUrl: p.baseUrl ?? undefined,
      model: p.model ?? undefined,
      priority: p.priority,
    });
    onReload();
  };

  const remove = async (id: string) => {
    await apiDelete(`/api/ai/providers?id=${encodeURIComponent(id)}`);
    onReload();
  };

  const add = async () => {
    setBusy(true);
    setErr(null);
    const entry = data?.catalog.find((c) => c.kind === form.kind);
    const res = await apiPost("/api/ai/providers", {
      kind: form.kind,
      name: form.name || undefined,
      baseUrl: form.baseUrl || entry?.defaultBaseUrl || undefined,
      model: form.model || undefined,
      apiKey: form.apiKey || undefined,
      priority: Number(form.priority) || 100,
    });
    setBusy(false);
    if (!res.ok) {
      setErr(res.error);
      return;
    }
    setShowAdd(false);
    setForm({ kind: "ollama", name: "", baseUrl: "", model: "", apiKey: "", priority: "100" });
    onReload();
  };

  return (
    <div className="space-y-4">
      {data?.mock && (
        <p className="text-xs text-muted-foreground border border-dashed border-ink-faint rounded px-2 py-1.5">
          OQYLAB_AI_MOCK=1 — offline mock mode; providers are listed but not dialed.
        </p>
      )}
      {/* provider list */}
      <div className="space-y-2">
        {data?.providers.map((p) => {
          const usage = data.usage.find((u) => u.providerId === p.id);
          return (
            <div key={p.id} className="rounded-lg border-2 border-ink bg-card p-3">
              <div className="flex items-center gap-2 flex-wrap">
                <StateDot state={p.status?.state} />
                <span className="font-semibold text-sm">{p.name}</span>
                <span className="font-code text-[10px] text-muted-foreground border border-border rounded px-1">
                  {p.kind}
                </span>
                {p.supportsTools && (
                  <span className="text-[9px] font-bold uppercase bg-secondary text-secondary-foreground rounded px-1 py-0.5">
                    tools
                  </span>
                )}
                <span className="ml-auto flex items-center gap-2">
                  <Switch
                    checked={p.enabled}
                    onCheckedChange={() => toggle(p)}
                    aria-label={p.name}
                    disabled={busy}
                  />
                  <button
                    onClick={() => test(p.id)}
                    disabled={testing === p.id}
                    className="h-9 px-2.5 rounded-md border-2 border-ink bg-paper-deep btn-hard text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-55"
                  >
                    {testing === p.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                    ) : (
                      <Search className="h-3.5 w-3.5" aria-hidden />
                    )}
                    {testing === p.id ? a.testing : a.testBtn}
                  </button>
                  {!p.builtin && (
                    <button
                      onClick={() => remove(p.id)}
                      className="h-9 w-9 rounded-md border-2 border-ink bg-card btn-hard inline-flex items-center justify-center text-coral"
                      aria-label={a.removeBtn}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  )}
                </span>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground font-code">
                <span>p{p.priority}</span>
                {p.model && <span>{p.model}</span>}
                {p.hasApiKey && <span>{p.apiKeyMasked}</span>}
                {usage && (
                  <span>
                    {usage.calls} {a.usageCalls} · {usage.tokens} {a.usageTokens} · {usage.latencyAvgMs}ms
                  </span>
                )}
                {testResult[p.id] && (
                  <span className={testResult[p.id].reachable ? "text-success" : "text-coral"}>
                    {testResult[p.id].reachable
                      ? `${a.reachable} · ${testResult[p.id].models.length} ${a.modelsLabel}`
                      : a.unreachable}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* discovery */}
      <button
        onClick={discover}
        disabled={discovering}
        className="btn-hard rounded-lg px-4 min-h-11 text-sm font-semibold bg-secondary text-secondary-foreground inline-flex items-center gap-2 disabled:opacity-55"
      >
        {discovering ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Search className="h-4 w-4" aria-hidden />}
        {discovering ? a.discovering : a.discover}
      </button>
      {discovered && (
        <div className="space-y-2">
          {discovered.length === 0 && <p className="text-xs text-muted-foreground">{a.discoveredNone}</p>}
          {discovered.map((s) => (
            <div key={s.kind + s.baseUrl} className="flex items-center gap-2 rounded-lg border-2 border-dashed border-ink bg-paper-deep px-3 py-2">
              <CheckCircle2 className="h-4 w-4 text-success shrink-0" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold truncate">{s.label}</p>
                <p className="font-code text-[10px] text-muted-foreground truncate">
                  {s.baseUrl} · {s.models.length} {a.modelsLabel}
                </p>
              </div>
              <button
                onClick={() => addDiscovered(s)}
                className="btn-hard rounded-md px-3 h-9 text-xs font-bold bg-primary text-primary-foreground inline-flex items-center gap-1 shrink-0"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* add provider */}
      {showAdd ? (
        <div className="rounded-lg border-2 border-ink bg-card p-3 space-y-2">
          <div>
            <span className={labelCls}>{a.kindLabel}</span>
            <Select value={form.kind} onValueChange={(v) => setForm({ ...form, kind: v })}>
              <SelectTrigger className="mt-1 min-h-10 border-2 border-ink bg-card text-sm" aria-label={a.kindLabel}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(data?.catalog ?? []).map((c) => (
                  <SelectItem key={c.kind} value={c.kind}>
                    {c.group === "local" ? "🖥 " : c.group === "cloud" ? "☁ " : "⚙ "}
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {(() => {
              const entry = data?.catalog.find((c) => c.kind === form.kind);
              return entry ? <p className="mt-1 text-[10px] text-muted-foreground">{entry.hint}</p> : null;
            })()}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <span className={labelCls}>{d.common.name || a.kindLabel}</span>
              <input className={`${inputCls} mt-1`} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <span className={labelCls}>{a.modelLabel}</span>
              <input className={`${inputCls} mt-1`} value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} />
            </div>
          </div>
          <div>
            <span className={labelCls}>{a.baseUrlLabel}</span>
            <input
              className={`${inputCls} mt-1 font-code text-xs`}
              placeholder={data?.catalog.find((c) => c.kind === form.kind)?.defaultBaseUrl ?? "http://localhost:…"}
              value={form.baseUrl}
              onChange={(e) => setForm({ ...form, baseUrl: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <span className={labelCls}>{a.apiKeyLabel}</span>
              <input type="password" className={`${inputCls} mt-1`} value={form.apiKey} onChange={(e) => setForm({ ...form, apiKey: e.target.value })} />
            </div>
            <div>
              <span className={labelCls}>{a.priorityLabel}</span>
              <input type="number" min={1} max={1000} className={`${inputCls} mt-1`} value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} />
            </div>
          </div>
          {err && <p className="text-xs text-coral font-semibold">{err}</p>}
          <div className="flex gap-2">
            <button onClick={add} disabled={busy} className="btn-hard rounded-lg px-4 min-h-11 text-sm font-bold bg-primary text-primary-foreground inline-flex items-center gap-1.5 disabled:opacity-55">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <CheckCircle2 className="h-4 w-4" aria-hidden />}
              {d.common.save}
            </button>
            <button onClick={() => setShowAdd(false)} className="btn-hard rounded-lg px-4 min-h-11 text-sm font-semibold bg-card border-2 border-ink">
              {d.common.cancel}
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setShowAdd(true)}
          className="btn-hard rounded-lg px-4 min-h-11 text-sm font-semibold bg-card border-2 border-ink inline-flex items-center gap-1.5"
        >
          <Plus className="h-4 w-4" aria-hidden /> {a.addProvider}
        </button>
      )}
    </div>
  );
}

// ---------------- MCP tab ----------------

function McpTab({ lang, reloadKey, onReload }: { lang: Lang; reloadKey: number; onReload: () => void }) {
  const d = t(lang);
  const a = d.agent;
  const [servers, setServers] = useState<McpView[] | null>(null);
  const [form, setForm] = useState({ name: "", url: "", token: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(() => {
    return apiGet<{ servers: McpView[] }>("/api/ai/mcp").then((res) => {
      if (res.ok) setServers(res.data.servers);
    });
  }, []);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  const add = async () => {
    setBusy(true);
    setErr(null);
    const res = await apiPost("/api/ai/mcp", {
      action: "add",
      name: form.name.trim(),
      url: form.url.trim(),
      token: form.token.trim() || undefined,
    });
    setBusy(false);
    if (!res.ok) {
      setErr(res.error);
      return;
    }
    setForm({ name: "", url: "", token: "" });
    onReload();
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        {(servers ?? []).map((s) => (
          <div key={s.id} className="rounded-lg border-2 border-ink bg-card p-3">
            <div className="flex items-center gap-2 flex-wrap">
              <StateDot state={s.status?.state} />
              <span className="font-semibold text-sm">{s.name}</span>
              <span className="font-code text-[10px] text-muted-foreground truncate max-w-[40%]">{s.url}</span>
              <span className="ml-auto flex items-center gap-2">
                <button
                  onClick={async () => {
                    await apiPost("/api/ai/mcp", { action: "refresh", id: s.id });
                    onReload();
                  }}
                  className="h-9 w-9 rounded-md border-2 border-ink bg-paper-deep btn-hard inline-flex items-center justify-center"
                  aria-label={a.refresh}
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden />
                </button>
                <button
                  onClick={async () => {
                    await apiPost("/api/ai/mcp", { action: "remove", id: s.id });
                    onReload();
                  }}
                  className="h-9 w-9 rounded-md border-2 border-ink bg-card btn-hard inline-flex items-center justify-center text-coral"
                  aria-label={a.removeBtn}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden />
                </button>
              </span>
            </div>
            <div className="mt-1 text-[11px] text-muted-foreground font-code">
              {s.status?.state === "online"
                ? `${s.status?.tools?.length ?? 0} ${a.toolsCount}`
                : s.status?.error ?? s.status?.state ?? "—"}
            </div>
          </div>
        ))}
        {servers?.length === 0 && (
          <p className="text-xs text-muted-foreground">MCP: modelcontextprotocol.io — {a.empty}</p>
        )}
      </div>

      <div className="rounded-lg border-2 border-ink bg-card p-3 space-y-2">
        <p className={labelCls}>{a.addMcp}</p>
        <input className={inputCls} placeholder={d.common.name || "name"} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} aria-label={d.common.name || "name"} />
        <input className={`${inputCls} font-code text-xs`} placeholder={a.mcpUrlPh} value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} aria-label={a.mcpUrlPh} />
        <input type="password" className={inputCls} placeholder={a.mcpToken} value={form.token} onChange={(e) => setForm({ ...form, token: e.target.value })} aria-label={a.mcpToken} />
        {err && <p className="text-xs text-coral font-semibold">{err}</p>}
        <button onClick={add} disabled={busy || !form.name.trim() || !form.url.trim()} className="btn-hard rounded-lg px-4 min-h-11 text-sm font-bold bg-primary text-primary-foreground inline-flex items-center gap-1.5 disabled:opacity-55">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Plus className="h-4 w-4" aria-hidden />}
          {d.common.save}
        </button>
      </div>
    </div>
  );
}

// ---------------- Connectors tab ----------------

function ConnectorsTab({ lang, reloadKey, onReload }: { lang: Lang; reloadKey: number; onReload: () => void }) {
  const d = t(lang);
  const a = d.agent;
  const [data, setData] = useState<{ presets: OauthPreset[]; connectors: ConnectorView[] } | null>(null);
  const [custom, setCustom] = useState({ name: "", baseUrl: "", authType: "none", authKey: "" });
  const [oauth, setOauth] = useState({ preset: "github", name: "", clientId: "", clientSecret: "", authorizeUrl: "", tokenUrl: "", scopes: "", baseUrl: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(() => {
    return apiGet<{ presets: OauthPreset[]; connectors: ConnectorView[] }>("/api/ai/connectors").then((res) => {
      if (res.ok) setData(res.data);
    });
  }, []);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  const preset = data?.presets.find((p) => p.id === oauth.preset);

  const addCustom = async () => {
    setBusy(true);
    setErr(null);
    const res = await apiPost("/api/ai/connectors", {
      action: "add",
      kind: "custom",
      name: custom.name.trim(),
      baseUrl: custom.baseUrl.trim(),
      authType: custom.authType,
      authKey: custom.authKey.trim() || undefined,
    });
    setBusy(false);
    if (!res.ok) {
      setErr(res.error);
      return;
    }
    setCustom({ name: "", baseUrl: "", authType: "none", authKey: "" });
    onReload();
  };

  const addOauth = async () => {
    setBusy(true);
    setErr(null);
    const res = await apiPost("/api/ai/connectors", {
      action: "add",
      kind: "oauth",
      name: oauth.name.trim() || preset?.label || "OAuth",
      baseUrl: (oauth.baseUrl || preset?.baseUrl || "").trim() || undefined,
      oauth: {
        authorizeUrl: oauth.authorizeUrl || preset?.authorizeUrl || "",
        tokenUrl: oauth.tokenUrl || preset?.tokenUrl || "",
        clientId: oauth.clientId,
        clientSecret: oauth.clientSecret || undefined,
        scopes: oauth.scopes || preset?.scopes || "",
      },
    });
    setBusy(false);
    if (!res.ok) {
      setErr(res.error);
      return;
    }
    onReload();
  };

  const authorize = async (id: string) => {
    const res = await apiPost<{ authorizeUrl: string }>("/api/ai/connectors", { action: "oauth-start", id });
    if (res.ok) {
      window.open(res.data.authorizeUrl, "_blank", "noopener");
    } else {
      setErr(res.error);
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        {(data?.connectors ?? []).map((c) => (
          <div key={c.id} className="rounded-lg border-2 border-ink bg-card p-3">
            <div className="flex items-center gap-2 flex-wrap">
              <StateDot state={c.kind === "oauth" ? c.oauthStatus?.state === "connected" ? "online" : "unverified" : "unverified"} />
              <span className="font-semibold text-sm">{c.name}</span>
              <span className="font-code text-[10px] text-muted-foreground border border-border rounded px-1">
                {c.kind}
                {c.kind === "oauth" ? `:${c.oauthStatus?.state ?? "disconnected"}` : ""}
              </span>
              <span className="ml-auto flex items-center gap-2">
                {c.kind === "oauth" && (
                  <button
                    onClick={() => authorize(c.id)}
                    className="h-9 px-3 rounded-md border-2 border-ink bg-paper-deep btn-hard text-xs font-semibold"
                  >
                    {a.authorize}
                  </button>
                )}
                <button
                  onClick={async () => {
                    await apiPost("/api/ai/connectors", { action: "test", id: c.id });
                    onReload();
                  }}
                  className="h-9 px-3 rounded-md border-2 border-ink bg-paper-deep btn-hard text-xs font-semibold"
                >
                  {a.testBtn}
                </button>
                <button
                  onClick={async () => {
                    await apiPost("/api/ai/connectors", { action: "remove", id: c.id });
                    onReload();
                  }}
                  className="h-9 w-9 rounded-md border-2 border-ink bg-card btn-hard inline-flex items-center justify-center text-coral"
                  aria-label={a.removeBtn}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden />
                </button>
              </span>
            </div>
            {c.baseUrl && (
              <p className="mt-1 font-code text-[10px] text-muted-foreground truncate">{c.baseUrl}</p>
            )}
          </div>
        ))}
        {data?.connectors.length === 0 && (
          <p className="text-xs text-muted-foreground">
            Wikipedia · Weather · Dictionary · Open Library — always on (built into the agent tools).
          </p>
        )}
      </div>

      {/* custom HTTP connector */}
      <div className="rounded-lg border-2 border-ink bg-card p-3 space-y-2">
        <p className={labelCls}>{a.addConnector} (HTTP GET)</p>
        <input className={inputCls} placeholder={d.common.name || "name"} value={custom.name} onChange={(e) => setCustom({ ...custom, name: e.target.value })} aria-label={d.common.name || "name"} />
        <input className={`${inputCls} font-code text-xs`} placeholder={a.connectorUrlPh} value={custom.baseUrl} onChange={(e) => setCustom({ ...custom, baseUrl: e.target.value })} aria-label={a.connectorUrlPh} />
        <div className="grid grid-cols-2 gap-2">
          <Select value={custom.authType} onValueChange={(v) => setCustom({ ...custom, authType: v })}>
            <SelectTrigger className="min-h-10 border-2 border-ink bg-card text-sm" aria-label="auth">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">no auth</SelectItem>
              <SelectItem value="bearer">Bearer</SelectItem>
              <SelectItem value="header">X-Api-Key</SelectItem>
            </SelectContent>
          </Select>
          <input type="password" className={inputCls} placeholder={a.connectorKey} value={custom.authKey} onChange={(e) => setCustom({ ...custom, authKey: e.target.value })} aria-label={a.connectorKey} />
        </div>
        <button onClick={addCustom} disabled={busy || !custom.name.trim() || !custom.baseUrl.trim()} className="btn-hard rounded-lg px-4 min-h-11 text-sm font-bold bg-primary text-primary-foreground inline-flex items-center gap-1.5 disabled:opacity-55">
          <Plus className="h-4 w-4" aria-hidden /> {d.common.save}
        </button>
      </div>

      {/* OAuth connector */}
      <div className="rounded-lg border-2 border-ink bg-card p-3 space-y-2">
        <p className={labelCls}>{a.addConnector} (OAuth 2.0)</p>
        <Select
          value={oauth.preset}
          onValueChange={(v) => {
            setOauth({ ...oauth, preset: v, authorizeUrl: "", tokenUrl: "", scopes: "", baseUrl: "" });
          }}
        >
          <SelectTrigger className="min-h-10 border-2 border-ink bg-card text-sm" aria-label="preset">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(data?.presets ?? []).map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {preset?.id === "generic" && (
          <div className="grid grid-cols-1 gap-2">
            <input className={`${inputCls} font-code text-xs`} placeholder="authorize URL" value={oauth.authorizeUrl} onChange={(e) => setOauth({ ...oauth, authorizeUrl: e.target.value })} aria-label="authorize url" />
            <input className={`${inputCls} font-code text-xs`} placeholder="token URL" value={oauth.tokenUrl} onChange={(e) => setOauth({ ...oauth, tokenUrl: e.target.value })} aria-label="token url" />
            <input className={`${inputCls} font-code text-xs`} placeholder="scopes" value={oauth.scopes} onChange={(e) => setOauth({ ...oauth, scopes: e.target.value })} aria-label="scopes" />
            <input className={`${inputCls} font-code text-xs`} placeholder={a.connectorUrlPh} value={oauth.baseUrl} onChange={(e) => setOauth({ ...oauth, baseUrl: e.target.value })} aria-label={a.connectorUrlPh} />
          </div>
        )}
        <input className={inputCls} placeholder="client ID" value={oauth.clientId} onChange={(e) => setOauth({ ...oauth, clientId: e.target.value })} aria-label="client id" />
        <input type="password" className={inputCls} placeholder="client secret" value={oauth.clientSecret} onChange={(e) => setOauth({ ...oauth, clientSecret: e.target.value })} aria-label="client secret" />
        {err && <p className="text-xs text-coral font-semibold">{err}</p>}
        <button onClick={addOauth} disabled={busy || !oauth.clientId.trim()} className="btn-hard rounded-lg px-4 min-h-11 text-sm font-bold bg-primary text-primary-foreground inline-flex items-center gap-1.5 disabled:opacity-55">
          <Plus className="h-4 w-4" aria-hidden /> {d.common.save}
        </button>
      </div>
    </div>
  );
}

// ---------------- Skills tab ----------------

function SkillsTab({ lang, reloadKey, onReload }: { lang: Lang; reloadKey: number; onReload: () => void }) {
  const d = t(lang);
  const a = d.agent;
  const [skills, setSkills] = useState<SkillView[] | null>(null);
  const [form, setForm] = useState({ title: "", description: "", systemPrompt: "", starters: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(() => {
    return apiGet<{ skills: SkillView[] }>(`/api/ai/skills?lang=${lang}`).then((res) => {
      if (res.ok) setSkills(res.data.skills);
    });
  }, [lang]);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  const create = async () => {
    setBusy(true);
    setErr(null);
    const res = await apiPost("/api/ai/skills", {
      title: form.title.trim(),
      description: form.description.trim(),
      systemPrompt: form.systemPrompt.trim(),
      starters: form.starters
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 6),
    });
    setBusy(false);
    if (!res.ok) {
      setErr(res.error);
      return;
    }
    setForm({ title: "", description: "", systemPrompt: "", starters: "" });
    onReload();
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2 max-h-72 overflow-y-auto oqy-scroll pr-1">
        {(skills ?? []).map((s) => (
          <div key={s.slug} className="rounded-lg border-2 border-ink bg-card p-3 flex items-start gap-2">
            <Sparkles className="h-4 w-4 text-primary mt-0.5 shrink-0" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">
                {s.title}
                {!s.builtin && <span className="ml-1.5 text-[9px] font-bold uppercase bg-secondary text-secondary-foreground rounded px-1">custom</span>}
              </p>
              <p className="text-xs text-muted-foreground">{s.description}</p>
            </div>
            {!s.builtin && (
              <button
                onClick={async () => {
                  await apiDelete(`/api/ai/skills?slug=${encodeURIComponent(s.slug)}`);
                  onReload();
                }}
                className="h-9 w-9 rounded-md border-2 border-ink bg-card btn-hard inline-flex items-center justify-center text-coral shrink-0"
                aria-label={a.removeBtn}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden />
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="rounded-lg border-2 border-ink bg-card p-3 space-y-2">
        <p className={labelCls}>{a.createSkill}</p>
        <input className={inputCls} placeholder={a.skillTitlePh} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} aria-label={a.skillTitlePh} />
        <textarea className={`${inputCls} min-h-20`} placeholder={a.skillPromptPh} value={form.systemPrompt} onChange={(e) => setForm({ ...form, systemPrompt: e.target.value })} aria-label={a.skillPromptPh} />
        <textarea className={`${inputCls} min-h-16 text-xs`} placeholder={a.starterPh} value={form.starters} onChange={(e) => setForm({ ...form, starters: e.target.value })} aria-label={a.starterPh} />
        {err && <p className="text-xs text-coral font-semibold">{err}</p>}
        <button onClick={create} disabled={busy || !form.title.trim() || form.systemPrompt.trim().length < 10} className="btn-hard rounded-lg px-4 min-h-11 text-sm font-bold bg-primary text-primary-foreground inline-flex items-center gap-1.5 disabled:opacity-55">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Plus className="h-4 w-4" aria-hidden />}
          {d.common.save}
        </button>
      </div>
    </div>
  );
}

// ---------------- Usage tab ----------------

function UsageTab({ lang, reloadKey }: { lang: Lang; reloadKey: number }) {
  const a = t(lang).agent;
  const [usage, setUsage] = useState<UsageView[] | null>(null);
  const load = useCallback(() => {
    return apiGet<{ usage: UsageView[] }>("/api/ai/usage").then((res) => {
      if (res.ok) setUsage(res.data.usage);
    });
  }, []);
  useEffect(() => {
    load();
  }, [load, reloadKey]);
  if (usage === null) {
    return (
      <p className="text-xs text-muted-foreground inline-flex items-center gap-2">
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> {a.usageTab}…
      </p>
    );
  }
  if (usage.length === 0) return <p className="text-xs text-muted-foreground">{a.usageNone}</p>;
  return (
    <div className="space-y-2">
      {usage.map((u) => (
        <div key={u.providerId} className="rounded-lg border-2 border-ink bg-card px-3 py-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-code">
          <span className="font-sans font-semibold">{u.providerId}</span>
          <span>{u.calls} {a.usageCalls}</span>
          <span className="text-success">{u.okCalls} ✓</span>
          <span className="text-coral">{u.failCalls} ✗</span>
          <span>{u.tokens} {a.usageTokens}</span>
          <span className="ml-auto">{u.latencyAvgMs}ms {a.usageAvg}</span>
        </div>
      ))}
    </div>
  );
}

// ---------------- the sheet ----------------

export function ConnectionsSheet({
  open,
  onOpenChange,
  lang,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  lang: Lang;
}) {
  const d = t(lang);
  const a = d.agent;
  const [reloadKey, setReloadKey] = useState(0);
  const onReload = () => setReloadKey((k) => k + 1);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto p-4">
        <SheetHeader className="p-0 pb-2">
          <SheetTitle className="flex items-center gap-2 text-lg">
            <Plug className="h-5 w-5 text-primary" aria-hidden /> {a.connections}
          </SheetTitle>
          <SheetDescription className="text-left text-xs">
            {a.agentIntro}
          </SheetDescription>
        </SheetHeader>
        <Tabs defaultValue="providers" className="mt-2">
          <TabsList className="w-full flex flex-wrap h-auto gap-1">
            <TabsTrigger value="providers" className="text-xs gap-1">
              <Cpu className="h-3.5 w-3.5" aria-hidden /> {a.providersTab}
            </TabsTrigger>
            <TabsTrigger value="mcp" className="text-xs gap-1">
              <Bot className="h-3.5 w-3.5" aria-hidden /> MCP
            </TabsTrigger>
            <TabsTrigger value="connectors" className="text-xs gap-1">
              <Plug className="h-3.5 w-3.5" aria-hidden /> {a.connectorsTab}
            </TabsTrigger>
            <TabsTrigger value="skills" className="text-xs gap-1">
              <Sparkles className="h-3.5 w-3.5" aria-hidden /> {a.skillsTab}
            </TabsTrigger>
            <TabsTrigger value="usage" className="text-xs">
              {a.usageTab}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="providers" className="mt-3">
            <ProvidersTab lang={lang} reloadKey={reloadKey} onReload={onReload} />
          </TabsContent>
          <TabsContent value="mcp" className="mt-3">
            <McpTab lang={lang} reloadKey={reloadKey} onReload={onReload} />
          </TabsContent>
          <TabsContent value="connectors" className="mt-3">
            <ConnectorsTab lang={lang} reloadKey={reloadKey} onReload={onReload} />
          </TabsContent>
          <TabsContent value="skills" className="mt-3">
            <SkillsTab lang={lang} reloadKey={reloadKey} onReload={onReload} />
          </TabsContent>
          <TabsContent value="usage" className="mt-3">
            <UsageTab lang={lang} reloadKey={reloadKey} />
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}
