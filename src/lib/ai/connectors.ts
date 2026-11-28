// ============================================================
// Connectors (v2.2) — the agent's bridge to other services.
// Built-ins (no key needed): Wikipedia, Open-Meteo weather,
// dictionary, Open Library. Custom HTTP connectors (GET-only,
// server-side, optional bearer/header key) and OAuth 2.0
// connectors (generic authorization-code flow) are managed in
// the Connections panel and stored in the Connector table.
// ============================================================

import { db } from "@/lib/db";
import { deobfuscateSecret, obfuscateSecret } from "./secrets";
import type { AgentTool } from "./agent/tools";
import { htmlToText } from "./agent/tools";

const globalForConn = globalThis as unknown as {
  __oqyConnFetch?: typeof fetch;
  __oqyOauthStates?: Map<string, { connectorId: string; createdAt: number }>;
};

export function setConnectorFetchForTests(f: typeof fetch | undefined) {
  globalForConn.__oqyConnFetch = f;
}

function connFetch(): typeof fetch {
  return globalForConn.__oqyConnFetch ?? fetch;
}

// ---------------- built-in connector tools ----------------

const BUILTIN_CONNECTOR_TOOLS: AgentTool[] = [
  {
    source: "connector",
    schema: {
      type: "function",
      function: {
        name: "wikipedia_search",
        description:
          "Search Wikipedia (kk/ru/en) and return top articles with a summary snippet. No key needed.",
        parameters: {
          type: "object",
          properties: {
            query: { type: "string" },
            lang: { type: "string", enum: ["kk", "ru", "en"], description: "default: user language" },
          },
          required: ["query"],
        },
      },
    },
    run: async (args, ctx) => {
      const query = String(args.query ?? "").slice(0, 200);
      if (!query) return { ok: false, output: null, error: "NO_QUERY" };
      const lang = ["kk", "ru", "en"].includes(String(args.lang)) ? String(args.lang) : ctx.lang;
      try {
        const url =
          `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&format=json&origin=*` +
          `&srlimit=5&srsearch=${encodeURIComponent(query)}`;
        const res = await connFetch()(url, { signal: AbortSignal.timeout(10000) });
        const json = (await res.json()) as {
          query?: { search?: Array<{ title: string; snippet: string }> };
        };
        const results = (json.query?.search ?? []).map((r) => ({
          title: r.title,
          snippet: htmlToText(r.snippet, 300),
          url: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(r.title.replace(/ /g, "_"))}`,
        }));
        return { ok: true, output: { results } };
      } catch (e) {
        return { ok: false, output: null, error: `WIKI_FAILED: ${msg(e)}` };
      }
    },
  },
  {
    source: "connector",
    schema: {
      type: "function",
      function: {
        name: "weather_lookup",
        description: "Current weather for any place (Open-Meteo, no key).",
        parameters: {
          type: "object",
          properties: { place: { type: "string", description: "city or village name" } },
          required: ["place"],
        },
      },
    },
    run: async (args) => {
      const place = String(args.place ?? "").slice(0, 100);
      if (!place) return { ok: false, output: null, error: "NO_PLACE" };
      try {
        const geoRes = await connFetch()(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(place)}&count=1&language=kk`,
          { signal: AbortSignal.timeout(10000) }
        );
        const geo = (await geoRes.json()) as {
          results?: Array<{ latitude: number; longitude: number; name: string; country?: string }>;
        };
        const hit = geo.results?.[0];
        if (!hit) return { ok: false, output: null, error: "PLACE_NOT_FOUND" };
        const wxRes = await connFetch()(
          `https://api.open-meteo.com/v1/forecast?latitude=${hit.latitude}&longitude=${hit.longitude}` +
            `&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code`,
          { signal: AbortSignal.timeout(10000) }
        );
        const wx = (await wxRes.json()) as { current?: Record<string, number> };
        return {
          ok: true,
          output: {
            place: `${hit.name}${hit.country ? `, ${hit.country}` : ""}`,
            current: wx.current ?? {},
          },
        };
      } catch (e) {
        return { ok: false, output: null, error: `WEATHER_FAILED: ${msg(e)}` };
      }
    },
  },
  {
    source: "connector",
    schema: {
      type: "function",
      function: {
        name: "dictionary_lookup",
        description: "Look up an English word: meanings, phonetics, example.",
        parameters: {
          type: "object",
          properties: { word: { type: "string" } },
          required: ["word"],
        },
      },
    },
    run: async (args) => {
      const word = String(args.word ?? "").trim().slice(0, 60);
      if (!word || !/^[a-zA-Z-]+$/.test(word)) return { ok: false, output: null, error: "BAD_WORD" };
      try {
        const res = await connFetch()(
          `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word.toLowerCase())}`,
          { signal: AbortSignal.timeout(10000) }
        );
        if (!res.ok) return { ok: false, output: null, error: "WORD_NOT_FOUND" };
        const entries = (await res.json()) as Array<{
          phonetic?: string;
          meanings?: Array<{ partOfSpeech?: string; definitions?: Array<{ definition?: string; example?: string }> }>;
        }>;
        const first = entries[0];
        return {
          ok: true,
          output: {
            word,
            phonetic: first?.phonetic,
            meanings: (first?.meanings ?? []).slice(0, 4).map((m) => ({
              part: m.partOfSpeech,
              definition: m.definitions?.[0]?.definition,
              example: m.definitions?.[0]?.example,
            })),
          },
        };
      } catch (e) {
        return { ok: false, output: null, error: `DICT_FAILED: ${msg(e)}` };
      }
    },
  },
  {
    source: "connector",
    schema: {
      type: "function",
      function: {
        name: "openlibrary_search",
        description: "Find books (title/author) in Open Library. No key needed.",
        parameters: {
          type: "object",
          properties: { query: { type: "string" } },
          required: ["query"],
        },
      },
    },
    run: async (args) => {
      const query = String(args.query ?? "").slice(0, 200);
      if (!query) return { ok: false, output: null, error: "NO_QUERY" };
      try {
        const res = await connFetch()(
          `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=5`,
          { signal: AbortSignal.timeout(10000) }
        );
        const json = (await res.json()) as {
          docs?: Array<{ title: string; author_name?: string[]; first_publish_year?: number }>;
        };
        return {
          ok: true,
          output: {
            results: (json.docs ?? []).map((d) => ({
              title: d.title,
              author: d.author_name?.[0],
              year: d.first_publish_year,
            })),
          },
        };
      } catch (e) {
        return { ok: false, output: null, error: `LIB_FAILED: ${msg(e)}` };
      }
    },
  },
];

function msg(e: unknown): string {
  return e instanceof Error ? e.message.slice(0, 100) : "unknown";
}

// ---------------- DB custom + oauth connectors ----------------

export interface OauthConfig {
  authorizeUrl: string;
  tokenUrl: string;
  clientId: string;
  clientSecretEnc?: string | null;
  scopes?: string;
  redirectPath?: string; // default "/"
}

export interface OauthStatus {
  state: "disconnected" | "connected" | "expired" | "error";
  account?: string;
  expiresAt?: number;
  error?: string;
}

function slugName(name: string): string {
  return name.replace(/[^a-z0-9]+/gi, "_").toLowerCase().slice(0, 30);
}

/** All agent-ready connector tools: builtins + enabled DB rows. */
export async function connectorAgentTools(): Promise<AgentTool[]> {
  const tools = [...BUILTIN_CONNECTOR_TOOLS];
  let rows;
  try {
    rows = await db.connector.findMany({ where: { enabled: true } });
  } catch {
    return tools;
  }
  for (const row of rows) {
    const key = deobfuscateSecret(row.authKeyEnc);
    const name = slugName(row.name);
    if (row.kind === "oauth") {
      // OAuth connectors expose a simple "call the API with my token" tool.
      let status: OauthStatus | null = null;
      try {
        status = row.oauthStatusJson ? (JSON.parse(row.oauthStatusJson) as OauthStatus) : null;
      } catch {
        status = null;
      }
      if (!status || status.state !== "connected") continue;
      const token = deobfuscateSecret(
        (JSON.parse(row.oauthStatusJson ?? "{}") as { accessTokenEnc?: string }).accessTokenEnc ?? null
      );
      if (!token) continue;
      tools.push({
        source: "connector",
        schema: {
          type: "function",
          function: {
            name: `conn_${name}`,
            description: `[connector:${row.name}] GET an API path with the connected OAuth account. Base URL is preconfigured.`,
            parameters: {
              type: "object",
              properties: {
                path: { type: "string", description: "relative path, e.g. /user/repos" },
              },
            },
          },
        },
        run: async (args) => {
          return customConnectorCall(row.baseUrl ?? "", key ?? token ?? "", "bearer", String(args.path ?? "/"));
        },
      });
    } else if (row.kind === "custom" && row.baseUrl) {
      tools.push({
        source: "connector",
        schema: {
          type: "function",
          function: {
            name: `conn_${name}`,
            description: `[connector:${row.name}] GET a relative path on ${row.baseUrl} (server-side, read-only).`,
            parameters: {
              type: "object",
              properties: {
                path: { type: "string", description: "relative path + query, e.g. /v1/stats?limit=5" },
              },
            },
          },
        },
        run: async (args) =>
          customConnectorCall(row.baseUrl!, key ?? "", row.authType, String(args.path ?? "/")),
      });
    }
  }
  return tools;
}

async function customConnectorCall(
  baseUrl: string,
  key: string,
  authType: string,
  rawPath: string
): Promise<{ ok: boolean; output: unknown; error?: string }> {
  try {
    const base = baseUrl.replace(/\/+$/, "");
    let path = rawPath.trim();
    // only relative paths allowed — absolute URLs and protocol-relative
    // URLs are rejected before any resolution happens (no SSRF surface)
    if (/^[a-z][a-z0-9+.-]*:\/\//i.test(path) || path.startsWith("//")) {
      return { ok: false, output: null, error: "PATH_OUT_OF_SCOPE" };
    }
    if (!path.startsWith("/")) path = "/" + path;
    const url = new URL(path, base);
    if (url.origin !== new URL(base).origin) return { ok: false, output: null, error: "PATH_OUT_OF_SCOPE" };
    const headers: Record<string, string> = { Accept: "application/json" };
    if (key && authType === "bearer") headers["Authorization"] = `Bearer ${key}`;
    if (key && authType === "header") headers["X-Api-Key"] = key;
    const res = await connFetch()(url.toString(), {
      headers,
      signal: AbortSignal.timeout(15000),
    });
    const text = (await res.text()).slice(0, 8000);
    if (!res.ok) return { ok: false, output: null, error: `HTTP_${res.status}` };
    try {
      return { ok: true, output: JSON.parse(text) };
    } catch {
      return { ok: true, output: htmlToText(text, 4000) };
    }
  } catch (e) {
    return { ok: false, output: null, error: `CONNECTOR_FAILED: ${msg(e)}` };
  }
}

// ---------------- OAuth 2.0 helpers ----------------

function oauthStates(): Map<string, { connectorId: string; createdAt: number }> {
  if (!globalForConn.__oqyOauthStates) {
    globalForConn.__oqyOauthStates = new Map();
  }
  return globalForConn.__oqyOauthStates;
}

/** Presets offered in the UI (user brings clientId/secret). */
export const OAUTH_PRESETS: Array<{
  id: string;
  label: string;
  authorizeUrl: string;
  tokenUrl: string;
  scopes: string;
  baseUrl: string;
  docs: string;
}> = [
  {
    id: "github",
    label: "GitHub",
    authorizeUrl: "https://github.com/login/oauth/authorize",
    tokenUrl: "https://github.com/login/oauth/access_token",
    scopes: "read:user",
    baseUrl: "https://api.github.com",
    docs: "https://github.com/settings/developers",
  },
  {
    id: "generic",
    label: "Generic OAuth 2.0",
    authorizeUrl: "",
    tokenUrl: "",
    scopes: "",
    baseUrl: "",
    docs: "Any provider with the authorization-code flow",
  },
];

export async function buildAuthorizeUrl(
  connectorId: string,
  origin: string
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const row = await db.connector.findUnique({ where: { id: connectorId } });
  if (!row) return { ok: false, error: "NOT_FOUND" };
  let cfg: OauthConfig | null = null;
  try {
    cfg = row.oauthConfigJson ? (JSON.parse(row.oauthConfigJson) as OauthConfig) : null;
  } catch {
    cfg = null;
  }
  if (!cfg?.authorizeUrl || !cfg.clientId) return { ok: false, error: "OAUTH_NOT_CONFIGURED" };
  const state = `st-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
  oauthStates().set(state, { connectorId, createdAt: Date.now() });
  // prune states older than 10 minutes
  const cutoff = Date.now() - 600000;
  for (const [k, v] of oauthStates()) if (v.createdAt < cutoff) oauthStates().delete(k);
  const u = new URL(cfg.authorizeUrl);
  u.searchParams.set("client_id", cfg.clientId);
  u.searchParams.set("response_type", "code");
  u.searchParams.set("redirect_uri", `${origin}/`);
  if (cfg.scopes) u.searchParams.set("scope", cfg.scopes);
  u.searchParams.set("state", state);
  return { ok: true, url: u.toString() };
}

export async function exchangeOauthCode(
  state: string,
  code: string,
  origin: string
): Promise<{ ok: true; account?: string } | { ok: false; error: string }> {
  const entry = oauthStates().get(state);
  if (!entry) return { ok: false, error: "BAD_STATE" };
  oauthStates().delete(state);
  const row = await db.connector.findUnique({ where: { id: entry.connectorId } });
  if (!row) return { ok: false, error: "NOT_FOUND" };
  let cfg: OauthConfig | null = null;
  try {
    cfg = row.oauthConfigJson ? (JSON.parse(row.oauthConfigJson) as OauthConfig) : null;
  } catch {
    cfg = null;
  }
  if (!cfg?.tokenUrl) return { ok: false, error: "OAUTH_NOT_CONFIGURED" };
  const secret = deobfuscateSecret(cfg.clientSecretEnc ?? null) ?? "";
  try {
    const res = await connFetch()(cfg.tokenUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
      body: new URLSearchParams({
        client_id: cfg.clientId,
        ...(secret ? { client_secret: secret } : {}),
        code,
        grant_type: "authorization_code",
        redirect_uri: `${origin}/`,
      }).toString(),
      signal: AbortSignal.timeout(15000),
    });
    const json = (await res.json()) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
      error?: string;
    };
    if (!json.access_token) return { ok: false, error: json.error ?? "NO_TOKEN" };
    const status: OauthStatus & { accessTokenEnc?: string; refreshTokenEnc?: string } = {
      state: "connected",
      expiresAt: json.expires_in ? Date.now() + json.expires_in * 1000 : undefined,
    };
    const store: OauthStatus & { accessTokenEnc?: string; refreshTokenEnc?: string } = {
      ...status,
      accessTokenEnc: obfuscateSecret(json.access_token),
      refreshTokenEnc: json.refresh_token ? obfuscateSecret(json.refresh_token) : undefined,
    };
    await db.connector.update({
      where: { id: row.id },
      data: { oauthStatusJson: JSON.stringify(store) },
    });
    return { ok: true };
  } catch (e) {
    return { ok: false, error: `EXCHANGE_FAILED: ${msg(e)}` };
  }
}
