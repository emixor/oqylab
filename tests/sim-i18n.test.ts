// ============================================================
// Simulation + i18n parity tests (W2/W13).
// ============================================================

import { describe, expect, test } from "bun:test";
import { runSimulation, POLICY_LABELS, type SimResult } from "../src/lib/oqylab/sim";
import { STRINGS, t, TRAP_NAMES } from "../src/lib/oqylab/i18n";
import { TRAP_CARDS } from "../src/lib/oqylab/traps";
import simData from "../src/data/sim.json";

describe("W2 — 500-student simulation harness", () => {
  test("four policies, deterministic, real engine", () => {
    const a = runSimulation();
    const b = runSimulation();
    expect(a.length).toBe(4);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b)); // LCG seed 42
    const policies = a.map((r) => r.policy);
    expect(policies).toContain("adaptive_evidence");
    expect(policies).toContain("adaptive_answer");
    expect(policies).toContain("fixed");
    expect(policies).toContain("random");
    for (const r of a) {
      expect(r.mae).toBeGreaterThanOrEqual(0);
      expect(r.masteredShare).toBeGreaterThanOrEqual(0);
      expect(r.masteredShare).toBeLessThanOrEqual(1);
      expect(Number.isFinite(r.bias)).toBe(true);
    }
  });

  test("evidence-aware adaptive beats answer-only (published claim)", () => {
    const res = runSimulation();
    const ev = res.find((r) => r.policy === "adaptive_evidence")!;
    const ans = res.find((r) => r.policy === "adaptive_answer")!;
    expect(ev.mae).toBeLessThan(ans.mae);
  });

  test("published sim.json matches a fresh run (recomputable numbers)", () => {
    const fresh = runSimulation();
    for (const r of fresh) {
      const published = simData.results.find((x) => x.policy === r.policy);
      expect(published).toBeDefined();
      expect(published!.mae).toBeCloseTo(r.mae, 10);
    }
  });

  test("policy labels are bilingual", () => {
    for (const key of Object.keys(POLICY_LABELS)) {
      expect(POLICY_LABELS[key as keyof typeof POLICY_LABELS].kk).toBeTruthy();
      expect(POLICY_LABELS[key as keyof typeof POLICY_LABELS].ru).toBeTruthy();
    }
  });
});

describe("i18n — kk/ru key parity (bilingual chrome)", () => {
  function keyTree(obj: Record<string, unknown>, prefix = ""): string[] {
    return Object.entries(obj).flatMap(([k, v]) => {
      const path = prefix ? `${prefix}.${k}` : k;
      return typeof v === "object" && v !== null
        ? keyTree(v as Record<string, unknown>, path)
        : [path];
    });
  }

  test("KK and RU expose the exact same key tree", () => {
    const kk = keyTree(STRINGS.kk as unknown as Record<string, unknown>).sort();
    const ru = keyTree(STRINGS.ru as unknown as Record<string, unknown>).sort();
    expect(kk).toEqual(ru);
  });

  test("no empty strings", () => {
    const flat = keyTree(STRINGS.kk as unknown as Record<string, unknown>);
    expect(flat.length).toBeGreaterThan(200);
    for (const v of flat) expect(v).toBeTruthy();
  });

  test("t() returns the full bundle per language", () => {
    expect(t("kk").appName).toBe("OqyLab");
    expect(t("ru").appName).toBe("OqyLab");
    expect(t("kk").reading.stampProved).toBe("ДӘЛЕЛДЕНДІ");
    expect(t("ru").reading.stampProved).toBe("ДОКАЗАНО");
  });

  test("6 bilingual trap names", () => {
    expect(Object.keys(TRAP_NAMES).length).toBe(6);
    for (const trap of Object.keys(TRAP_NAMES)) {
      expect(TRAP_NAMES[trap as keyof typeof TRAP_NAMES].kk).toBeTruthy();
      expect(TRAP_NAMES[trap as keyof typeof TRAP_NAMES].ru).toBeTruthy();
    }
  });

  test("trap-cards.json carries 6 cards with 1+3+3+3 lesson plans", () => {
    expect(TRAP_CARDS.length).toBe(6);
    for (const card of TRAP_CARDS) {
      expect(card.title.kk).toBeTruthy();
      expect(card.title.ru).toBeTruthy();
      expect(card.lessonPlan.kk.intro).toBeTruthy();
      expect(card.lessonPlan.kk.steps.length).toBe(3);
      expect(card.lessonPlan.ru.steps.length).toBe(3);
      expect(card.lessonPlan.kk.close).toBeTruthy();
      expect(card.tip.kk).toBeTruthy();
      expect(card.why.kk).toBeTruthy();
    }
  });
});
