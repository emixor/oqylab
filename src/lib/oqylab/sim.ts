// ============================================================
// Simulation harness (W2) — 500 synthetic students × 4 policies
// through the REAL engine (updateTheta), publishing MAE-after-40
// and mastered-share. Reference competitor rigor: Izden published
// MAE 0.035 (adaptive+evidence) vs 0.074 (answer-only).
// Numbers land in research/EVALS.md + data/sim.json (read by the
// Питч slide 9). Deterministic seed — recomputable by script.
// ============================================================

import { pCorrect, updateTheta } from "./engine";
import type { Outcome } from "./schema";

export type Policy = "adaptive_evidence" | "adaptive_answer" | "fixed" | "random";

export interface SimResult {
  policy: Policy;
  mae: number; // mean |θ̂ − θ_true| after 40 questions
  masteredShare: number; // share of students with θ̂ ≥ mastery level 5 after 40
  bias: number; // mean θ̂ − θ_true
}

interface SimStudent {
  trueTheta: number;
}

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function normal(rand: () => number, mean: number, sd: number): number {
  const u1 = Math.max(1e-9, rand());
  const u2 = rand();
  return mean + sd * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

// Student response model: true mastery probability + 25% option
// guessing when the student doesn't know (4 options). The evidence-first
// machine separates lucky guesses (never provable) from real reading —
// answer-only engines cannot.
function respond(
  rand: () => number,
  thetaTrue: number,
  level: number,
  evidenceMode: boolean
): { outcome: Outcome; evidenceProven: boolean } {
  const p = pCorrect(thetaTrue, level);
  const knows = rand() < p;
  const luckyGuess = !knows && rand() < 0.25; // 4 options → 25%
  if (knows) {
    // real reading: 80% proves evidence in the evidence-first machine
    const proven = evidenceMode ? rand() < 0.8 : false;
    return proven
      ? { outcome: "full", evidenceProven: true }
      : { outcome: "partial_guess", evidenceProven: false };
  }
  if (luckyGuess) {
    // correct answer without reading — provable only 5% of the time
    const proven = evidenceMode && rand() < 0.05;
    return proven
      ? { outcome: "full", evidenceProven: true }
      : { outcome: "partial_guess", evidenceProven: false };
  }
  // wrong answer; evidence sometimes still found
  if (evidenceMode && rand() < 0.15)
    return { outcome: "evidence_only", evidenceProven: true };
  return { outcome: "wrong", evidenceProven: false };
}

function pickLevel(
  rand: () => number,
  policy: Policy,
  thetaHat: number
): number {
  if (policy === "adaptive_evidence" || policy === "adaptive_answer")
    return Math.max(1, Math.min(6, Math.round(thetaHat + (rand() < 0.5 ? 0 : 1))));
  if (policy === "fixed") return 3;
  return 1 + Math.floor(rand() * 6);
}

export function runSimulation(students = 500, questions = 40, seed = 42): SimResult[] {
  const policies: Policy[] = [
    "adaptive_evidence",
    "adaptive_answer",
    "fixed",
    "random",
  ];
  const results: SimResult[] = [];

  for (const policy of policies) {
    const rand = lcg(seed + policy.length * 1000);
    let absErrSum = 0;
    let biasSum = 0;
    let mastered = 0;
    const cohort: SimStudent[] = [];
    for (let i = 0; i < students; i++)
      cohort.push({ trueTheta: Math.min(6, Math.max(1, normal(rand, 2.5, 1.1))) });

    for (const st of cohort) {
      let thetaHat = 2.5; // everyone starts at bank default
      for (let q = 0; q < questions; q++) {
        const level = pickLevel(rand, policy, thetaHat);
        let resp = respond(rand, st.trueTheta, level, policy === "adaptive_evidence");
        // Answer-only engines cannot see evidence: they credit every
        // correct answer fully (guesses included) and every wrong answer
        // as plain wrong — that is exactly the bias we demonstrate.
        if (policy !== "adaptive_evidence") {
          if (resp.outcome === "partial_guess")
            resp = { outcome: "full", evidenceProven: true };
          else if (resp.outcome === "evidence_only")
            resp = { outcome: "wrong", evidenceProven: false };
        }
        thetaHat = updateTheta(
          thetaHat,
          resp.outcome,
          level,
          0,
          resp.evidenceProven
        );
      }
      const err = thetaHat - st.trueTheta;
      absErrSum += Math.abs(err);
      biasSum += err;
      if (thetaHat >= 4.5) mastered++; // mastery threshold documented in MODEL.md
    }
    results.push({
      policy,
      mae: Math.round((absErrSum / students) * 1000) / 1000,
      masteredShare: Math.round((mastered / students) * 1000) / 1000,
      bias: Math.round((biasSum / students) * 1000) / 1000,
    });
  }
  return results;
}

export const POLICY_LABELS: Record<Policy, { kk: string; ru: string }> = {
  adaptive_evidence: {
    kk: "Адаптивті + дәлел (біздің)",
    ru: "Адаптивно + доказательство (наше)",
  },
  adaptive_answer: { kk: "Адаптивті, жауап қана", ru: "Адаптивно, только ответ" },
  fixed: { kk: "Бекітілген деңгей", ru: "Фиксированный уровень" },
  random: { kk: "Кездейсоқ", ru: "Случайно" },
};
