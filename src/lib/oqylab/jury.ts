import type { Bi, Lang, Pack, Skill } from "./schema";
import { fnv1a, mulberry32, positionLetter, SKILL_KEYS } from "./engine";

// ============================================================
// OqyLab jury mode — the stage kit for a live demo in front of
// a jury (akimat / ministry / fund). Everything is deterministic
// and offline: a 32-student class with pseudonyms (never real
// names), an "Astana sheet" of 3 tasks solved on stage, and the
// Contrast Theatre — a scripted split-screen showing WHY a plain
// AI chatbot fails the same text that OqyLab trains.
// ============================================================

export interface JuryStudent {
  id: string;
  pseudonym: string; // Kazakh animal + digit — never a real name
  skills: Record<Skill, number>; // 0–1 ability
}

// 12 Kazakh animal names × suffixes -1..-3 → 36 combos, take 32.
const JURY_ANIMALS = [
  "Бүркіт",
  "Қасқыр",
  "Түлкі",
  "Құлан",
  "Арқар",
  "Бөрі",
  "Аққу",
  "Лақ",
  "Марал",
  "Бұғы",
  "Жолбарыс",
  "Киік",
] as const;

const JURY_SUFFIXES = ["-1", "-2", "-3"] as const;

export const JURY_CLASS_SIZE = 32;

// The demo class story: locating is fine, evaluation collapses.
const JURY_TARGET: Record<Skill, number> = {
  locate: 0.75,
  interpret: 0.55,
  evaluate: 0.35,
};

/**
 * The deterministic 32-student jury class. Pseudonyms are fixed
 * (animals × -1..-3, first 32 of 36); abilities come from
 * mulberry32(fnv1a("jury-<seed>-<i>")) around the per-skill
 * targets — evaluate is deliberately the weakest (the story).
 */
export function juryClass(seed = 2026): JuryStudent[] {
  const combos: string[] = [];
  for (const a of JURY_ANIMALS) for (const s of JURY_SUFFIXES) combos.push(a + s);

  const students: JuryStudent[] = [];
  for (let i = 0; i < JURY_CLASS_SIZE; i++) {
    const rand = mulberry32(fnv1a(`jury-${seed}-${i}`));
    const skills = {} as Record<Skill, number>;
    for (const k of SKILL_KEYS) {
      const jitter = (rand() * 2 - 1) * 0.2; // ±0.2 around the target
      skills[k] = Math.min(0.98, Math.max(0.05, JURY_TARGET[k] + jitter));
    }
    students.push({ id: `j${i + 1}`, pseudonym: combos[i], skills });
  }
  return students;
}

/**
 * "As if photographed" — the honest demo stand-in for the paper
 * photo pipeline: 5 tasks per skill, deterministic. The headline
 * says the same thing the photos would: locate 5/5, evaluate 2/5.
 * Real photos are taken with consent and purged right after the
 * demo (JURY_STRINGS.purge).
 */
export function asIfPhotographed(): {
  headline: Bi;
  perSkill: Record<Skill, { correct: number; total: number }>;
} {
  return {
    headline: {
      kk: "Табу 5/5 · Бағалау 2/5",
      ru: "Поиск 5/5 · Оценка 2/5",
      en: "Locate 5/5 · Evaluate 2/5",
    },
    perSkill: {
      locate: { correct: 5, total: 5 },
      interpret: { correct: 3, total: 5 },
      evaluate: { correct: 2, total: 5 },
    },
  };
}

// ---------- the Astana sheet: 3 tasks solved on stage ----------

export interface JudgeTask {
  qid: string;
  prompt: Bi;
  options: Array<{ letter: string; text: Bi }>;
}

/**
 * The jury challenge card: the first 3 choice/check questions of
 * a pack, letters A–D in pack order (NOT shuffled — the stage
 * sheet and the jury's own paper copy must match). If the pack
 * has fewer than 3 option questions, numeric tasks top up (they
 * get no options); returns whatever is available.
 */
export function judgeChallengeCard(pack: Pack): JudgeTask[] {
  const withOptions = pack.questions.filter(
    (q) =>
      (q.kind === "choice" || q.kind === "check") &&
      Array.isArray(q.options) &&
      q.options.length >= 2
  );
  const numeric = pack.questions.filter((q) => q.kind === "numeric");

  const picked = [...withOptions.slice(0, 3)];
  if (picked.length < 3) {
    for (const q of numeric) {
      if (picked.length >= 3) break;
      if (!picked.includes(q)) picked.push(q);
    }
  }
  return picked.map((q) => ({
    qid: q.id,
    prompt: q.prompt,
    options: (q.options ?? []).map((o, i) => ({
      letter: positionLetter(i),
      text: o.text,
    })),
  }));
}

/**
 * Score the jury challenge. Answers are letters A..D per task;
 * a task is correct when the letter matches the INDEX of the
 * pack question's `correct` option (judge tasks are unshuffled,
 * so the sheet letter and the pack order are the same order).
 */
export function scoreJudgeChallenge(
  answers: string[],
  tasks: JudgeTask[],
  pack: Pack
): { correct: number; total: number; headline: Bi } {
  const byId = new Map(pack.questions.map((q) => [q.id, q]));
  let correct = 0;
  const total = tasks.length;
  tasks.forEach((t, i) => {
    const q = byId.get(t.qid);
    if (!q || !q.options || !q.correct) return;
    const idx = q.options.findIndex((o) => o.id === q.correct);
    if (idx < 0) return;
    const given = (answers[i] ?? "").trim().toUpperCase();
    if (given === positionLetter(idx)) correct++;
  });
  return {
    correct,
    total,
    headline: { kk: `Жюри: ${correct}/${total}`, ru: `Жюри: ${correct}/${total}`, en: `Jury: ${correct}/${total}` },
  };
}

// ---------- Contrast Theatre (scripted split-screen) ----------
// Left: a simulated "ordinary AI" that summarises and hands over
// the answer — no training happens. Right: OqyLab asks the child
// to find the proof sentence. The label says honestly that the
// left side is a simulation, not a real challenge.

export const CONTRAST_THEATRE: {
  shortcutIntro: Bi;
  shortcutSummary: Bi;
  shortcutAnswer: Bi;
  ourIntro: Bi;
  ourQuestion: Bi;
  ourHint: Bi;
  label: Bi;
} = {
  shortcutIntro: {
    kk: "Обычный ИИ (симуляция)",
    ru: "Обычный ИИ (симуляция)",
    en: "Ordinary AI (simulation)",
  },
  shortcutSummary: {
    kk: "Мәтін қысқаша: пеш түнге қалды, желдетпе жабық, көміртегі тотығы жиналуы мүмкін.",
    ru: "Кратко: печь оставили на ночь, форточка закрыта, угарный газ может накопиться.",
    en: "In short: the stove was left on for the night, the vent is closed, carbon monoxide can build up.",
  },
  shortcutAnswer: {
    kk: "Жауап: жарық қауіптірірек — түтін түтіннен емес, бөлмеге өтеді.",
    ru: "Ответ: опаснее трещина, вот почему: дым идёт в комнату, а не в трубу.",
    en: "Answer: the crack is more dangerous — here is why: the smoke goes into the room, not up the chimney.",
  },
  ourIntro: { kk: "OqyLab", ru: "OqyLab", en: "OqyLab" },
  ourQuestion: {
    kk: "Бүгін түнде не қауіптірек? Дәлел сөйлемді тап.",
    ru: "Что опаснее сегодня ночью? Найди предложение-доказательство.",
    en: "What is more dangerous tonight? Find the proof sentence.",
  },
  ourHint: {
    kk: "1–2 сөйлемді қайта оқы. Жарық туралы не делінген?",
    ru: "Перечитай 1–2 предложения. Что сказано про трещину?",
    en: "Reread sentences 1–2. What does it say about the crack?",
  },
  label: {
    kk: "симуляция — реальный вызов не выполняется",
    ru: "симуляция — реальный вызов не выполняется",
    en: "a simulation — the real challenge is not performed",
  },
};

// ---------- strings ----------

export const JURY_STRINGS: Record<Lang, Record<string, string>> = {
  kk: {
    title: "Жюри режимі",
    subtitle: "жюри алдындағы сахналық көрсету",
    createClass: "Сыныпты құру",
    students32: "32 оқушы",
    astanaSheet: "Астана парағы: 3 тапсырма",
    asIf: "Жұмыстар сфотографияланғандай",
    challenge: "Жюри шақыру картасы",
    submit: "Жіберу",
    reset: "Тазарту",
    theatre: "Контраст театры",
    stage: "Сахна консолі",
    countdown: "5 минуттық таймер",
    start: "Бастау",
    stop: "Тоқтату",
    reset2: "Қалпына келтіру",
    airplane: "Авиарежим: 0 байт",
    // the manifesto is a fixed bilingual pair — both keys stay the
    // same across languages on purpose (the UI shows them together)
    manifesto: "Біз сен үшін оқымаймыз. Біз сені оқуға үйретеміз.",
    manifestRu: "Мы не читаем за тебя. Мы учим тебя понимать.",
    verdict: "Үкім",
    juryScored: "Жюри бағалады",
    purge: "фотолар жойылды",
  },
  ru: {
    title: "Режим жюри",
    subtitle: "сценический режим жюри",
    createClass: "Создать класс",
    students32: "32 ученика",
    astanaSheet: "Астанинский лист: 3 задачи",
    asIf: "Как будто сфотографировали",
    challenge: "Карточка вызова жюри",
    submit: "Отправить",
    reset: "Сбросить",
    theatre: "Театр контраста",
    stage: "Сценическая консоль",
    countdown: "таймер 5 минут",
    start: "Старт",
    stop: "Стоп",
    reset2: "Сброс",
    airplane: "Авиарежим: 0 байт",
    manifesto: "Біз сен үшін оқымаймыз. Біз сені оқуға үйретеміз.",
    manifestRu: "Мы не читаем за тебя. Мы учим тебя понимать.",
    verdict: "Вердикт",
    juryScored: "Жюри оценило",
    purge: "фото удалены",
  },
  en: {
    title: "Jury mode",
    subtitle: "a stage demo in front of the jury",
    createClass: "Create the class",
    students32: "32 students",
    astanaSheet: "Astana sheet: 3 tasks",
    asIf: "As if photographed",
    challenge: "Jury challenge card",
    submit: "Submit",
    reset: "Reset",
    theatre: "Contrast theatre",
    stage: "Stage console",
    countdown: "5-minute timer",
    start: "Start",
    stop: "Stop",
    reset2: "Reset",
    airplane: "Airplane mode: 0 bytes",
    manifesto: "Біз сен үшін оқымаймыз. Біз сені оқуға үйретеміз.",
    manifestRu: "Мы не читаем за тебя. Мы учим тебя понимать.",
    verdict: "Verdict",
    juryScored: "The jury has scored",
    purge: "photos deleted",
  },
};
