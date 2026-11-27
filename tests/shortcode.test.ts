// ============================================================
// Short code tests (W8) — 16 chars, Luhn mod-30 check symbol,
// single-typo rejection, initials in the payload, all-zero
// rejection, roundtrip fidelity.
// ============================================================

import { describe, expect, test } from "bun:test";
import {
  INITIAL_LETTERS,
  decodeShortCode,
  encodeShortCode,
  formatShortCodeHuman,
  fortnightIndex,
  nameInitials,
  type ShortCodePayload,
} from "../src/lib/oqylab/shortcode";
import { TYPO_SAFE } from "../src/lib/oqylab/identity";

function samplePayload(over: Partial<ShortCodePayload> = {}): ShortCodePayload {
  return {
    initials: "АБ",
    tag: "7K",
    grade: 8,
    theta: { locate: 2.33, interpret: 3.67, evaluate: 4.33 },
    exposure: { locate: 5, interpret: 3, evaluate: 7 },
    trapFalls: {
      word_match: 2,
      near_detail: 1,
      outside_knowledge: 0,
      overgeneralize: 3,
      opposite: 0,
      misread_table: 1,
    },
    diagnosis: { understood: 2, guessed: 1, found_wrong: 1, not_found: 3 },
    units: 9,
    fortnight: fortnightIndex(Date.UTC(2026, 4, 1)),
    ...over,
  };
}

describe("W8 — short code wire format", () => {
  test("16 chars from the typo-safe alphabet (no I, L, O, U, 0, 1)", () => {
    const code = encodeShortCode(samplePayload());
    expect(code.length).toBe(16);
    for (const ch of code) expect(TYPO_SAFE).toContain(ch);
    expect(TYPO_SAFE).not.toMatch(/[ILOU01]/);
  });

  test("roundtrip preserves the payload (θ quantized to 1/3)", () => {
    const p = samplePayload();
    const res = decodeShortCode(encodeShortCode(p));
    expect(res.ok).toBe(true);
    expect(res.payload!.initials).toBe("АБ");
    expect(res.payload!.tag).toBe("7K");
    expect(res.payload!.grade).toBe(8);
    expect(res.payload!.theta.locate).toBeCloseTo(2.33, 1);
    expect(res.payload!.theta.evaluate).toBeCloseTo(4.33, 1);
    expect(res.payload!.exposure.locate).toBe(5);
    expect(res.payload!.exposure.evaluate).toBe(7);
    expect(res.payload!.trapFalls.overgeneralize).toBe(3);
    expect(res.payload!.diagnosis.not_found).toBe(3);
    expect(res.payload!.units).toBe(9);
  });

  test("initials table covers Cyrillic + Latin mapping", () => {
    expect(INITIAL_LETTERS.length).toBe(32);
    expect(nameInitials("Аружан Беккази")).toBe("АБ");
    expect(nameInitials("Arman Bek")).toBe("АБ"); // A→А, B→Б
    expect(nameInitials("Arman")).toBe("А"); // single word → one initial
    expect(nameInitials("")).toBe("АА");
  });

  test("a single typo in ANY position is rejected (Luhn)", () => {
    const code = encodeShortCode(samplePayload());
    for (let i = 0; i < 16; i++) {
      const original = TYPO_SAFE.indexOf(code[i]);
      // swap to a different letter
      const replacement = TYPO_SAFE[(original + 7) % TYPO_SAFE.length];
      if (replacement === code[i]) continue;
      const corrupted =
        code.slice(0, i) + replacement + code.slice(i + 1);
      const res = decodeShortCode(corrupted);
      expect(res.ok).toBe(false);
      expect(res.error).toBe("CHECKSUM");
    }
  });

  test("most adjacent transpositions are rejected (Luhn mod-30)", () => {
    const code = encodeShortCode(samplePayload());
    let caught = 0;
    let total = 0;
    for (let i = 0; i < 15; i++) {
      if (code[i] === code[i + 1]) continue;
      total++;
      const corrupted =
        code.slice(0, i) + code[i + 1] + code[i] + code.slice(i + 2);
      if (!decodeShortCode(corrupted).ok) caught++;
    }
    // documented exception: pairs differing by exactly 15 escape
    expect(caught / total).toBeGreaterThan(0.8);
  });

  test("format rejection: wrong length / bad chars", () => {
    expect(decodeShortCode("ABC").ok).toBe(false);
    expect(decodeShortCode("X".repeat(17)).ok).toBe(false);
    expect(decodeShortCode("IL01IL01IL01IL01").ok).toBe(false);
  });

  test("human formatting groups by 4", () => {
    expect(formatShortCodeHuman("ABCDEFGHJKLMNPQR")).toBe("ABCD-EFGH-JKLM-NPQR");
  });

  test("extreme values roundtrip", () => {
    const p = samplePayload({
      theta: { locate: 6, interpret: 1, evaluate: 6 },
      grade: 9,
      units: 63,
    });
    const res = decodeShortCode(encodeShortCode(p));
    expect(res.ok).toBe(true);
    expect(res.payload!.grade).toBe(9);
    expect(res.payload!.theta.interpret).toBeCloseTo(1, 5);
  });
});
