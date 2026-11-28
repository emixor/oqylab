// ============================================================
// Usage & limits (v2.2) — every provider call is logged to
// AiUsage; per-provider daily call/token quotas (set in AI
// Settings) are enforced by the fallback engine. Reads are
// cached briefly so the hot path stays cheap. Best-effort:
// usage logging must NEVER break a chat call.
// ============================================================

import { db } from "@/lib/db";
import type { AiUsageInfo } from "./types";

export interface UsageSnapshot {
  providerId: string;
  calls: number;
  okCalls: number;
  failCalls: number;
  tokens: number;
  latencyAvgMs: number;
  lastUsedAt: number | null;
}

interface CacheEntry {
  at: number;
  rows: Map<string, SnapshotRow>;
}

interface SnapshotRow {
  calls: number;
  okCalls: number;
  failCalls: number;
  tokens: number;
  latencySum: number;
  lastUsedAt: number | null;
}

const TTL_MS = 15_000;
const globalForUsage = globalThis as unknown as { __oqyUsageCache?: CacheEntry };

function cache(): CacheEntry {
  const g = globalForUsage;
  if (!g.__oqyUsageCache || Date.now() - g.__oqyUsageCache.at > TTL_MS) {
    g.__oqyUsageCache = { at: Date.now(), rows: new Map() };
  }
  return g.__oqyUsageCache;
}

export function invalidateUsageCache() {
  globalForUsage.__oqyUsageCache = undefined;
}

function dayStart(d = new Date()): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

/** Best-effort write of one call outcome. Never throws. */
export async function logUsage(input: {
  providerId: string;
  providerKind: string;
  feature: string;
  ok: boolean;
  latencyMs: number;
  usage?: AiUsageInfo;
  error?: string;
}): Promise<void> {
  try {
    await db.aiUsage.create({
      data: {
        providerId: input.providerId,
        providerKind: input.providerKind,
        feature: input.feature.slice(0, 40),
        ok: input.ok,
        latencyMs: Math.max(0, Math.round(input.latencyMs)),
        promptTokens: input.usage?.promptTokens ?? null,
        completionTokens: input.usage?.completionTokens ?? null,
        totalTokens: input.usage?.totalTokens ?? null,
        error: input.error ? input.error.slice(0, 200) : null,
      },
    });
    // keep the table bounded (rolling window cleanup, cheap)
    const cutoff = new Date(Date.now() - 30 * 24 * 3600 * 1000);
    await db.aiUsage.deleteMany({ where: { createdAt: { lt: cutoff } } }).catch(() => {});
    // a fresh write invalidates the cached aggregates (limits stay honest)
    invalidateUsageCache();
  } catch {
    /* usage logging is best-effort */
  }
}

/** Today's per-provider aggregates (cached 15s). */
export async function todayUsage(): Promise<Map<string, SnapshotRow>> {
  const c = cache();
  if (c.rows.size > 0) return c.rows;
  try {
    const since = dayStart();
    const rows = await db.aiUsage.groupBy({
      by: ["providerId"],
      where: { createdAt: { gte: since } },
      _count: { _all: true },
      _sum: {
        totalTokens: true,
        promptTokens: true,
        completionTokens: true,
      },
    });
    const map = new Map<string, SnapshotRow>();
    for (const r of rows) {
      map.set(r.providerId, {
        calls: r._count._all,
        okCalls: 0,
        failCalls: 0,
        tokens: r._sum.totalTokens ?? 0,
        latencySum: 0,
        lastUsedAt: null,
      });
    }
    // ok/fail split + latency need raw rows — one bounded query
    const detailed = await db.aiUsage.findMany({
      where: { createdAt: { gte: since } },
      select: { providerId: true, ok: true, latencyMs: true, createdAt: true },
      take: 20000,
    });
    for (const d of detailed) {
      const row =
        map.get(d.providerId) ??
        { calls: 0, okCalls: 0, failCalls: 0, tokens: 0, latencySum: 0, lastUsedAt: null };
      if (d.ok) row.okCalls += 1;
      else row.failCalls += 1;
      row.latencySum += d.latencyMs;
      row.lastUsedAt = Math.max(row.lastUsedAt ?? 0, d.createdAt.getTime());
      map.set(d.providerId, row);
    }
    c.rows = map;
    return map;
  } catch {
    return c.rows;
  }
}

/** Limit check used by the engine BEFORE dialing a provider. */
export async function isOverLimit(p: {
  id: string;
  dailyLimitCalls?: number | null;
  dailyLimitTokens?: number | null;
}): Promise<{ over: boolean; reason?: string }> {
  if (p.dailyLimitCalls == null && p.dailyLimitTokens == null) return { over: false };
  const snap = await todayUsage();
  const row = snap.get(p.id);
  const calls = row?.calls ?? 0;
  const tokens = row?.tokens ?? 0;
  if (p.dailyLimitCalls != null && calls >= p.dailyLimitCalls) {
    return { over: true, reason: `daily call limit reached (${calls}/${p.dailyLimitCalls})` };
  }
  if (p.dailyLimitTokens != null && tokens >= p.dailyLimitTokens) {
    return { over: true, reason: `daily token limit reached (${tokens}/${p.dailyLimitTokens})` };
  }
  return { over: false };
}

/** Public snapshot for the AI Settings panel. */
export async function usageSummary(): Promise<UsageSnapshot[]> {
  const snap = await todayUsage();
  const out: UsageSnapshot[] = [];
  for (const [providerId, row] of snap) {
    out.push({
      providerId,
      calls: row.calls,
      okCalls: row.okCalls,
      failCalls: row.failCalls,
      tokens: row.tokens,
      latencyAvgMs: row.calls ? Math.round(row.latencySum / row.calls) : 0,
      lastUsedAt: row.lastUsedAt,
    });
  }
  return out.sort((a, b) => b.calls - a.calls);
}
