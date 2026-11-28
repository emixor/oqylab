// ============================================================
// Provider resolution & management (v2.2) — DB-backed provider
// rows merged with the built-in z.ai cloud default. The chain
// is ordered by priority; the z.ai default stays first unless
// the teacher re-prioritizes it. CRUD + local network discovery.
// ============================================================

import { db } from "@/lib/db";
import { catalogEntry, discoveryCandidates, PROVIDER_CATALOG } from "./catalog";
import { deobfuscateSecret } from "./secrets";
import type { ProviderConfig, ProviderStatus } from "./types";
import { probeProvider } from "./adapters";

export const BUILTIN_ZAI_ID = "builtin-zai";

function virtualZai(): ProviderConfig {
  return {
    id: BUILTIN_ZAI_ID,
    kind: "zai",
    name: "Z.AI Cloud",
    enabled: true,
    priority: 10,
    timeoutMs: 25000,
    supportsTools: false,
    builtin: true,
    notes: "Bundled credentials — no setup needed. Online brain #1.",
  };
}

interface ChainCache {
  at: number;
  chain: ProviderConfig[];
}
const globalForProviders = globalThis as unknown as { __oqyChainCache?: ChainCache };

export function invalidateChainCache() {
  globalForProviders.__oqyChainCache = undefined;
}

function parseStatus(raw: string | null | undefined): ProviderStatus | undefined {
  if (!raw) return undefined;
  try {
    return JSON.parse(raw) as ProviderStatus;
  } catch {
    return undefined;
  }
}

function rowToConfig(row: {
  id: string;
  kind: string;
  name: string;
  baseUrl: string | null;
  model: string | null;
  apiKeyEnc: string | null;
  enabled: boolean;
  priority: number;
  timeoutMs: number;
  dailyLimitCalls: number | null;
  dailyLimitTokens: number | null;
  supportsTools: boolean;
  notes: string | null;
  status: string | null;
}): ProviderConfig {
  return {
    id: row.id,
    kind: row.kind,
    name: row.name,
    baseUrl: row.baseUrl,
    model: row.model,
    apiKey: deobfuscateSecret(row.apiKeyEnc),
    enabled: row.enabled,
    priority: row.priority,
    timeoutMs: row.timeoutMs,
    dailyLimitCalls: row.dailyLimitCalls,
    dailyLimitTokens: row.dailyLimitTokens,
    supportsTools: row.supportsTools,
    notes: row.notes,
    status: parseStatus(row.status),
  };
}

/**
 * The fallback chain: DB rows sorted by priority, with the built-in
 * z.ai virtual provider inserted when no zai row exists (keeps the
 * original online behaviour unless explicitly disabled).
 */
export async function resolveChain(opts?: {
  includeDisabled?: boolean;
  refresh?: boolean;
}): Promise<ProviderConfig[]> {
  if (!opts?.refresh && globalForProviders.__oqyChainCache && Date.now() - globalForProviders.__oqyChainCache.at < 5000) {
    return globalForProviders.__oqyChainCache.chain;
  }
  let rows;
  try {
    rows = await db.aiProvider.findMany({ orderBy: { priority: "asc" } });
  } catch {
    rows = [];
  }
  const configs = rows.map(rowToConfig);
  const hasZai = configs.some((c) => c.kind === "zai");
  const chain: ProviderConfig[] = [];
  if (!hasZai) chain.push(virtualZai());
  for (const c of configs) {
    if (!opts?.includeDisabled && !c.enabled) continue;
    chain.push(c);
  }
  chain.sort((a, b) => a.priority - b.priority);
  const cache: ChainCache = { at: Date.now(), chain };
  globalForProviders.__oqyChainCache = cache;
  return chain;
}

// ---------------- CRUD (used by /api/ai/providers) ----------------

export interface ProviderInput {
  id?: string;
  kind: string;
  name?: string;
  baseUrl?: string;
  model?: string;
  apiKey?: string; // plaintext in, obfuscated at rest
  enabled?: boolean;
  priority?: number;
  timeoutMs?: number;
  dailyLimitCalls?: number | null;
  dailyLimitTokens?: number | null;
  supportsTools?: boolean;
  notes?: string;
}

export function validateProviderInput(input: ProviderInput): string | null {
  const entry = catalogEntry(input.kind);
  if (!entry) return "UNKNOWN_KIND";
  if (entry.wire !== "zai" && !input.baseUrl && !entry.defaultBaseUrl) {
    return "NO_BASE_URL";
  }
  if (input.baseUrl && !/^https?:\/\//i.test(input.baseUrl)) return "BAD_BASE_URL";
  if (input.name && input.name.length > 60) return "BAD_NAME";
  if (input.model && input.model.length > 200) return "BAD_MODEL";
  if (input.timeoutMs != null && (input.timeoutMs < 2000 || input.timeoutMs > 120000)) {
    return "BAD_TIMEOUT";
  }
  if (input.priority != null && (input.priority < 1 || input.priority > 1000)) {
    return "BAD_PRIORITY";
  }
  if (input.dailyLimitCalls != null && input.dailyLimitCalls < 0) return "BAD_LIMIT";
  if (input.dailyLimitTokens != null && input.dailyLimitTokens < 0) return "BAD_LIMIT";
  return null;
}

export async function upsertProvider(input: ProviderInput): Promise<ProviderConfig> {
  const entry = catalogEntry(input.kind)!;
  // obfuscate only when a new key is provided; keep old when omitted
  let apiKeyEnc: string | null | undefined = undefined;
  if (input.apiKey !== undefined) {
    const { obfuscateSecret } = await import("./secrets");
    apiKeyEnc = input.apiKey ? obfuscateSecret(input.apiKey) : null;
  }
  const data = {
    kind: input.kind,
    name: (input.name ?? entry.label).slice(0, 60),
    baseUrl: input.baseUrl ?? (entry.defaultBaseUrl ? entry.defaultBaseUrl : null),
    model: input.model ?? entry.defaultModel ?? null,
    enabled: input.enabled ?? true,
    priority: input.priority ?? (entry.group === "cloud" ? 50 : 100),
    timeoutMs: input.timeoutMs ?? 20000,
    dailyLimitCalls: input.dailyLimitCalls ?? null,
    dailyLimitTokens: input.dailyLimitTokens ?? null,
    supportsTools: input.supportsTools ?? entry.supportsToolsNative,
    notes: input.notes ?? null,
    ...(apiKeyEnc !== undefined ? { apiKeyEnc } : {}),
  };
  const row = input.id
    ? await db.aiProvider.update({ where: { id: input.id }, data })
    : await db.aiProvider.create({ data });
  invalidateChainCache();
  return rowToConfig(row);
}

export async function removeProvider(id: string): Promise<boolean> {
  if (id === BUILTIN_ZAI_ID) return false; // virtual row: disable instead
  const row = await db.aiProvider.findUnique({ where: { id } });
  if (!row) return false;
  await db.aiProvider.delete({ where: { id } });
  invalidateChainCache();
  return true;
}

export async function setProviderStatus(
  id: string,
  status: ProviderStatus
): Promise<void> {
  try {
    await db.aiProvider.update({
      where: { id },
      data: { status: JSON.stringify(status) },
    });
  } catch {
    /* virtual or missing rows just skip persistence */
  }
}

// ---------------- local discovery ----------------

export interface DiscoveredServer {
  kind: string;
  label: string;
  baseUrl: string;
  port: number;
  models: string[];
}

/** Probe well-known local ports for running LLM runtimes. */
export async function discoverLocalServers(): Promise<DiscoveredServer[]> {
  const found: DiscoveredServer[] = [];
  await Promise.all(
    discoveryCandidates().map(async ({ kind, port }) => {
      const entry = catalogEntry(kind)!;
      const base = entry.defaultBaseUrl!.replace(/:(\d+)/, `:${port}`);
      const probe = await probeProvider({
        id: `probe-${kind}-${port}`,
        kind,
        name: entry.label,
        baseUrl: base,
        enabled: true,
        priority: 999,
        timeoutMs: 2500,
        supportsTools: entry.supportsToolsNative,
      });
      if (probe.ok) {
        found.push({
          kind,
          label: entry.label,
          baseUrl: base,
          port,
          models: probe.models.slice(0, 50),
        });
      }
    })
  );
  // dedupe by baseUrl+kind
  const seen = new Set<string>();
  return found.filter((f) => {
    const key = `${f.kind}@${f.baseUrl}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** All catalog entries for the settings UI. */
export function catalogForClient() {
  return PROVIDER_CATALOG.map((c) => ({
    kind: c.kind,
    label: c.label,
    group: c.group,
    defaultBaseUrl: c.defaultBaseUrl ?? null,
    defaultModel: c.defaultModel ?? null,
    needsApiKey: c.needsApiKey ?? false,
    supportsToolsNative: c.supportsToolsNative,
    docs: c.docs,
    hint: c.hint,
  }));
}
