import type { Bi, Lang, Skill } from "./schema";

// ============================================================
// OqyLab «Білім ағашы» — the skill tree. One tree per learner:
// roots = locate, trunk = interpret, crown = evaluate, fruit =
// numeric tasks. All three reading skills share the SAME 5
// unlock thresholds (STAGE_EDGES on the θ 1..6 IRT scale), so
// stages stay comparable across skills. Pure functions only.
// ============================================================

/** 5 unlock thresholds → stages 0..5 (θ < 2.0 → 0 … θ ≥ 5.0 → 5). */
export const STAGE_EDGES = [2.0, 2.75, 3.5, 4.25, 5.0];

/** Stage of one θ value: 0 below the first edge, 5 at/above the last. */
export function stageOf(theta: number): number {
  let stage = 0;
  for (let i = 0; i < STAGE_EDGES.length; i++) {
    if (theta >= STAGE_EDGES[i]) stage = i + 1;
    else break;
  }
  return stage;
}

export interface TreeState {
  locate: number;
  interpret: number;
  evaluate: number;
  fruit: number;
}

/**
 * The whole tree at a glance: a stage (0..5) per reading skill
 * from θ, plus the fruit stage from the count of solved numeric
 * tasks (the same thresholds reused — 2 solved → stage 1 …
 * 5 solved → stage 5).
 */
export function treeState(theta: Record<Skill, number>, numericDone: number): TreeState {
  return {
    locate: stageOf(theta.locate),
    interpret: stageOf(theta.interpret),
    evaluate: stageOf(theta.evaluate),
    fruit: stageOf(numericDone),
  };
}

export const TREE_PARTS: Array<{
  skill: "locate" | "interpret" | "evaluate" | "fruit";
  name: Bi;
  hint: Bi;
}> = [
  {
    skill: "locate",
    name: { kk: "Тамыр", ru: "Корни" },
    hint: { kk: "Тамыр — табу: фактты көру", ru: "Корни — поиск: увидеть факт" },
  },
  {
    skill: "interpret",
    name: { kk: "Сабақ", ru: "Ствол" },
    hint: {
      kk: "Сабақ — түйін: ой қорытындысы",
      ru: "Ствол — вывод: смысл текста",
    },
  },
  {
    skill: "evaluate",
    name: { kk: "Тәж", ru: "Крона" },
    hint: {
      kk: "Тәж — бағалау: факт пе, пікір ме",
      ru: "Крона — оценка: факт или мнение",
    },
  },
  {
    skill: "fruit",
    name: { kk: "Жеміс", ru: "Плоды" },
    hint: {
      kk: "Жеміс — есеп: санды қолдану",
      ru: "Плоды — расчёт: работа с числами",
    },
  },
];

// ---------- strings (Kazakh first, rural-first) ----------

export const TREE_STRINGS: Record<Lang, Record<string, string>> = {
  kk: {
    title: "Білім ағашы",
    subtitle: "дағдылар бір ағашта бірге өседі",
    stage: "саты",
    of: "ден",
    fruitDone: "есеп шығарылды",
    locked: "әлі жабық",
    grow: "әр дәлелденген оймен өседі",
  },
  ru: {
    title: "Дерево навыков",
    subtitle: "навыки растут на одном дереве",
    stage: "стадия",
    of: "из",
    fruitDone: "задач решено",
    locked: "ещё закрыто",
    grow: "растёт с каждой доказанной мыслью",
  },
  en: {
    title: "Skill tree",
    subtitle: "skills grow on one tree",
    stage: "stage",
    of: "of",
    fruitDone: "tasks solved",
    locked: "still locked",
    grow: "grows with every proven thought",
  },
};
