// ============================================================
// Anonymous identity (W9) — «Бүркіт-7K2Q».
// 12 Kazakh animal names × 5 chars from the typo-safe 30-char
// alphabet, via crypto.getRandomValues. The code travels in QR
// and short codes — never the full name.
// ============================================================

import type { Lang } from "./schema";

export const ANIMALS = [
  "Бүркіт",
  "Қасқыр",
  "Түлкі",
  "Аю",
  "Ирбис",
  "Ақбөкен",
  "Құлан",
  "Сілеусін",
  "Қарға",
  "Аққу",
  "Қараторғай",
  "Сасықкүзен",
] as const;

// Typo-safe latin alphabet: no I, L, O, U, 0, 1 (visually confusable).
export const TYPO_SAFE = "ABCDEFGHJKMNPQRSTVWXYZ23456789"; // 30 chars

export function randomChars(n: number): string {
  const out: string[] = [];
  const max = TYPO_SAFE.length; // 30
  const buf = new Uint32Array(n);
  const cryptoObj = typeof crypto !== "undefined" ? crypto : undefined;
  if (cryptoObj?.getRandomValues) {
    cryptoObj.getRandomValues(buf);
    for (let i = 0; i < n; i++) out.push(TYPO_SAFE[buf[i] % max]);
  } else {
    // Math.random fallback (non-crypto environment only)
    for (let i = 0; i < n; i++)
      out.push(TYPO_SAFE[Math.floor(Math.random() * max)]);
  }
  return out.join("");
}

export function generateIdentity(): string {
  const animal = ANIMALS[Math.floor(Math.random() * ANIMALS.length)];
  return `${animal}-${randomChars(4)}`;
}

// Grade from identity suffix used in short codes (2 bits).
export const GRADES = [7, 8, 9] as const;

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "—";
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

// Display label for a learner: name + identity code.
export function learnerLabel(name: string, identity: string, lang: Lang): string {
  const nm = name.trim();
  if (!nm) return identity;
  return `${nm} · ${identity}`;
}
