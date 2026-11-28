"use client";

// ============================================================
// Agent API helpers (client) — typed fetchers for the AI layer.
// Plain fetch + timeout + the app's {ok, data|error} envelope.
// ============================================================

export interface AgentTurnResult {
  reply: string;
  provider: string;
  model?: string;
  toolTrace: Array<{ name: string; ok: boolean; ms: number; summary?: string }>;
  actions: Array<Record<string, unknown>>;
  steps: number;
  protocol: string;
}

export async function apiPost<T>(
  url: string,
  body: unknown,
  timeoutMs = 90000
): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    const json = (await res.json()) as { ok?: boolean; data?: T; error?: string };
    if (json && json.ok === true && json.data !== undefined) {
      return { ok: true, data: json.data };
    }
    return { ok: false, error: json?.error ?? `HTTP_${res.status}` };
  } catch {
    return { ok: false, error: "NETWORK" };
  } finally {
    clearTimeout(timer);
  }
}

export async function apiGet<T>(
  url: string,
  timeoutMs = 20000
): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    const json = (await res.json()) as { ok?: boolean; data?: T; error?: string };
    if (json && json.ok === true && json.data !== undefined) {
      return { ok: true, data: json.data };
    }
    return { ok: false, error: json?.error ?? `HTTP_${res.status}` };
  } catch {
    return { ok: false, error: "NETWORK" };
  } finally {
    clearTimeout(timer);
  }
}

export async function apiDelete<T>(
  url: string,
  timeoutMs = 15000
): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { method: "DELETE", signal: ctrl.signal });
    const json = (await res.json()) as { ok?: boolean; data?: T; error?: string };
    if (json && json.ok === true && json.data !== undefined) {
      return { ok: true, data: json.data };
    }
    return { ok: false, error: json?.error ?? `HTTP_${res.status}` };
  } catch {
    return { ok: false, error: "NETWORK" };
  } finally {
    clearTimeout(timer);
  }
}
