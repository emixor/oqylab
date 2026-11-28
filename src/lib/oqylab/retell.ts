import { pickBi } from "./schema";
import type { Bi, Lang, Pack } from "./schema";

// ============================================================
// OqyLab «TilDose» — the 30-second retelling coach. The student
// retells the text (voice or typed); we score how many PROSE
// sentences the retelling is anchored to. An anchor = a sentence
// where ≥2 of its key terms (numbers + long words) appear in the
// transcript. Rubric: 2+ anchors → 2, exactly 1 → 1, 0 → 0.
// Pure string work — fully offline, deterministic.
// ============================================================

/**
 * Key terms of a sentence: numbers first, then words ≥6 letters
 * (unicode), lowercased, deduped, max 4. Numbers come first so
 * the fact-bearing tokens always make the cut.
 */
export function keyTerms(sentence: string): string[] {
  const terms: string[] = [];
  for (const n of sentence.match(/\d+[.,]?\d*/g) ?? []) {
    if (!terms.includes(n)) terms.push(n);
  }
  const words = sentence.match(/[\p{L}\u0400-\u04FF'-]{6,}/gu) ?? [];
  for (const w of words) {
    const t = w.toLowerCase();
    if (!terms.includes(t)) terms.push(t);
  }
  return terms.slice(0, 4);
}

/**
 * Boundary-safe containment: a number term must not be part of a
 * longer number, a word term must not sit inside a longer word.
 * Works by scanning indexOf hits (no lookbehind needed).
 */
function termInTranscript(term: string, norm: string): boolean {
  const isNum = /^\d/.test(term);
  let i = norm.indexOf(term);
  while (i !== -1) {
    const before = i > 0 ? norm[i - 1] : "";
    const after = i + term.length < norm.length ? norm[i + term.length] : "";
    const okBefore = isNum ? !/\d/.test(before) : !/[\p{L}\d]/u.test(before);
    const okAfter = isNum ? !/\d/.test(after) : !/[\p{L}\d]/u.test(after);
    if (okBefore && okAfter) return true;
    i = norm.indexOf(term, i + 1);
  }
  return false;
}

const RETELL_FEEDBACK: Record<0 | 1 | 2, Bi> = {
  2: {
    kk: "Қайта айтуың мәтіндегі фактілерге сүйенеді.",
    ru: "Пересказ опирается на факты из текста.",
  },
  1: {
    kk: "Бір фактқа сүйенісің бар — тағы қос.",
    ru: "Есть опора на один факт — добавь ещё.",
  },
  0: {
    kk: "Мәтіндегі сөйлемдерге сүйеніп, қайта айт.",
    ru: "Перескажи ещё раз, опираясь на предложения текста.",
  },
};

export interface RetellScore {
  score: 0 | 1 | 2;
  anchors: string[]; // sids of the prose sentences the retelling covers
  feedback: Bi;
}

/**
 * Score a retelling against a pack: for every prose sentence,
 * ≥2 of its key terms present in the transcript makes it an
 * anchor. 2+ anchors → 2; exactly 1 → 1; none → 0.
 */
export function scoreRetell(
  transcript: string,
  pack: Pack,
  lang: Lang
): RetellScore {
  const norm = transcript.toLowerCase();
  const anchors: string[] = [];
  for (const b of pack.blocks) {
    if (b.type !== "prose") continue;
    for (const s of b.sentences) {
      const terms = keyTerms(pickBi(s.text, lang));
      if (terms.length === 0) continue;
      const hits = terms.filter((t) => termInTranscript(t, norm)).length;
      if (hits >= 2) anchors.push(s.sid);
    }
  }
  const score: 0 | 1 | 2 = anchors.length >= 2 ? 2 : anchors.length === 1 ? 1 : 0;
  return { score, anchors, feedback: RETELL_FEEDBACK[score] };
}

// ---------- strings (Kazakh first, rural-first) ----------

export const RETELL_STRINGS: Record<Lang, Record<string, string>> = {
  kk: {
    title: "Тілдоза: қайта айту",
    subtitle: "30 секунд — өз сөзіңмен",
    record: "Жазу",
    stop: "Тоқтау",
    type: "Қолмен жазу",
    listening: "Тыңдаудамын",
    done: "Дайын",
    score0: "Факт жоқ",
    score1: "Бір факт",
    score2: "Екі және одан да көп факт",
    anchorsFound: "табылған тірек сөйлемдер",
    micHidden: "микрофон қолжетімсіз — мәтінді жаз",
    again: "Қайта айту",
  },
  ru: {
    title: "TilDose: пересказ",
    subtitle: "30 секунд — своими словами",
    record: "Записать",
    stop: "Стоп",
    type: "Написать вручную",
    listening: "Слушаю",
    done: "Готово",
    score0: "Нет фактов",
    score1: "Один факт",
    score2: "Два и больше фактов",
    anchorsFound: "найдено опорных предложений",
    micHidden: "микрофон недоступен — пиши текстом",
    again: "Ещё раз",
  },
  en: {
    title: "TilDose: retelling",
    subtitle: "30 seconds — in your own words",
    record: "Record",
    stop: "Stop",
    type: "Type it instead",
    listening: "Listening",
    done: "Done",
    score0: "No facts",
    score1: "One fact",
    score2: "Two or more facts",
    anchorsFound: "anchor sentences found",
    micHidden: "microphone unavailable — type your text",
    again: "Try again",
  },
};
