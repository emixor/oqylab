import { pickBi, type Bi, type Lang } from "./schema";

// ============================================================
// OqyLab «SMS-Ойлан» — the button-phone lane. A student whose
// phone has no internet receives the daily text + question as
// plain SMS (≤160 chars each), replies "1A 2B", and gets a
// ladder hint back. This module is the pure simulator: the
// real SMS gateway plugs in after the hackathon.
// ============================================================

export const SMS_MAX = 160;

// The text slice leaves headroom inside one SMS for the "…" and
// still fits a short title in front (smsDailyCard).
const SLICE_LIMIT = 150;

// Reply-format instruction appended to the question message.
const ANSWER_SUFFIX: Record<Lang, string> = {
  kk: " Жауап: 1A түрінде жібер.",
  ru: " Ответ: 1A.",
  en: " Answer: 1A.",
};

// Third message placeholder — the reply comes back here.
const REPLY_PLACEHOLDER = "…";

// ---------- slicing helpers ----------

/**
 * Cut at `cutLimit` chars on the last word boundary and append "…".
 * Trailing punctuation is dropped so "… ?…" never happens.
 */
function cutWithEllipsis(t: string, cutLimit: number): string {
  const head = t.slice(0, cutLimit);
  const sp = head.lastIndexOf(" ");
  const cut = (sp > 0 ? head.slice(0, sp) : head).replace(/[\s,;:.!?…]+$/, "");
  return cut + "…";
}

/**
 * The first ~2 sentences of a text, never more than ~150 chars:
 * whole text fits → as-is; two sentences fit → those two;
 * otherwise a word-boundary cut at the limit + "…".
 */
export function smsSlice(text: string): string {
  const t = text.trim().replace(/\s+/g, " ");
  if (t.length <= SLICE_LIMIT) return t;
  // (?<=…) keeps decimal points ("3.5") inside their sentence
  const parts = t.split(/(?<=[.!?…])\s+/).slice(0, 2);
  const candidate = parts.join(" ");
  if (candidate.length <= SLICE_LIMIT) return candidate;
  return cutWithEllipsis(candidate, SLICE_LIMIT);
}

/** Force any string into ≤SMS_MAX chars (word-boundary cut + "…"). */
function fitSms(s: string): string {
  const t = s.trim();
  if (t.length <= SMS_MAX) return t;
  return cutWithEllipsis(t, SMS_MAX - 1);
}

// ---------- the 3-message card ----------

/**
 * The SMS card: EXACTLY 3 messages, each ≤160 chars —
 * [1] sliced text, [2] question + reply-format instruction,
 * [3] "…" placeholder where the student's reply lands.
 */
export function buildSmsCard(text: string, prompt: string, lang: Lang): string[] {
  const suffix = ANSWER_SUFFIX[lang];
  const q = prompt.trim();
  let questionMsg = q ? q + suffix : suffix.trim();
  if (questionMsg.length > SMS_MAX) {
    // question + "…" + instruction must still fit in one SMS
    const budget = Math.max(0, SMS_MAX - suffix.length - 1);
    questionMsg = cutWithEllipsis(q, budget) + suffix;
  }
  return [smsSlice(text), questionMsg, REPLY_PLACEHOLDER];
}

/** Daily digest: pack title + sliced text in message 1. */
export function smsDailyCard(
  pack: { title: Bi },
  q: { prompt: Bi },
  text: string,
  lang: Lang
): string[] {
  const [, questionMsg, tail] = buildSmsCard(text, pickBi(q.prompt, lang), lang);
  const title = pickBi(pack.title, lang).trim();
  const body = smsSlice(text);
  const head = title ? `${title}: ${body}` : body;
  return [fitSms(head), questionMsg, tail];
}

// ---------- reply parsing ----------

export interface SmsAnswer {
  q: number; // question number
  letter: string; // normalized LATIN option letter (A–E)
}

// Cyrillic school-test letters а, б, в, г, д map by alphabet
// position to A, B, C, D, E (the Latin option labels). Note the
// glyph trap: Cyrillic "В" is the 3rd letter → C, not B.
const CYR_LETTERS = "абвгд";

/**
 * Parse an SMS reply like "1B 2A" / "1б 2а" — case-insensitive,
 * Latin a-d and Cyrillic а-д both accepted, any separators.
 * Garbage tokens are ignored; the first answer per question wins.
 */
export function parseSmsReply(raw: string): SmsAnswer[] {
  const answers: SmsAnswer[] = [];
  const re = /(\d{1,2})\s*([a-dA-Dа-дА-Д])/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(raw)) !== null) {
    const q = Number(m[1]);
    const ch = m[2];
    let letter: string | null = null;
    if (/[a-dA-D]/.test(ch)) {
      letter = ch.toUpperCase();
    } else {
      const idx = CYR_LETTERS.indexOf(ch.toLowerCase());
      if (idx >= 0) letter = String.fromCharCode(65 + idx);
    }
    if (letter && q >= 1 && !answers.some((a) => a.q === q)) {
      answers.push({ q, letter });
    }
  }
  return answers;
}

// ---------- hint SMS ----------

/**
 * Wrap a ladder hint into ≤160 chars. The caller guarantees the
 * hint text already contains NO answer — this function only
 * enforces the length. (lang is kept for API symmetry with the
 * other card builders.)
 */
export function smsHint(hintText: string, lang: Lang): string {
  const t = hintText.trim();
  if (t.length <= SMS_MAX) return t;
  return cutWithEllipsis(t, SMS_MAX - 1);
}

// ---------- strings (Kazakh first, rural-first) ----------

export const SMS_STRINGS: Record<Lang, Record<string, string>> = {
  kk: {
    title: "SMS-Ойлан",
    subtitle: "кнопкалы телефон үшін — интернет қажет емес",
    pickPack: "Мәтінді таңдаңыз",
    send: "SMS келді",
    reply: "Жауап",
    replyPh: "1A 2B",
    hintSms: "SMS-жолдама",
    copy: "Көшіру",
    copied: "Көшірілді",
    wrongFormat: "формат: 1A",
    demo: "симулятор — нақты шлюз хакатоннан кейін",
  },
  ru: {
    title: "SMS-Ойлан",
    subtitle: "для кнопочного телефона — без интернета",
    pickPack: "Выберите текст",
    send: "SMS пришло",
    reply: "Ответ",
    replyPh: "1A 2B",
    hintSms: "SMS-подсказка",
    copy: "Скопировать",
    copied: "Скопировано",
    wrongFormat: "формат: 1A",
    demo: "симулятор — реальный шлюз после хакатона",
  },
  en: {
    title: "SMS-Oylan",
    subtitle: "for button phones — no internet needed",
    pickPack: "Choose a text",
    send: "SMS received",
    reply: "Reply",
    replyPh: "1A 2B",
    hintSms: "Hint SMS",
    copy: "Copy",
    copied: "Copied",
    wrongFormat: "format: 1A",
    demo: "simulator — the real gateway comes after the hackathon",
  },
};
