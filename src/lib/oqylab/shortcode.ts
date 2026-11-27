// ============================================================
// Short code v2 (W8) — 16 chars, typo-safe base-30 alphabet
// (no I, L, O, U, 0, 1), 73 packed data bits + Luhn mod-30
// check symbol. Catches all single typos; adjacent transpositions
// are caught except value pairs differing by exactly 15 (documented
// honestly in research/DEFENSE.md). Rejects all-zero codes.
//
// Payload v2 (73 bits) — carries initials + tag, never the name:
//   initials 2×5b (32-letter Cyrillic+Latin table)
//   tag 2×5b (alphabet index) · grade 2b
//   θ×3 4b each (scaled ×3) · exposure×3 3b each
//   trap falls×6 2b each (cap 3) · 2×2 diagnosis×4 2b each (cap 3)
//   units 6b · fortnight 4b (index from 2026-01-01, 30 weeks)
// ============================================================

import { TYPO_SAFE } from "./identity";
import type { Skill, Trap } from "./schema";
import { SKILL_KEYS } from "./engine";

const N = TYPO_SAFE.length; // 30

// 32-letter table for initials (5 bits each): Kazakh + Russian +
// Latin-mappable initials. Latin letters map to their Cyrillic
// sound equivalent on encode.
export const INITIAL_LETTERS =
  "АӘБВГҒДЕЖЗИЙКҚЛМНҢОӨПРСТУҰҮФХЦЧШ"; // 32

const LATIN_TO_CYR: Record<string, string> = {
  A: "А", B: "Б", V: "В", W: "В", G: "Г", D: "Д", E: "Е",
  J: "Ж", Z: "З", I: "И", Y: "Й", K: "К", Q: "Қ", L: "Л",
  M: "М", N: "Н", P: "П", R: "Р", S: "С", T: "Т", U: "У",
  F: "Ф", H: "Х", C: "Ц", X: "Х",
};

function initialIndex(ch: string): number {
  const up = ch.toUpperCase();
  const cyr = LATIN_TO_CYR[up] ?? up;
  const i = INITIAL_LETTERS.indexOf(cyr);
  return i < 0 ? 0 : Math.min(i, 31);
}

function initialLetter(idx: number): string {
  return INITIAL_LETTERS[Math.max(0, Math.min(31, idx))] ?? "А";
}

/** Two initials of a display name, e.g. «Аружан Беккази» → «АБ». */
export function nameInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts
    .slice(0, 2)
    .map((p) => initialLetter(initialIndex(p[0] ?? "")))
    .join("") || "АА";
}

// 2×2 first-check diagnosis (W1): understood / guessed /
// found_wrong / not_found — compressed from the 5-outcome profile.
export type DiagnosisKey = "understood" | "guessed" | "found_wrong" | "not_found";
export const DIAGNOSIS_KEYS: DiagnosisKey[] = [
  "understood",
  "guessed",
  "found_wrong",
  "not_found",
];

export interface ShortCodePayload {
  initials: string; // 2 letters from INITIAL_LETTERS
  tag: string; // 2 chars from TYPO_SAFE
  grade: number; // 7..9
  theta: Record<Skill, number>; // 1..6
  exposure: Record<Skill, number>; // capped 7
  trapFalls: Record<Trap, number>; // capped 3 each
  diagnosis: Record<DiagnosisKey, number>; // capped 3 each
  units: number; // 0..63
  fortnight: number; // fortnights since 2026-01-01 (0..15)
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
// Payload v2 uses exactly 73 bits.
const TOTAL_BITS = 73;

export function fortnightIndex(ts: number): number {
  const start = Date.UTC(2026, 0, 1);
  const f = Math.floor((ts - start) / (14 * 24 * 3600 * 1000));
  return Math.max(0, Math.min(15, f));
}

export function encodeShortCode(p: ShortCodePayload): string {
  const w = new BitWriter();
  // initials: 2 chars × 5 bits (32-letter table)
  const ini = (p.initials || "АА").slice(0, 2).padEnd(2, "А");
  w.push(initialIndex(ini[0]), 5);
  w.push(initialIndex(ini[1]), 5);
  // tag: 2 chars × 5 bits (typo-safe alphabet)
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
  for (const tk of trapKeys) w.push(Math.min(3, p.trapFalls[tk] ?? 0), 2);
  for (const k of DIAGNOSIS_KEYS) w.push(Math.min(3, p.diagnosis[k] ?? 0), 2);
  w.push(Math.min(63, p.units), 6);
  w.push(Math.min(15, p.fortnight), 4);

  // exact TOTAL_BITS — deterministic zero-pad on the low end
  while (w.length < TOTAL_BITS) w.push(0, 1);

  const chars = toBase30(w.toNumber(), DATA_CHARS);
  const check = luhnCheckChar(chars);
  const code = chars + check;
  // reject all-zero: deterministic escape (chance is 30^-16 anyway)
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
    const initials =
      initialLetter(reader.take(5)) + initialLetter(reader.take(5));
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
    for (const tk of trapKeys) trapFalls[tk] = reader.take(2);
    const diagnosis = {} as Record<DiagnosisKey, number>;
    for (const k of DIAGNOSIS_KEYS) diagnosis[k] = reader.take(2);
    const units = reader.take(6);
    const fortnight = reader.take(4);
    return {
      ok: true,
      payload: {
        initials,
        tag,
        grade,
        theta,
        exposure,
        trapFalls,
        diagnosis,
        units,
        fortnight,
      },
    };
  } catch {
    return { ok: false, error: "FORMAT" };
  }
}

// Human entry normalization: group as XXXX-XXXX-XXXX-XXXX.
export function formatShortCodeHuman(code: string): string {
  return code.replace(/(.{4})/g, "$1-").replace(/-$/, "");
}
