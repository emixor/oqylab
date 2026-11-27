// ============================================================
// QR transport v2 (W8) — OL1. compact progress + OL2| multipart
// pako-deflated attempts with crc32, ≤800 bytes per code,
// auto-cycling parts + Screen Wake Lock on the student screen.
// OL1. — v1-compatible one-shot progress code (kept).
// OL2|part/total|<b64url deflated>|crc32 — v2 attempts payload.
// Each part is independently decodable (part header is plain text
// in the QR string, so a partial scan yields an actionable error).
// ============================================================

import { deflateRaw, inflateRaw } from "pako";
import type { Lang, Outcome, Skill, Trap } from "./schema";

// ---------- crc32 (table-based, self-contained) ----------

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++)
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

// ---------- base64url ----------

export function toB64Url(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  if (typeof btoa === "function") {
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  // Node fallback
  return Buffer.from(bytes)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export function fromB64Url(s: string): Uint8Array {
  const norm = s.replace(/-/g, "+").replace(/_/g, "/");
  const pad = norm + "=".repeat((4 - (norm.length % 4)) % 4);
  if (typeof atob === "function") {
    const bin = atob(pad);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  return new Uint8Array(Buffer.from(pad, "base64"));
}

// ---------- OL1. — compact progress (single QR) ----------

export interface Ol1Payload {
  tag: string; // identity code
  g: number; // grade
  th: [number, number, number]; // θ locate/interpret/evaluate (1 decimal)
  u: number; // units done
  p: number; // trace points total
  d: number; // date code (days since 2026-01-01)
  st: number; // streak days
}

export function dayCode(ts: number): number {
  return Math.max(
    0,
    Math.floor((ts - Date.UTC(2026, 0, 1)) / (24 * 3600 * 1000))
  );
}

export function encodeOl1(p: Ol1Payload): string {
  const json = JSON.stringify({
    t: p.tag,
    g: p.g,
    th: p.th.map((x) => Math.round(x * 10) / 10),
    u: p.u,
    p: p.p,
    d: p.d,
    st: p.st,
  });
  return "OL1." + toB64Url(new TextEncoder().encode(json));
}

export function decodeOl1(raw: string): Ol1Payload | null {
  try {
    if (!raw.startsWith("OL1.")) return null;
    const json = new TextDecoder().decode(fromB64Url(raw.slice(4)));
    const o = JSON.parse(json);
    return {
      tag: String(o.t ?? "?"),
      g: Number(o.g ?? 0),
      th: Array.isArray(o.th) ? o.th.map((x: unknown) => Number(x)) : [0, 0, 0],
      u: Number(o.u ?? 0),
      p: Number(o.p ?? 0),
      d: Number(o.d ?? 0),
      st: Number(o.st ?? 0),
    };
  } catch {
    return null;
  }
}

// ---------- OL2| — multipart deflated attempts ----------

export interface Ol2Payload {
  v: 2;
  tag: string;
  /** initials only (privacy rule: QR carries initials+tag, never the full name) */
  ini: string;
  grade: number;
  lang: Lang;
  attempts: Array<{
    id: string;
    textId: string;
    questionId: string;
    skill: Skill;
    level: number;
    score: number;
    hints: number;
    answer?: string;
    ts: number;
    outcome?: Outcome;
    evidenceOk?: number;
    reasonOk?: boolean;
    confidence?: number;
    firstTry?: boolean;
    withHelp?: boolean;
    diagnostic?: string;
    trap?: Trap;
  }>;
}

const MAX_QR_BYTES = 800;
const PREFIX_LEN = 16; // "OL2|" + "12/12|" + "|" + 8 hex crc ≈ overhead

export function encodeOl2Parts(p: Ol2Payload): string[] {
  const json = JSON.stringify(p);
  const deflated = deflateRaw(new TextEncoder().encode(json));
  const b64 = toB64Url(deflated);
  const crc = crc32(new TextEncoder().encode(json)).toString(16).padStart(8, "0");
  // chunk budget per part
  const budget = MAX_QR_BYTES - PREFIX_LEN - crc.length;
  const parts: string[] = [];
  for (let i = 0; i < b64.length; i += budget)
    parts.push(b64.slice(i, i + budget));
  const total = parts.length;
  return parts.map(
    (chunk, i) => `OL2|${i + 1}/${total}|${chunk}|${crc}`
  );
}

export interface Ol2PartInfo {
  part: number;
  total: number;
  data: string;
  crc: string;
}

export function parseOl2Part(raw: string): Ol2PartInfo | null {
  const m = raw.trim().match(/^OL2\|(\d+)\/(\d+)\|([A-Za-z0-9_-]+)\|([0-9a-fA-F]{8})$/);
  if (!m) return null;
  return {
    part: Number(m[1]),
    total: Number(m[2]),
    data: m[3],
    crc: m[4].toLowerCase(),
  };
}

export interface Ol2Assembly {
  ok: boolean;
  error?: "MISSING_PARTS" | "CRC_MISMATCH" | "BAD_DATA";
  payload?: Ol2Payload;
  have: Set<number>;
  total: number;
}

export function assembleOl2(
  parts: Ol2PartInfo[]
): Ol2Assembly {
  const total = parts[0]?.total ?? 0;
  const have = new Set(parts.map((p) => p.part));
  if (total <= 0 || have.size < total)
    return { ok: false, error: "MISSING_PARTS", have, total };
  const ordered = [...parts]
    .filter((p) => p.total === total)
    .sort((a, b) => a.part - b.part);
  const b64 = ordered.map((p) => p.data).join("");
  try {
    const bytes = inflateRaw(fromB64Url(b64));
    const json = new TextDecoder().decode(bytes);
    const crc = crc32(new TextEncoder().encode(json))
      .toString(16)
      .padStart(8, "0");
    if (crc !== ordered[0].crc)
      return { ok: false, error: "CRC_MISMATCH", have, total };
    const payload = JSON.parse(json) as Ol2Payload & { name?: string };
    // v2.0 compatibility: early payloads carried `name`; map to initials field
    if (!payload.ini && payload.name) payload.ini = payload.name;
    return { ok: true, payload, have, total };
  } catch {
    return { ok: false, error: "BAD_DATA", have, total };
  }
}
