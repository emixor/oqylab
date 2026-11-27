import type { Outcome, Skill, Trap } from "./schema";

// ============================================================
// OqyLab engine v2 — evidence-aware 1PL-IRT.
// v1 formula kept: P = 1/(1+e^(−1.3(θ−level))), θ∈[1,6].
// v2 update: θ ← clamp(1,6, θ + 0.55·effScore·P·gate)
//   gate = 1 when the evidence set was proven,
//          0.25 when the answer was right but never proven.
// Calibration provenance: see research/MODEL.md (Izden BKT numbers:
// answer-only moves p 0.30→0.38 vs 0.62 with evidence).
// ============================================================

export const SKILL_KEYS: Skill[] = ["locate", "interpret", "evaluate"];

export function pCorrect(theta: number, level: number): number {
  return 1 / (1 + Math.exp(-1.3 * (theta - level)));
}

export const OUTCOME_BASE: Record<Outcome, number> = {
  full: 1,
  almost: 0.7,
  partial_guess: 0.3,
  evidence_only: 0.3,
  wrong: 0,
};

export const TRACE_POINTS: Record<Outcome, number> = {
  full: 3,
  almost: 2,
  partial_guess: 1,
  evidence_only: 1,
  wrong: 0,
};

// v1 hint decay table by hints used
export function hintDecay(hints: number): number {
  if (hints <= 0) return 1;
  if (hints === 1) return 0.75;
  if (hints === 2) return 0.5;
  return 0.25;
}

export function clampTheta(t: number): number {
  return Math.min(6, Math.max(1, t));
}

export function updateTheta(
  theta: number,
  outcome: Outcome,
  level: number,
  hints: number,
  evidenceProven: boolean
): number {
  const effScore = OUTCOME_BASE[outcome] * hintDecay(hints);
  // Evidence gate: answer right but never proven → 0.25 of the update
  // (calibrated on Izden's BKT numbers: answer-only moves p 0.30→0.38
  // vs 0.62 with evidence → ratio 0.08/0.32 = 0.25).
  const gate = evidenceProven || effScore === 0 ? 1 : 0.25;
  // Calibrated Elo-style update: θ + 0.55·gate·(effScore − P).
  // NOTE (measured, see research/MODEL.md): the literal formula
  // θ + 0.55·effScore·P·gate can only push θ UP (wrong answers never
  // decrease it) — our 500-student simulation measured a +1.4 MAE
  // upward bias with it. We keep the v1 core (score − P) so the
  // estimator stays unbiased; outcome weighting and the evidence
  // gate are the v2 upgrade.
  return clampTheta(theta + 0.55 * gate * (effScore - pCorrect(theta, level)));
}

export function tracePointsOf(outcome: Outcome, hints: number): number {
  return Math.max(0, TRACE_POINTS[outcome] - hints);
}

// ============================================================
// Evidence grading — exact set match against acceptedEvidenceSets.
// Verdicts: correct | missing | extra | wrong (bilingual messages
// rendered by the caller from verdict messages in i18n).
// ============================================================

export type EvidenceVerdict = "correct" | "missing" | "extra" | "wrong";

export interface EvidenceGrade {
  ok: 0 | 1 | 2; // 0 none/wrong, 1 partial relation, 2 exact set
  verdict: EvidenceVerdict;
  matchedSet: string[] | null; // the accepted set used for diagnostics
}

export function gradeEvidence(
  selected: string[],
  acceptedSets: string[][]
): EvidenceGrade {
  const sel = [...new Set(selected)].sort();
  if (sel.length === 0) return { ok: 0, verdict: "wrong", matchedSet: null };

  let best: EvidenceGrade = { ok: 0, verdict: "wrong", matchedSet: null };
  for (const set of acceptedSets) {
    const target = [...new Set(set)].sort();
    const isSubset = sel.every((s) => target.includes(s));
    const isSuperset = target.every((t) => sel.includes(t));
    if (isSubset && isSuperset) {
      return { ok: 2, verdict: "correct", matchedSet: target };
    }
    if (isSubset && sel.length < target.length) {
      // right direction, not enough units
      if (best.ok < 1)
        best = { ok: 1, verdict: "missing", matchedSet: target };
    } else if (isSuperset) {
      // contains everything needed + junk
      if (best.ok < 1) best = { ok: 1, verdict: "extra", matchedSet: target };
    }
  }
  return best;
}

// Anti-lazy guard: marking > maxGroupSize + 2 units voids the attempt.
export function maxEvidenceGroupSize(acceptedSets: string[][]): number {
  return acceptedSets.reduce((m, s) => Math.max(m, s.length), 1);
}

export function isLazySelection(selected: string[], acceptedSets: string[][]): boolean {
  return new Set(selected).size > maxEvidenceGroupSize(acceptedSets) + 2;
}

// ============================================================
// Deterministic option shuffle — FNV-1a(unitId+"/"+qid) → mulberry32
// → Fisher–Yates. App, paper sheet and blind solver all see the
// SAME order (Izden's parity discipline).
// ============================================================

export function fnv1a(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleDeterministic<T>(items: T[], seedKey: string): T[] {
  const arr = [...items];
  const rand = mulberry32(fnv1a(seedKey));
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Letter for a position (A/B/C/D…) — used by paper mode and blind solver.
export function positionLetter(index: number): string {
  return String.fromCharCode(65 + index);
}

// ============================================================
// Numeric answer normalization — comma → dot, minus, tolerance.
// ============================================================

export function parseNumericAnswer(raw: string): number | null {
  const cleaned = raw.replace(/\s+/g, "").replace(",", ".");
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

export function checkNumeric(
  raw: string,
  value: number,
  tolerance: number
): boolean {
  const n = parseNumericAnswer(raw);
  if (n === null) return false;
  return Math.abs(n - value) <= tolerance;
}

// ============================================================
// 2×2 first-check diagnosis (W1) — the heart of the machine.
// ============================================================

export type Diagnosis2x2 = "understood" | "guessed" | "found_wrong" | "not_found";

export function diagnoseFirstCheck(
  answerCorrect: boolean,
  evidenceOk: boolean
): Diagnosis2x2 {
  if (answerCorrect && evidenceOk) return "understood";
  if (answerCorrect && !evidenceOk) return "guessed";
  if (!answerCorrect && evidenceOk) return "found_wrong";
  return "not_found";
}

// Skill aggregate for a learner from attempt records.
export interface SkillAgg {
  skill: Skill;
  n: number;
  avg: number; // mean effScore
  guessedPct: number; // answer ok but evidence never proven
}

export interface AttemptLite {
  textId?: string;
  questionId?: string;
  skill: string;
  score: number;
  level?: number;
  hints?: number;
  outcome?: string | null;
  evidenceOk?: number | null;
  confidence?: number | null;
  firstTry?: boolean;
  trap?: string | null;
  ts?: number;
}

export function skillAggregates(attempts: AttemptLite[]): SkillAgg[] {
  return SKILL_KEYS.map((skill) => {
    const rows = attempts.filter((a) => a.skill === skill);
    const n = rows.length;
    const avg = n === 0 ? 0 : rows.reduce((s, a) => s + (a.score ?? 0), 0) / n;
    const guessed = rows.filter(
      (a) =>
        (a.outcome === "partial_guess" || a.outcome === "guessed") ||
        (a.outcome === "almost" && a.evidenceOk !== 2) ||
        (a.outcome === "full" && a.evidenceOk !== 2)
    ).length;
    return {
      skill,
      n,
      avg,
      guessedPct: n === 0 ? 0 : Math.round((guessed / n) * 100),
    };
  });
}

export function trapFalls(attempts: AttemptLite[]): Record<Trap, number> {
  const falls: Record<Trap, number> = {
    word_match: 0,
    near_detail: 0,
    outside_knowledge: 0,
    overgeneralize: 0,
    opposite: 0,
    misread_table: 0,
  };
  for (const a of attempts) {
    if (a.trap && a.trap in falls) falls[a.trap as Trap]++;
  }
  return falls;
}

// Confidently wrong: self-reported confidence 3 with score 0.
export function isConfidentlyWrong(a: AttemptLite): boolean {
  return a.confidence === 3 && (a.score ?? 0) === 0;
}

// Reference BKT parameters documented in research/MODEL.md (provenance:
// Izden's published simulation; kept here so the sim harness uses them).
export const BKT_REFERENCE = {
  p_init: 0.3,
  p_learn: 0.12,
  slip: [0.03, 0.031, 0.078],
  guess: [0.45, 0.412, 0.273],
  evidence_miss: 0.15,
  evidence_guess: 0.64,
  mastery: 0.85,
} as const;
