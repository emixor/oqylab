import type { Lang, Skill } from "./schema";
import { SKILL_KEYS } from "./engine";

// ============================================================
// OqyLab parent report — a 3-sentence WhatsApp/Telegram card.
// Tone rules (tested): warm and concrete, about THIS child only —
// no comparisons with classmates, no "best in class" language.
// Generated fully on-device; the name never leaves the device
// except inside the share text the teacher chooses to send.
// ============================================================

export interface ParentInput {
  firstName: string;
  theta: Record<Skill, number>; // current θ, 1..6 IRT scale
  diagBefore: Record<Skill, number> | null; // diagnostic 0..100, or null
  diagAfter: Record<Skill, number> | null; // diagnostic 0..100, or null
  streak: number; // days reading in a row
}

/**
 * θ (1..6) → the /4 display scale, 1 decimal.
 * θ 1 → 0.0, θ 6 → 4.0 ("вывод 1/4 → 3/4" style growth lines).
 */
export function skillShare(theta: number): number {
  return Math.round(((theta - 1) / 5) * 4 * 10) / 10;
}

/** Diagnostic score (0..100) → the same /4 scale, 1 decimal. */
function diagShare(score: number): number {
  return Math.round((score / 25) * 10) / 10;
}

// Parent-friendly skill names (lowercase, sentence-embedded).
const SKILL_NAMES: Record<Lang, Record<Skill, string>> = {
  kk: {
    locate: "факт табу",
    interpret: "түйін жасау",
    evaluate: "бағалау",
  },
  ru: {
    locate: "поиск факта",
    interpret: "вывод",
    evaluate: "оценка",
  },
  en: {
    locate: "finding facts",
    interpret: "drawing conclusions",
    evaluate: "evaluating claims",
  },
};

// One concrete question the parent can ask tonight, per skill.
const ASK_TONIGHT: Record<Lang, Record<Skill, string>> = {
  kk: {
    locate: "Мәтіндегі ең маңызды факт қайсы?",
    interpret: "Неге олай ойлайсың?",
    evaluate: "Бұл факт пе, пікір ме?",
  },
  ru: {
    locate: "Какой факт в тексте самый важный?",
    interpret: "Почему ты так думаешь?",
    evaluate: "Это факт или мнение?",
  },
  en: {
    locate: "What is the most important fact in the text?",
    interpret: "Why do you think so?",
    evaluate: "Is it a fact or an opinion?",
  },
};

/** argmin θ; ties resolved in SKILL_KEYS order (deterministic). */
function weakestSkill(theta: Record<Skill, number>): Skill {
  let worst: Skill = SKILL_KEYS[0];
  for (const k of SKILL_KEYS) {
    if ((theta[k] ?? 6) < (theta[worst] ?? 6)) worst = k;
  }
  return worst;
}

/** Display name of the weakest skill in the chosen language. */
export function weakestSkillName(theta: Record<Skill, number>, lang: Lang): string {
  return SKILL_NAMES[lang][weakestSkill(theta)];
}

// The biggest measured growth between the two diagnostics
// (largest after−before; ties → first in SKILL_KEYS order).
function growthOf(input: ParentInput): {
  skill: Skill;
  before: number;
  after: number;
} | null {
  if (!input.diagBefore || !input.diagAfter) return null;
  let best: { skill: Skill; before: number; after: number } | null = null;
  for (const k of SKILL_KEYS) {
    const b = input.diagBefore[k] ?? 0;
    const a = input.diagAfter[k] ?? 0;
    if (a - b > 0 && (!best || a - b > best.after - best.before)) {
      best = { skill: k, before: b, after: a };
    }
  }
  return best;
}

/**
 * The parent card: 2–3 sentences — (1) good news first: the
 * biggest growth, or the reading streak; (2) the skill to train
 * next with its /4 level; (3) one concrete "ask tonight"
 * question for that skill. Never compares with other children.
 */
export function parentCard(input: ParentInput, lang: Lang): string {
  const kk = lang === "kk";
  const name = input.firstName.trim() || (kk ? "Балаңыз" : "Ваш ребёнок");
  const weak = weakestSkill(input.theta);
  const weakName = SKILL_NAMES[lang][weak];
  const share = skillShare(input.theta[weak] ?? 1);

  const sentences: string[] = [];

  // 1 — good news first
  const g = growthOf(input);
  if (g) {
    const before = diagShare(g.before).toFixed(1);
    const after = diagShare(g.after).toFixed(1);
    sentences.push(
      `${name}: ${SKILL_NAMES[lang][g.skill]} ${before} → ${after}.`
    );
  } else if (input.streak > 0) {
    sentences.push(
      kk
        ? `${name} ${input.streak} күн қатар оқып келеді.`
        : `${name} читает ${input.streak} дней подряд.`
    );
  } else {
    sentences.push(
      kk ? `${name} OqyLab-та жаттығып жүр.` : `${name} тренируется в OqyLab.`
    );
  }

  // 2 — the focus skill, as a share of 4
  sentences.push(
    kk
      ? `Келесі дағды: ${weakName} (${share.toFixed(1)}/4).`
      : `Тренировать: ${weakName} (${share.toFixed(1)}/4).`
  );

  // 3 — one concrete question for tonight
  sentences.push(
    kk
      ? `Бүгін кешке сұра: «${ASK_TONIGHT[lang][weak]}»`
      : `Спроси сегодня вечером: «${ASK_TONIGHT[lang][weak]}»`
  );

  return sentences.join(" ");
}

// ---------- sharing ----------

/** WhatsApp share link with the card URL-encoded. */
export function whatsappUrl(text: string): string {
  return "https://wa.me/?text=" + encodeURIComponent(text);
}

/** Telegram path is copy-to-clipboard — the text stays as-is. */
export function telegramText(text: string): string {
  return text;
}

// ---------- strings (Kazakh first, rural-first) ----------

export const PARENT_STRINGS: Record<Lang, Record<string, string>> = {
  kk: {
    title: "Ата-анаға есеп",
    subtitle: "қысқа, жылы, нақты — салыстырусыз",
    generate: "Есепті жасау",
    whatsapp: "WhatsApp-та жіберу",
    telegram: "Telegram-ға көшіру",
    copied: "Көшірілді",
    privacy: "есім серверге жіберілмейді — тек сенің құрылғыңда",
    askTonight: "бүгін кешке сұра:",
  },
  ru: {
    title: "Отчёт родителям",
    subtitle: "коротко, тепло, конкретно — без сравнений",
    generate: "Создать отчёт",
    whatsapp: "Поделиться в WhatsApp",
    telegram: "Скопировать для Telegram",
    copied: "Скопировано",
    privacy: "имя не уходит на сервер — только на твоём устройстве",
    askTonight: "спроси сегодня вечером:",
  },
  en: {
    title: "Parent report",
    subtitle: "short, warm, concrete — no comparisons",
    generate: "Create report",
    whatsapp: "Share on WhatsApp",
    telegram: "Copy for Telegram",
    copied: "Copied",
    privacy: "the name is never sent to a server — it stays on your device",
    askTonight: "ask tonight:",
  },
};
