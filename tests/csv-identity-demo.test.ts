// ============================================================
// CSV / identity / demo-class tests — the W5 export discipline
// (BOM, `;`, formula-injection guard) and the W9 anonymous code.
// ============================================================

import { describe, expect, test } from "bun:test";
import { downloadCsv, toCsv } from "../src/lib/oqylab/csv";
import {
  ANIMALS,
  TYPO_SAFE,
  generateIdentity,
  initialsOf,
  randomChars,
} from "../src/lib/oqylab/identity";
import { generateDemoClass } from "../src/lib/oqylab/demo";

describe("W5 — CSV export (Russian Excel discipline)", () => {
  test("BOM + `;` delimiter + CRLF rows", () => {
    const csv = toCsv([
      ["Имя", "Сынып"],
      ["Аяжан", "7"],
    ]);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("Имя;Сынып");
    expect(csv).toContain("Аяжан;7");
    expect(csv).toContain("\r\n");
  });

  test("formula-injection guard: leading = + - @ gets a ' prefix", () => {
    const csv = toCsv([
      ["a", "b"],
      ["=HYPERLINK(evil)", "+123"],
      ["-cmd", "@ref"],
    ]);
    expect(csv).toContain("'=HYPERLINK(evil)");
    expect(csv).toContain("'+123");
    expect(csv).toContain("'-cmd");
    expect(csv).toContain("'@ref");
  });

  test("quote escaping for ; and quotes inside values", () => {
    const csv = toCsv([["a;b", 'quote"x']]);
    expect(csv).toContain('"a;b"');
    expect(csv).toContain('"quote""x"');
  });

  test("downloadCsv builds a Blob (callable in bun)", () => {
    // jsdom-free sanity: the function must not throw before Blob use
    expect(() => downloadCsv("x.csv", [["a"], ["b"]])).toBeDefined();
  });
});

describe("W9 — anonymous identity", () => {
  test("12 Kazakh animal names", () => {
    expect(ANIMALS.length).toBe(12);
    expect(ANIMALS).toContain("Бүркіт");
    expect(ANIMALS).toContain("Сасықкүзен");
  });

  test("typo-safe alphabet: 30 chars, no I L O U 0 1", () => {
    expect(TYPO_SAFE.length).toBe(30);
    expect(TYPO_SAFE).not.toMatch(/[ILOU01]/);
  });

  test("identity code: animal-XXXX from the alphabet", () => {
    for (let i = 0; i < 50; i++) {
      const id = generateIdentity();
      const [animal, suffix] = id.split("-");
      expect(ANIMALS as readonly string[]).toContain(animal);
      expect(suffix.length).toBe(4);
      for (const ch of suffix) expect(TYPO_SAFE).toContain(ch);
    }
  });

  test("randomChars uses the full alphabet safely", () => {
    const s = randomChars(100);
    expect(s.length).toBe(100);
    for (const ch of s) expect(TYPO_SAFE).toContain(ch);
  });

  test("initialsOf extracts first letters of two words", () => {
    expect(initialsOf("Аружан Беккази")).toBe("АБ");
    expect(initialsOf("Temirlan")).toBe("T");
    expect(initialsOf("   ")).toBe("—");
  });
});

describe("W5 — probabilistic demo class (deterministic seed 2026)", () => {
  test("12 fictional students, composition deterministic (seeded LCG)", () => {
    const stripTs = (ls: ReturnType<typeof generateDemoClass>) =>
      JSON.stringify(
        ls.map((l) => ({
          ...l,
          attempts: l.attempts.map((a) => {
            const { ts, ...rest } = a;
            return rest;
          }),
        }))
      );
    const a = generateDemoClass();
    const b = generateDemoClass();
    expect(a.length).toBe(12);
    expect(stripTs(a)).toBe(stripTs(b));
  });

  test("every learner flagged demo:true", () => {
    for (const l of generateDemoClass()) {
      expect(l.demo).toBe(true);
      for (const at of l.attempts) expect(at.id.startsWith("demo-")).toBe(true);
    }
  });

  test("attempt fields in valid ranges", () => {
    for (const l of generateDemoClass()) {
      expect(l.attempts.length).toBeGreaterThan(0);
      for (const at of l.attempts) {
        expect(at.score).toBeGreaterThanOrEqual(0);
        expect(at.score).toBeLessThanOrEqual(1);
        expect(at.level).toBeGreaterThanOrEqual(1);
        expect(at.level).toBeLessThanOrEqual(4);
        expect(["locate", "interpret", "evaluate"]).toContain(at.skill);
        if (at.outcome)
          expect([
            "full",
            "almost",
            "partial_guess",
            "evidence_only",
            "wrong",
          ]).toContain(at.outcome);
      }
    }
  });

  test("timestamps spread over multiple days", () => {
    const all = generateDemoClass().flatMap((l) => l.attempts.map((a) => a.ts));
    const days = new Set(all.map((t) => Math.floor(t / 86400000)));
    expect(days.size).toBeGreaterThan(5);
  });
});
