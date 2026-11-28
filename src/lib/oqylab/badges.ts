import type { Bi, Lang } from "./schema";

// ============================================================
// OqyLab badges — the student-lane achievement set. Ten badges,
// all earned OFFLINE from pure counters (no randomness, no
// network). evalBadges is pure: same input + alreadyEarned →
// same newly-earned list. Icons are lucide NAMES (strings) —
// the UI maps them to components.
// ============================================================

export interface BadgeDef {
  id: string;
  name: Bi;
  desc: Bi;
  icon: string; // lucide icon name, mapped by the UI
}

export const BADGES: BadgeDef[] = [
  {
    id: "proof_first",
    name: { kk: "Бірінші дәлел", ru: "Первое доказательство", en: "First proof" },
    desc: {
      kk: "Бір тапсырманы дәлелмен толық шештің.",
      ru: "Первое задание решено полностью, с доказательством.",
      en: "First task solved completely, with evidence.",
    },
    icon: "ShieldCheck",
  },
  {
    id: "ladder_climber",
    name: { kk: "Баспалдақ шебері", ru: "Мастер лестницы", en: "Ladder master" },
    desc: {
      kk: "Үш рет дұрыс жауап — әрқайсысында бір тұсқа болған.",
      ru: "Три верных ответа, каждый после подсказки.",
      en: "Three correct answers, each one after a hint.",
    },
    icon: "TrendingUp",
  },
  {
    id: "trap_slayer",
    name: { kk: "Қақпан аңшысы", ru: "Охотник на ловушки", en: "Trap hunter" },
    desc: {
      kk: "Бес түрлі қақпанды еңсердің.",
      ru: "Пять разных ловушек побеждено.",
      en: "Five different traps defeated.",
    },
    icon: "Crosshair",
  },
  {
    id: "streak_7",
    name: { kk: "7 күндік желе", ru: "Серия 7 дней", en: "7-day streak" },
    desc: {
      kk: "Қатарынан жеті күн жаттықтың.",
      ru: "Семь дней тренировок подряд.",
      en: "Seven days of practice in a row.",
    },
    icon: "Flame",
  },
  {
    id: "evidence_master",
    name: { kk: "Дәлел шебері", ru: "Мастер доказательств", en: "Evidence master" },
    desc: {
      kk: "Он рет дәлелді дұрыс көрсеттің.",
      ru: "Десять раз верно показал доказательство.",
      en: "Showed the right evidence ten times.",
    },
    icon: "BookCheck",
  },
  {
    id: "maze_walker",
    name: { kk: "Лабиринт жүргіншісі", ru: "Прошедший лабиринт", en: "Maze walker" },
    desc: {
      kk: "Екі оқу лабиринтіне де сәтті шықтың.",
      ru: "Вышел из обоих лабиринтов чтения.",
      en: "Made it through both reading mazes.",
    },
    icon: "Map",
  },
  {
    id: "word_explorer",
    name: { kk: "Сөз саяхатшысы", ru: "Исследователь слов", en: "Word explorer" },
    desc: {
      kk: "Сөздікте жиырма сөзді аштың.",
      ru: "Открыл двадцать слов в словаре.",
      en: "Opened twenty words in the dictionary.",
    },
    icon: "BookMarked",
  },
  {
    id: "first_debate",
    name: { kk: "Бірінші жеңіс", ru: "Первая победа в споре", en: "First debate win" },
    desc: {
      kk: "Пікірталасты дәлелмен жеңдің.",
      ru: "Выиграл диспут доказательством.",
      en: "Won a debate with evidence.",
    },
    icon: "MessageSquare",
  },
  {
    id: "reteller",
    name: { kk: "Қайта айту шебері", ru: "Рассказчик", en: "The storyteller" },
    desc: {
      kk: "Қайта айтуың мәтін фактына сүйенді.",
      ru: "Пересказ опёрся на факт из текста.",
      en: "The retelling was anchored to a fact from the text.",
    },
    icon: "Mic",
  },
  {
    id: "diagnostic_done",
    name: { kk: "Диагностика аяқталды", ru: "Диагностика пройдена", en: "Diagnostics complete" },
    desc: {
      kk: "Бастапқы және соңғы диагностикасын да толтырдың.",
      ru: "Прошёл и начальную, и итоговую диагностику.",
      en: "Completed both the initial and the final diagnostic.",
    },
    icon: "ClipboardCheck",
  },
];

// ---------- evaluation ----------

export interface BadgeInput {
  attempts: Array<{
    outcome?: string | null;
    evidenceOk?: number | null;
    hints?: number;
    trap?: string | null;
  }>;
  streakDays: number;
  diagnosticBefore: unknown;
  diagnosticAfter: unknown;
  mazeFinished: number;
  dictTaps: number;
  debateWon: number;
  retellScores: number[];
}

function distinctTraps(attempts: BadgeInput["attempts"]): number {
  return new Set(
    attempts.map((a) => a.trap).filter((t): t is string => typeof t === "string" && t !== "")
  ).size;
}

/**
 * Pure, deterministic evaluation: returns ONLY the newly earned
 * badge ids (alreadyEarned is excluded), in BADGES order.
 * Rules:
 * - proof_first     any attempt outcome "full";
 * - ladder_climber  ≥3 attempts with hints ≥1 and outcome full|almost;
 * - trap_slayer     ≥5 DISTINCT trap values across attempts;
 * - streak_7        streakDays ≥ 7;
 * - evidence_master ≥10 attempts with evidenceOk === 2;
 * - maze_walker     mazeFinished ≥ 2;
 * - word_explorer   dictTaps ≥ 20;
 * - first_debate    debateWon ≥ 1;
 * - reteller        any retellScores entry ≥ 1;
 * - diagnostic_done both diagnostics non-null.
 */
export function evalBadges(input: BadgeInput, alreadyEarned: string[]): string[] {
  const earned: string[] = [];
  const give = (id: string) => {
    if (!alreadyEarned.includes(id) && !earned.includes(id)) earned.push(id);
  };

  const a = input.attempts ?? [];
  if (a.some((x) => x.outcome === "full")) give("proof_first");
  if (
    a.filter(
      (x) => (x.hints ?? 0) >= 1 && (x.outcome === "full" || x.outcome === "almost")
    ).length >= 3
  ) {
    give("ladder_climber");
  }
  if (distinctTraps(a) >= 5) give("trap_slayer");
  if ((input.streakDays ?? 0) >= 7) give("streak_7");
  if (a.filter((x) => x.evidenceOk === 2).length >= 10) give("evidence_master");
  if ((input.mazeFinished ?? 0) >= 2) give("maze_walker");
  if ((input.dictTaps ?? 0) >= 20) give("word_explorer");
  if ((input.debateWon ?? 0) >= 1) give("first_debate");
  if ((input.retellScores ?? []).some((s) => s >= 1)) give("reteller");
  if (input.diagnosticBefore != null && input.diagnosticAfter != null) {
    give("diagnostic_done");
  }

  // keep BADGES definition order in the output
  return BADGES.map((b) => b.id).filter((id) => earned.includes(id));
}

// ---------- strings (Kazakh first, rural-first) ----------

export const BADGE_STRINGS: Record<Lang, Record<string, string>> = {
  kk: {
    title: "Белгілер",
    subtitle: "прогресс — бұл жарыс емес",
    earned: "алынды",
    locked: "әлі жабық",
    of: "ден",
  },
  ru: {
    title: "Значки",
    subtitle: "прогресс — не соревнование",
    earned: "получен",
    locked: "ещё закрыт",
    of: "из",
  },
  en: {
    title: "Badges",
    subtitle: "progress is not a race",
    earned: "earned",
    locked: "still locked",
    of: "of",
  },
};
