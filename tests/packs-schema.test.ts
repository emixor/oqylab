// ============================================================
// Schema + pack bank tests (W3) — the zod referential-integrity
// gate, bank composition, deterministic option order parity.
// ============================================================

import { describe, expect, test } from "bun:test";
import {
  packWithRefs,
  type Pack,
  type Question,
} from "../src/lib/oqylab/schema";
import {
  ALL_RAW_PACKS,
  DIAGNOSTIC_AFTER,
  DIAGNOSTIC_BEFORE,
  EXPECTED_PACK_COUNT,
  PACKS,
  REGULAR_PACKS,
  packById,
  recommendPack,
} from "../src/data/packs";
import { shuffleDeterministic } from "../src/lib/oqylab/engine";
import { TRAP_CARDS, trapCard } from "../src/lib/oqylab/traps";

describe("W3 — zod referential-integrity gate", () => {
  const valid = PACKS[0];

  test("every seed pack passes the shared schema", () => {
    expect(PACKS.length).toBe(EXPECTED_PACK_COUNT);
    expect(PACKS.length).toBeGreaterThanOrEqual(14);
  });

  test("broken pack: evidence id does not exist → rejected", () => {
    const broken = JSON.parse(JSON.stringify(valid)) as Pack;
    broken.questions[0].acceptedEvidenceSets = [["s999"]];
    expect(packWithRefs.safeParse(broken).success).toBe(false);
  });

  test("broken pack: two correct options → rejected", () => {
    const broken = JSON.parse(JSON.stringify(valid)) as Pack;
    const q = broken.questions.find((x) => x.kind === "choice")!;
    const first = q.options![0].id;
    q.correct = q.options!.find((o) => o.id !== q.correct && o.id !== first)!.id;
    // two options flagged correct is impossible in the schema (correct is
    // a single id), so instead: correct id NOT in options → rejected
    q.correct = "o-missing";
    expect(packWithRefs.safeParse(broken).success).toBe(false);
  });

  test("broken pack: only 2 hints → rejected (exactly 3 required)", () => {
    const broken = JSON.parse(JSON.stringify(valid)) as Pack;
    broken.questions[0].hints = broken.questions[0].hints.slice(0, 2) as never;
    expect(packWithRefs.safeParse(broken).success).toBe(false);
  });

  test("broken pack: reason references a missing option → rejected", () => {
    const broken = JSON.parse(JSON.stringify(valid)) as Pack;
    const withReason = broken.questions.find((x) => x.reason);
    if (withReason) {
      withReason.reason!.correct = "r-missing";
      expect(packWithRefs.safeParse(broken).success).toBe(false);
    }
  });
});

describe("W3 — bank composition (master prompt targets)", () => {
  test("≥12 regular texts + 2 diagnostic parallel forms", () => {
    expect(REGULAR_PACKS.length).toBeGreaterThanOrEqual(12);
    expect(DIAGNOSTIC_BEFORE?.diagnostic).toBe("before");
    expect(DIAGNOSTIC_AFTER?.diagnostic).toBe("after");
    expect(REGULAR_PACKS.every((p) => !p.diagnostic)).toBe(true);
  });

  test("≥4 packs with table/list/chart blocks", () => {
    const formatPacks = PACKS.filter((p) =>
      p.blocks.some((b) => b.type === "table" || b.type === "list" || b.type === "chart")
    );
    expect(formatPacks.length).toBeGreaterThanOrEqual(4);
    expect(formatPacks.some((p) => p.blocks.some((b) => b.type === "table"))).toBe(true);
    expect(formatPacks.some((p) => p.blocks.some((b) => b.type === "chart"))).toBe(true);
  });

  test("≥2 packs with check-kind (AI statement verification)", () => {
    const checkPacks = PACKS.filter((p) =>
      p.questions.some((q) => q.kind === "check")
    );
    expect(checkPacks.length).toBeGreaterThanOrEqual(2);
    // every check question carries the ЖИ/ИИ claim text
    for (const p of checkPacks)
      for (const q of p.questions.filter((x) => x.kind === "check"))
        expect(q.aiClaim?.kk).toBeTruthy();
  });

  test("numeric questions with tolerance + commonWrong exist", () => {
    const numeric = PACKS.flatMap((p) =>
      p.questions.filter((q) => q.kind === "numeric")
    );
    expect(numeric.length).toBeGreaterThan(0);
    for (const q of numeric) {
      expect(q.numeric).toBeDefined();
      expect(q.numeric!.tolerance).toBeGreaterThanOrEqual(0);
    }
    expect(
      numeric.some((q) => (q.numeric!.commonWrong ?? []).length > 0)
    ).toBe(true);
  });

  test("every distractor is trap-tagged with a bilingual why", () => {
    for (const p of PACKS)
      for (const q of p.questions)
        for (const o of q.options ?? []) {
          if (o.id === q.correct) continue;
          expect(o.trap).toBeTruthy();
          expect(o.why?.kk).toBeTruthy();
          expect(o.why?.ru).toBeTruthy();
        }
  });

  test("Kazakhstan theming (Aral, Baikonur, Golden Man, saiga)", () => {
    const ids = PACKS.map((p) => p.id).join(",");
    expect(ids).toContain("aral");
    expect(ids).toContain("baikonur");
    expect(ids).toContain("golden");
    expect(ids).toContain("saiga");
  });

  test("kk-first bilingual content everywhere", () => {
    for (const p of PACKS) {
      expect(p.title.kk).toBeTruthy();
      expect(p.title.ru).toBeTruthy();
      for (const q of p.questions) {
        expect(q.prompt.kk).toBeTruthy();
        expect(q.prompt.ru).toBeTruthy();
      }
    }
  });

  test("packById + recommendPack (weakest-skill selection)", () => {
    expect(packById("aral-sea")).toBeDefined();
    expect(packById("no-such-pack")).toBeUndefined();
    const rec = recommendPack("locate", new Set());
    expect(rec).not.toBeNull();
    expect(rec!.pack.questions.some((q) => q.skill === "locate")).toBe(true);
    // done units are excluded
    const all = new Set(REGULAR_PACKS.map((p) => p.id));
    expect(recommendPack("locate", all)).toBeNull();
  });
});

describe("W3 — deterministic order parity (app = paper = blind solver)", () => {
  test("shuffleDeterministic over each pack's options is stable", () => {
    for (const p of PACKS)
      for (const q of p.questions.filter((x) => x.options) as Question[]) {
        const a = shuffleDeterministic(q.options!, `${p.id}/${q.id}`);
        const b = shuffleDeterministic(q.options!, `${p.id}/${q.id}`);
        expect(a).toEqual(b);
      }
  });
});

describe("W3 — trap cards (10-min lesson plan 1+3+3+3)", () => {
  test("six traps with bilingual cards", () => {
    expect(TRAP_CARDS.length).toBe(6);
    for (const card of TRAP_CARDS) {
      expect(card.title.kk).toBeTruthy();
      expect(card.title.ru).toBeTruthy();
      expect(card.why.kk).toBeTruthy();
      expect(card.tip.kk).toBeTruthy();
      // 1 min intro + 3 steps × 3 min + close = 10 minutes
      expect(card.lessonPlan.kk.intro).toMatch(/1\s*мин/i);
      expect(card.lessonPlan.kk.steps.length).toBe(3);
      expect(card.lessonPlan.kk.steps.every((s) => /3\s*мин/i.test(s))).toBe(true);
      expect(card.lessonPlan.ru.steps.length).toBe(3);
      expect(card.lessonPlan.kk.close).toBeTruthy();
    }
    // the taxonomy covers all six trap keys
    const taxonomy = ["word_match", "near_detail", "outside_knowledge", "overgeneralize", "opposite", "misread_table"];
    for (const trap of taxonomy) expect(trapCard(trap)).toBeDefined();
  });
});
