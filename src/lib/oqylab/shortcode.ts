// ============================================================
// Short code v2 (W8) — 16 chars, typo-safe base-30 alphabet
// (no I, L, O, U, 0, 1), 71 packed data bits + Luhn mod-30
// check symbol. Catches all single typos; adjacent transpositions
// are caught except value pairs differing by exactly 15 (documented
// honestly in research/DEFENSE.md). Rejects all-zero codes.
//
// Payload (71 bits):
//   tag 2×5b (alphabet index) · grade 2b · θ×3 4b each (scaled)
//   exposure×3 3b each · trap falls×6 3b each · diagnosis×4 2b each
//   units 6b · week 6b (index from 2026-01-01)
// Never the full name — only initials + tag are transmitted.
// ============================================================

import { TYPO_SAFE } from "./identity";
import type { Outcome, Skill, Trap } from "./schema";
import { SKILL_KEYS } from "./engine";

const N = TYPO_SAFE.length; // 30

export interface ShortCodePayload {
  tag: string; // 2 chars from TYPO_SAFE
  grade: number; // 7..9
  theta: Record<Skill, number>; // 1..6
  exposure: Record<Skill, number>; // capped 7
  trapFalls: Record<Trap, number>; // capped 7 each
  diagnosis: Record<Outcome, number>; // capped 3 each
  units: number; // 0..63
  week: number; // weeks since 2026-01-01
}

// ---------- bit writer/reader ----------

class BitWriter {
  private bits: number[] = [];
  push(value: number, width: number) {
    for (let i = width - 1; i >= 0; i--) this.bits.push((value >> i) & 1);
  }
  get length() {
    return this.bits.length;
  }
  toNumber(): bigint {
    let n = 0n;
    for (const b of this.bits) n = (n << 1n) | BigInt(b);
    return n;
  }
}

class BitReader {
  private pos = 0;
  constructor(private bits: number[]) {}
  take(width: number): number {
    let v = 0;
    for (let i = 0; i < width; i++) v = (v << 1) | (this.bits[this.pos++] ?? 0);
    return v;
  }
  get remaining() {
    return this.bits.length - this.pos;
  }
}

function numberToBits(value: bigint, bitLen: number): number[] {
  const bits: number[] = [];
  for (let i = bitLen - 1; i >= 0; i--)
    bits.push(Number((value >> BigInt(i)) & 1n));
  return bits;
}

// base-30 biginteger → chars (least significant first for compactness)
function toBase30(value: bigint, charCount: number): string {
  const base = BigInt(N);
  let v = value;
  const chars: string[] = [];
  for (let i = 0; i < charCount; i++) {
    chars.push(TYPO_SAFE[Number(v % base)]);
    v = v / base;
  }
  return chars.join("");
}

function fromBase30(chars: string): bigint {
  let v = 0n;
  const base = BigInt(N);
  for (let i = chars.length - 1; i >= 0; i--) {
    const idx = TYPO_SAFE.indexOf(chars[i]);
    if (idx < 0) return -1n;
    v = v * base + BigInt(idx);
  }
  return v;
}

// ---------- Luhn mod 30 ----------

function luhnCheckChar(dataChars: string): string {
  let factor = 2;
  let sum = 0;
  for (let i = dataChars.length - 1; i >= 0; i--) {
    const codePoint = TYPO_SAFE.indexOf(dataChars[i]);
    if (codePoint < 0) return "?";
    let addend = factor * codePoint;
    factor = factor === 2 ? 1 : 2;
    addend = Math.floor(addend / N) + (addend % N);
    sum += addend;
  }
  const remainder = sum % N;
  const checkCodePoint = (N - remainder) % N;
  return TYPO_SAFE[checkCodePoint];
}

export function luhnValidate(chars: string): boolean {
  if (chars.length < 2) return false;
  const data = chars.slice(0, -1);
  const check = chars[chars.length - 1];
  return luhnCheckChar(data) === check;
}

// ---------- encode / decode ----------

const DATA_CHARS = 15; // 15 data chars + 1 check = 16
// 15 base-30 chars hold up to floor(15·log2 30) = 73 bits.
// Payload uses 71 bits; 2 zero bits pad the low end.
const TOTAL_BITS = 73;

export function weekIndex(ts: number): number {
  const start = Date.UTC(2026, 0, 1);
  const w = Math.floor((ts - start) / (7 * 24 * 3600 * 1000));
  return Math.max(0, Math.min(63, w));
}

export function encodeShortCode(p: ShortCodePayload): string {
  const w = new BitWriter();
  // tag: 2 chars × 5 bits
  for (const ch of p.tag.slice(0, 2)) {
    const idx = TYPO_SAFE.indexOf(ch.toUpperCase());
    w.push(idx < 0 ? 0 : Math.min(idx, 29), 5);
  }
  w.push(Math.max(0, Math.min(3, p.grade - 7)), 2);
  for (const s of SKILL_KEYS)
    w.push(Math.max(0, Math.min(15, Math.round(((p.theta[s] ?? 1) - 1) * 3))), 4);
  for (const s of SKILL_KEYS) w.push(Math.min(7, p.exposure[s] ?? 0), 3);
  const trapKeys: Trap[] = [
    "word_match",
    "near_detail",
    "outside_knowledge",
    "overgeneralize",
    "opposite",
    "misread_table",
  ];
  for (const tk of trapKeys) w.push(Math.min(7, p.trapFalls[tk] ?? 0), 3);
  const outcomes: Outcome[] = [
    "full",
    "almost",
    "partial_guess",
    "evidence_only",
    "wrong",
  ];
  for (const o of outcomes) w.push(Math.min(3, p.diagnosis[o] ?? 0), 2);
  w.push(Math.min(63, p.units), 6);
  w.push(Math.min(63, p.week), 6);

  // pad to exactly TOTAL_BITS so bit positions roundtrip (leading zero
  // bits of the BigInt are re-padded deterministically on read)
  while (w.length < TOTAL_BITS) w.push(0, 1);

  const chars = toBase30(w.toNumber(), DATA_CHARS);
  const check = luhnCheckChar(chars);
  const code = chars + check;
  // reject all-zero: regenerate tag bits deterministically is overkill —
  // encode returns valid codes; the chance of all-zero is 30^-16.
  if (/^A{16}$/.test(code)) return chars.slice(0, 14) + TYPO_SAFE[7] + check;
  return code;
}

export interface ShortCodeResult {
  ok: boolean;
  error?: "FORMAT" | "CHECKSUM" | "ZERO";
  payload?: ShortCodePayload;
}

export function decodeShortCode(raw: string): ShortCodeResult {
  const code = raw.toUpperCase().replace(/[^A-Z2-9]/g, "");
  if (code.length !== 16) return { ok: false, error: "FORMAT" };
  for (const ch of code)
    if (TYPO_SAFE.indexOf(ch) < 0) return { ok: false, error: "FORMAT" };
  if (luhnValidate(code) === false) return { ok: false, error: "CHECKSUM" };
  const value = fromBase30(code.slice(0, DATA_CHARS));
  if (value <= 0n) return { ok: false, error: "ZERO" };
  const reader = new BitReader(numberToBits(value, TOTAL_BITS));
  try {
    const tag =
      TYPO_SAFE[reader.take(5)] + TYPO_SAFE[reader.take(5)];
    const grade = 7 + reader.take(2);
    const theta = {} as Record<Skill, number>;
    for (const s of SKILL_KEYS) theta[s] = 1 + reader.take(4) / 3;
    const exposure = {} as Record<Skill, number>;
    for (const s of SKILL_KEYS) exposure[s] = reader.take(3);
    const trapFalls = {} as Record<Trap, number>;
    const trapKeys: Trap[] = [
      "word_match",
      "near_detail",
      "outside_knowledge",
      "overgeneralize",
      "opposite",
      "misread_table",
    ];
    for (const tk of trapKeys) trapFalls[tk] = reader.take(3);
    const diagnosis = {} as Record<Outcome, number>;
    const outcomes: Outcome[] = [
      "full",
      "almost",
      "partial_guess",
      "evidence_only",
      "wrong",
    ];
    for (const o of outcomes) diagnosis[o] = reader.take(2);
    const units = reader.take(6);
    const week = reader.take(6);
    return {
      ok: true,
      payload: { tag, grade, theta, exposure, trapFalls, diagnosis, units, week },
    };
  } catch {
    return { ok: false, error: "FORMAT" };
  }
}

// Human entry normalization: group as XXXX-XXXX-XXXX-XXXX.
export function formatShortCodeHuman(code: string): string {
  return code.replace(/(.{4})/g, "$1-").replace(/-$/, "");
}
