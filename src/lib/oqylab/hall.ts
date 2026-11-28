import type { Lang, Pack, Question } from "./schema";

// ============================================================
// OqyLab «Зал» — projector mode for the one-computer classroom.
// A fixed 15-minute lesson arc (read → think → evidence →
// discuss), row voting on the big screen and the 4-question
// row duel. One big letter at a time — legible from the last
// desk. Pure functions only: the same code drives the browser
// projector view and the bun tests.
// ============================================================

// ---------- 15-minute lesson arc ----------

export const LESSON_PHASES = [
  { id: "read", min: 5 },
  { id: "think", min: 3 },
  { id: "evidence", min: 4 },
  { id: "discuss", min: 3 },
] as const;

export type PhaseId = (typeof LESSON_PHASES)[number]["id"];

export interface PhaseInfo {
  index: number; // phase index 0..3; -1 when the lesson is over
  id: PhaseId | null; // null once all 15 minutes have elapsed
  remaining: number; // seconds left in the CURRENT phase (0 when done)
  elapsed: number; // seconds already spent inside the current phase
}

/** Total lesson length in minutes (read 5 + think 3 + evidence 4 + discuss 3). */
export function phaseTotal(): number {
  return LESSON_PHASES.reduce((sum, p) => sum + p.min, 0); // 15
}

/**
 * Map elapsed seconds onto the lesson arc.
 * Boundaries: 0–5 min read, 5–8 think, 8–12 evidence, 12–15
 * discuss; at exactly 15:00 (900 s) and beyond the lesson is
 * done and id is null.
 */
export function phaseAt(elapsedSec: number): PhaseInfo {
  const totalSec = phaseTotal() * 60; // 900
  const t = Math.max(0, Math.floor(elapsedSec));
  if (t >= totalSec) {
    return { index: -1, id: null, remaining: 0, elapsed: totalSec };
  }
  let start = 0;
  for (let i = 0; i < LESSON_PHASES.length; i++) {
    const end = start + LESSON_PHASES[i].min * 60;
    if (t < end) {
      return {
        index: i,
        id: LESSON_PHASES[i].id,
        remaining: end - t,
        elapsed: t - start,
      };
    }
    start = end;
  }
  // unreachable (loop covers the full 15 minutes), kept for totality
  return { index: -1, id: null, remaining: 0, elapsed: totalSec };
}

// ---------- row voting ----------

export interface RowVote {
  row: 1 | 2;
  counts: number[]; // votes per option (A, B, C, D…) for this row
}

/**
 * Tally two rows' per-option counts. The winner is the row that
 * cast more votes in total (the engagement duel on the projector);
 * an exact tie → 0. `total` is every vote cast by both rows.
 */
export function tallyVotes(
  a: number[],
  b: number[]
): { winner: 1 | 2 | 0; total: number } {
  const sum = (xs: number[]) => xs.reduce((s, n) => s + (n > 0 ? n : 0), 0);
  const sa = sum(a);
  const sb = sum(b);
  const winner: 1 | 2 | 0 = sa > sb ? 1 : sb > sa ? 2 : 0;
  return { winner, total: sa + sb };
}

// ---------- row duel ----------

/** One recorded duel round: each row's majority option index per question. */
export interface DuelRound {
  qid: string;
  skill: string;
  row1: number; // option index picked by the row-1 majority
  row2: number; // option index picked by the row-2 majority
}

/** Per-round correctness flags feeding duelScore. */
export interface DuelRoundResult {
  row1Correct: boolean;
  row2Correct: boolean;
}

/**
 * Exactly 4 duel questions: prefer choice/check WITH options
 * (they can be voted on from the desks), deterministic order —
 * sorted by id, first 4. If fewer than 4 choice/check exist, top
 * up with any other kind. Packs with <4 questions return what
 * exists.
 */
export function duelQuestions(pack: Pack): Question[] {
  const votable = (q: Question) =>
    (q.kind === "choice" || q.kind === "check") &&
    !!q.options &&
    q.options.length >= 2;
  const byId = (x: Question, y: Question) =>
    x.id < y.id ? -1 : x.id > y.id ? 1 : 0;
  const preferred = pack.questions.filter(votable).sort(byId);
  const rest = pack.questions.filter((q) => !votable(q)).sort(byId);
  return [...preferred, ...rest].slice(0, 4);
}

/** Sum duel rounds: +1 for a row per round its majority answer was correct. */
export function duelScore(rounds: DuelRoundResult[]): {
  row1: number;
  row2: number;
} {
  let row1 = 0;
  let row2 = 0;
  for (const r of rounds) {
    if (r.row1Correct) row1++;
    if (r.row2Correct) row2++;
  }
  return { row1, row2 };
}

// ---------- strings (Kazakh first, rural-first) ----------

export const HALL_STRINGS: Record<Lang, Record<string, string>> = {
  kk: {
    title: "Зал — проектор режимі",
    phaseRead: "Оқу",
    phaseThink: "Ойлан",
    phaseEvidence: "Дәлел",
    phaseDiscuss: "Талқылау",
    clock: "Уақыт",
    start: "Бастау",
    pause: "Тоқтата тұру",
    reset: "Қайтадан",
    voteRow1: "1-қатар дауыс береді",
    voteRow2: "2-қатар дауыс береді",
    revealLadder: "Жолдама сатысын ашу",
    evidenceTap: "Дәлелді басып белгіле",
    duel: "Дуэль",
    duelTitle: "Қатарлар дуэлі",
    row1: "1-қатар",
    row2: "2-қатар",
    winnerRow1: "1-қатар жеңді",
    winnerRow2: "2-қатар жеңді",
    tie: "Тең түсті",
    skillContested: "Дауға түскен дағды",
    nextQuestion: "Келесі сұрақ",
    exitDuel: "Дуэльден шығу",
    pickPack: "Мәтінді таңдаңыз",
    projectorHint: "Бір үлкен әріп — соңғы партаға да көрінеді",
    lessonPlan: "15 минут: оқу → ойлан → дәлел → талқылау",
  },
  ru: {
    title: "Зал — режим проектора",
    phaseRead: "Чтение",
    phaseThink: "Мысль",
    phaseEvidence: "Доказательство",
    phaseDiscuss: "Обсуждение",
    clock: "Время",
    start: "Начать",
    pause: "Пауза",
    reset: "Сброс",
    voteRow1: "Голосует 1-й ряд",
    voteRow2: "Голосует 2-й ряд",
    revealLadder: "Открыть лестницу подсказок",
    evidenceTap: "Отметь доказательство",
    duel: "Дуэль",
    duelTitle: "Дуэль рядов",
    row1: "1-й ряд",
    row2: "2-й ряд",
    winnerRow1: "Победил 1-й ряд",
    winnerRow2: "Победил 2-й ряд",
    tie: "Ничья",
    skillContested: "Навык на кону",
    nextQuestion: "Следующий вопрос",
    exitDuel: "Выйти из дуэли",
    pickPack: "Выберите текст",
    projectorHint: "Одна большая буква — видно с последней парты",
    lessonPlan: "15 минут: чтение → мысль → дәлел → обсуждение",
  },
  en: {
    title: "Hall — projector mode",
    phaseRead: "Read",
    phaseThink: "Think",
    phaseEvidence: "Evidence",
    phaseDiscuss: "Discuss",
    clock: "Time",
    start: "Start",
    pause: "Pause",
    reset: "Reset",
    voteRow1: "Row 1 votes",
    voteRow2: "Row 2 votes",
    revealLadder: "Open the hint ladder",
    evidenceTap: "Mark the evidence",
    duel: "Duel",
    duelTitle: "Row duel",
    row1: "Row 1",
    row2: "Row 2",
    winnerRow1: "Row 1 won",
    winnerRow2: "Row 2 won",
    tie: "Tie",
    skillContested: "Skill at stake",
    nextQuestion: "Next question",
    exitDuel: "Exit the duel",
    pickPack: "Choose a text",
    projectorHint: "One big letter — visible from the last desk",
    lessonPlan: "15 minutes: read → think → evidence → discuss",
  },
};
