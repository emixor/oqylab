// ============================================================
// Engine tests (W1/W2) — the θ model, evidence grading, numeric
// parsing, deterministic shuffle, anti-lazy guard.
// ============================================================

import { describe, expect, test } from "bun:test";
import {
  BKT_REFERENCE,
  OUTCOME_BASE,
  TRACE_POINTS,
  checkNumeric,
  clampTheta,
  fnv1a,
  gradeEvidence,
  hintDecay,
  isConfidentlyWrong,
  isLazySelection,
  maxEvidenceGroupSize,
  mulberry32,
  parseNumericAnswer,
  pCorrect,
  shuffleDeterministic,
  skillAggregates,
  trapFalls,
  tracePointsOf,
  updateTheta,
} from "../src/lib/oqylab/engine";

describe("W2 — probability model", () => {
  test("pCorrect is the 1PL IRT curve with a=1.3", () => {
    expect(pCorrect(1, 1)).toBeCloseTo(0.5, 10);
    expect(pCorrect(2, 1)).toBeGreaterThan(0.5);
    expect(pCorrect(1, 2)).toBeLessThan(0.5);
    // spec: P = 1/(1+e^(−1.3(θ−level)))
    expect(pCorrect(3.7, 2)).toBeCloseTo(1 / (1 + Math.exp(-1.3 * (3.7 - 2))), 12);
  });

  test("θ clamps to [1,6]", () => {
    expect(clampTheta(0.2)).toBe(1);
    expect(clampTheta(7.5)).toBe(6);
    expect(clampTheta(3.3)).toBe(3.3);
  });

  test("outcome base + trace points match the spec tables", () => {
    expect(OUTCOME_BASE).toEqual({
      full: 1,
      almost: 0.7,
      partial_guess: 0.3,
      evidence_only: 0.3,
      wrong: 0,
    });
    expect(TRACE_POINTS).toEqual({
      full: 3,
      almost: 2,
      partial_guess: 1,
      evidence_only: 1,
      wrong: 0,
    });
  });

  test("hint decay ladder 1 / 0.75 / 0.5 / 0.25", () => {
    expect(hintDecay(0)).toBe(1);
    expect(hintDecay(1)).toBe(0.75);
    expect(hintDecay(2)).toBe(0.5);
    expect(hintDecay(3)).toBe(0.25);
  });

  test("evidence-proven moves θ ~4× more than answer-only (gate 0.25)", () => {
    const θ = 2.5;
    const withEvidence = updateTheta(θ, "full", 3, 0, true);
    const answerOnly = updateTheta(θ, "full", 3, 0, false);
    // both positive, evidence roughly 4x the answer-only delta
    const d1 = withEvidence - θ;
    const d2 = answerOnly - θ;
    expect(d1).toBeGreaterThan(0);
    expect(d2).toBeGreaterThan(0);
    expect(d1 / d2).toBeCloseTo(4, 6);
  });

  test("wrong answers DECREASE θ (unbiased update, not the literal spec formula)", () => {
    const θ = 4;
    const next = updateTheta(θ, "wrong", 2, 0, false);
    expect(next).toBeLessThan(θ);
  });

  test("wrong answers fully decrease even without evidence (gate forced to 1 when effScore=0)", () => {
    const θ = 4;
    const next = updateTheta(θ, "wrong", 2, 0, false);
    const expected = clampTheta(θ + 0.55 * 1 * (0 - pCorrect(θ, 2)));
    expect(next).toBeCloseTo(expected, 12);
  });

  test("hints shrink the update (decay applied)", () => {
    const θ = 2;
    const noHint = updateTheta(θ, "full", 3, 0, true);
    const oneHint = updateTheta(θ, "full", 3, 1, true);
    expect(noHint).toBeGreaterThan(oneHint);
  });

  test("BKT reference params match research/MODEL.md", () => {
    expect(BKT_REFERENCE.p_init).toBeCloseTo(0.3, 6);
    expect(BKT_REFERENCE.p_learn).toBeCloseTo(0.12, 6);
    expect(BKT_REFERENCE.mastery).toBeCloseTo(0.85, 6);
    expect(BKT_REFERENCE.slip).toHaveLength(3);
    expect(BKT_REFERENCE.guess).toHaveLength(3);
  });
});

describe("W1 — evidence grading (exact set match)", () => {
  const accepted = [
    ["s2", "s3"],
    ["s4"],
  ];

  test("exact set → ok 2, verdict correct", () => {
    const g = gradeEvidence(["s3", "s2"], accepted); // order-insensitive
    expect(g.ok).toBe(2);
    expect(g.verdict).toBe("correct");
  });

  test("second accepted set works too", () => {
    expect(gradeEvidence(["s4"], accepted).ok).toBe(2);
  });

  test("subset → ok 1, verdict missing", () => {
    const g = gradeEvidence(["s2"], accepted);
    expect(g.ok).toBe(1);
    expect(g.verdict).toBe("missing");
  });

  test("superset → ok 1, verdict extra", () => {
    const g = gradeEvidence(["s4", "s9"], accepted);
    expect(g.ok).toBe(1);
    expect(g.verdict).toBe("extra");
  });

  test("disjoint selection → ok 0, verdict wrong", () => {
    const g = gradeEvidence(["s7", "s8"], accepted);
    expect(g.ok).toBe(0);
    expect(g.verdict).toBe("wrong");
  });

  test("empty selection → wrong", () => {
    expect(gradeEvidence([], accepted).ok).toBe(0);
  });

  test("duplicates in selection are deduped", () => {
    expect(gradeEvidence(["s4", "s4", "s4"], accepted).ok).toBe(2);
  });

  test("anti-lazy guard: > maxGroupSize+2 voids", () => {
    expect(maxEvidenceGroupSize(accepted)).toBe(2);
    expect(isLazySelection(["s1", "s2", "s3", "s4", "s5"], accepted)).toBe(true);
    expect(isLazySelection(["s2", "s3"], accepted)).toBe(false);
    expect(isLazySelection(["s1", "s2", "s3", "s4"], accepted)).toBe(false); // max 2 + 2 = 4 ok
  });
});

describe("W1 — numeric answers", () => {
  test("comma and dot both parse", () => {
    expect(parseNumericAnswer("3,75")).toBeCloseTo(3.75, 10);
    expect(parseNumericAnswer("3.75")).toBeCloseTo(3.75, 10);
    expect(parseNumericAnswer("-5")).toBe(-5);
    expect(parseNumericAnswer("  12 ")).toBe(12);
    expect(parseNumericAnswer("abc")).toBeNull();
  });

  test("tolerance respected", () => {
    expect(checkNumeric("7,5", 7.5, 0.1)).toBe(true);
    expect(checkNumeric("7.6", 7.5, 0.1)).toBe(true);
    expect(checkNumeric("7.7", 7.5, 0.1)).toBe(false);
    expect(checkNumeric("wrong", 7.5, 0.1)).toBe(false);
  });
});

describe("W3 — deterministic shuffle (FNV-1a → mulberry32 → Fisher-Yates)", () => {
  test("fnv1a is deterministic and differs by seed", () => {
    expect(fnv1a("pack/q1")).toBe(fnv1a("pack/q1"));
    expect(fnv1a("pack/q1")).not.toBe(fnv1a("pack/q2"));
  });

  test("mulberry32 sequence is reproducible", () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  test("same seed → same order (app/paper/blind-solver parity)", () => {
    const opts = [
      { id: "o1", text: "a" },
      { id: "o2", text: "b" },
      { id: "o3", text: "c" },
      { id: "o4", text: "d" },
    ];
    const s1 = shuffleDeterministic(opts, "pack/q1");
    const s2 = shuffleDeterministic(opts, "pack/q1");
    expect(s1.map((o) => o.id)).toEqual(s2.map((o) => o.id));
    // permutation: same items, same count
    expect(s1.map((o) => o.id).sort()).toEqual(["o1", "o2", "o3", "o4"]);
  });

  test("different seeds eventually produce different orders", () => {
    const opts = Array.from({ length: 8 }, (_, i) => ({ id: `o${i}` }));
    const orders = new Set(
      Array.from({ length: 12 }, (_, k) =>
        shuffleDeterministic(opts, `p/q${k}`).map((o) => o.id).join(",")
      )
    );
    expect(orders.size).toBeGreaterThan(1);
  });
});

describe("analytics helpers", () => {
  test("tracePointsOf: outcome minus hints, floored at 0", () => {
    expect(tracePointsOf("full", 0)).toBe(3);
    expect(tracePointsOf("full", 1)).toBe(2);
    expect(tracePointsOf("full", 5)).toBe(0);
    expect(tracePointsOf("wrong", 0)).toBe(0);
  });

  test("isConfidentlyWrong: confidence 3 + score 0", () => {
    expect(isConfidentlyWrong({ skill: "locate", score: 0, ts: 0, confidence: 3 })).toBe(true);
    expect(isConfidentlyWrong({ skill: "locate", score: 0, ts: 0, confidence: 2 })).toBe(false);
    expect(isConfidentlyWrong({ skill: "locate", score: 1, ts: 0, confidence: 3 })).toBe(false);
  });

  test("skillAggregates + trapFalls compute from attempts", () => {
    const attempts = [
      { skill: "locate" as const, score: 1, ts: 1 },
      { skill: "locate" as const, score: 0, ts: 2 },
      { skill: "interpret" as const, score: 0.5, ts: 3, trap: "word_match" as const },
    ];
    const agg = skillAggregates(attempts);
    expect(agg.length).toBe(3);
    const locate = agg.find((a) => a.skill === "locate")!;
    expect(locate.n).toBe(2);
    expect(locate.avg).toBeCloseTo(0.5, 10);
    const falls = trapFalls(attempts);
    expect(falls.word_match).toBe(1);
    expect(falls.opposite).toBe(0);
  });
});
