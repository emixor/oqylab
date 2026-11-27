// ============================================================
// Demo class (W5/W10) — deterministic probabilistic generator.
// 12 fictional students, ability ~N(0,1.1), per-skill offsets,
// per-task p = sigmoid(ability + offset − (difficulty − 2)),
// 20% skipped, 15% hints, timestamps spread over 4 weeks.
// Same attempts shape as real/synced/scanned data — the teacher
// analytics pipeline is uniform. Flagged «демо» everywhere.
// Deterministic: LCG seeded with 2026 (sauat-main pattern).
// ============================================================

import type { Outcome, Skill, Trap } from "./schema";
import { SKILL_KEYS } from "./engine";
import { ANIMALS, TYPO_SAFE } from "./identity";

export interface DemoAttempt {
  id: string;
  studentId: string;
  textId: string;
  questionId: string;
  skill: Skill;
  level: number;
  score: number;
  hints: number;
  answer?: string;
  ts: number;
  outcome?: Outcome;
  evidenceOk?: number;
  reasonOk?: boolean;
  confidence?: number;
  firstTry?: boolean;
  withHelp?: boolean;
  diagnostic?: string;
  trap?: Trap;
}

export interface DemoLearner {
  id: string;
  name: string;
  identity: string;
  grade: number;
  attempts: DemoAttempt[];
  demo: true;
}

const DEMO_NAMES = [
  "Айдана",
  "Ерасыл",
  "Дана",
  "Нурлан",
  "Амина",
  "Тимур",
  "Камила",
  "Абзал",
  "Мадина",
  "Жанбырбай",
  "Сафия",
  "Алихан",
];

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function normal(rand: () => number, mean: number, sd: number): number {
  // Box-Muller
  const u1 = Math.max(1e-9, rand());
  const u2 = rand();
  return mean + sd * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function sigmoid(x: number): number {
  return 1 / (1 + Math.exp(-x));
}

// The question bank the demo students "answer" — mirrors the real
// seed bank structure (12 texts × 3 questions) but is generated
// deterministically here so the demo never depends on content edits.
const DEMO_TEXTS = [
  "aral-sea",
  "baikonur",
  "golden-man",
  "saiga",
  "bus-timetable",
  "electricity-bill",
  "clinic-schedule",
  "canteen-menu",
  "school-library",
  "charyn",
  "aport-apples",
  "winter-roads",
];

export function generateDemoClass(seed = 2026): DemoLearner[] {
  const rand = lcg(seed);
  const now = Date.now();
  const fourWeeksMs = 28 * 24 * 3600 * 1000;

  return DEMO_NAMES.map((name, si) => {
    const ability = normal(rand, 0, 1.1);
    const offsets: Record<Skill, number> = {
      locate: normal(rand, 0.25, 0.3),
      interpret: normal(rand, -0.1, 0.4),
      evaluate: normal(rand, -0.35, 0.45),
    };
    const identity = `${ANIMALS[Math.floor(rand() * ANIMALS.length)]}-${Array.from(
      { length: 4 },
      () => TYPO_SAFE[Math.floor(rand() * TYPO_SAFE.length)]
    ).join("")}`;
    const attempts: DemoAttempt[] = [];
    let unit = 0;

    for (const textId of DEMO_TEXTS) {
      if (rand() < 0.2) continue; // 20% skipped texts
      for (let q = 1; q <= 3; q++) {
        if (rand() < 0.2) continue; // 20% skipped questions
        const skill = SKILL_KEYS[Math.floor(rand() * 3)];
        const level = 1 + Math.floor(rand() * 4); // 1..4
        const p = sigmoid(ability + offsets[skill] - (level - 2));
        const r = rand();
        const usedHints = rand() < 0.15 ? 1 + Math.floor(rand() * 2) : 0;
        const confidence = r < p ? (rand() < 0.35 ? 3 : 2) : rand() < 0.5 ? 3 : 1;
        // trap fall: a wrong answer falls into a trap 65% of the time
        const trap: Trap | undefined =
          r >= p && rand() < 0.65
            ? (["word_match", "near_detail", "outside_knowledge", "overgeneralize", "opposite", "misread_table"] as Trap[])[
                Math.floor(rand() * 6)
              ]
            : undefined;
        let outcome: Outcome;
        let evidenceOk: number;
        if (r < p) {
          const evRoll = rand();
          if (evRoll < 0.55) {
            outcome = "full";
            evidenceOk = 2;
          } else if (evRoll < 0.8) {
            outcome = "almost";
            evidenceOk = 2;
          } else {
            outcome = "partial_guess"; // right answer, never proven
            evidenceOk = 0;
          }
        } else {
          const evRoll = rand();
          if (evRoll < 0.12) {
            outcome = "evidence_only";
            evidenceOk = 2;
          } else {
            outcome = "wrong";
            evidenceOk = 0;
          }
        }
        const base =
          outcome === "full" ? 1 : outcome === "almost" ? 0.7 : outcome === "wrong" ? 0 : 0.3;
        const decay = usedHints === 0 ? 1 : usedHints === 1 ? 0.75 : usedHints === 2 ? 0.5 : 0.25;
        attempts.push({
          id: `demo-${seed}-${si}-${unit}`,
          studentId: `demo-${seed}-${si}`,
          textId,
          questionId: `q${q}`,
          skill,
          level,
          score: Math.round(base * decay * 100) / 100,
          hints: usedHints,
          ts: now - Math.floor(rand() * fourWeeksMs),
          outcome,
          evidenceOk,
          reasonOk: outcome === "full",
          confidence,
          firstTry: true,
          withHelp: usedHints > 0,
          trap,
        });
        unit++;
      }
    }
    return {
      id: `demo-${seed}-${si}`,
      name,
      identity,
      grade: 7 + Math.floor(rand() * 3),
      attempts,
      demo: true,
    };
  });
}
