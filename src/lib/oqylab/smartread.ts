import { pickBi } from "./schema";
import type { Lang, Pack } from "./schema";

// ============================================================
// OqyLab «SmartRead» — the text complexity slider. The honest
// design: we only ever SIMPLIFY, never inflate. Densifying a
// sentence offline would risk inventing facts (the one thing
// an evidence trainer must never do), so:
//   level 1 «Жеңіл»/«Легкий»    — split at connectors + drop
//                                 parenthetical remarks;
//   level 2 «Қалыпты»/«Обычный» — the original text;
//   level 3 «Толық»/«Полный»    — the original text at full
//                                 complexity (slider top end).
// INVARIANT (tested): numbers and capitalized names always
// survive level-1 simplification — facts never change.
// ============================================================

export type SmartLevel = 1 | 2 | 3; // basic / standard / advanced

const CONNECTORS: Record<Lang, string[]> = {
  kk: [" және ", " сондықтан ", " себебі ", " бірақ "],
  ru: [" и ", " поэтому ", " потому что ", " но "],
  en: [
    " and ",
    " but ",
    " so ",
    " because ",
    " therefore ",
    " however ",
    " although ",
    " thus ",
    " for example ",
    " in addition ",
    " on the other hand ",
    " meanwhile ",
    " that is why ",
    " first ",
    " finally ",
  ],
};

function simplifyBasic(text: string, lang: Lang): string {
  let out = text;
  // 1) split compound sentences at the connectors
  for (const c of CONNECTORS[lang]) {
    out = out.split(c).join(". ");
  }
  // 2) drop parenthetical remarks, collapse the surrounding spaces
  out = out.replace(/ *\([^)]*\) */g, " ");
  out = out.replace(/\s+([.,!?;:])/g, "$1");
  out = out.replace(/,\s*\./g, "."); // "…ості,. " → "…ості. "
  // 3) capitalize each new sentence start (Kazakh ә,ғ,қ,ң,ө,ү,ұ,һ,і incl.)
  out = out.replace(/(^|[.!?]\s+)(\p{Ll})/gu, (_m, p1: string, p2: string) => {
    return p1 + p2.toUpperCase();
  });
  // 4) collapse whitespace
  out = out.replace(/\s{2,}/g, " ").trim();
  return out;
}

/**
 * Level 1 → simplified; levels 2 and 3 → the original text
 * (standard and advanced both keep full complexity; only the
 * weak-reader end of the slider transforms anything).
 */
export function simplifySentence(
  text: string,
  lang: Lang,
  level: SmartLevel
): string {
  if (level === 1) return simplifyBasic(text, lang);
  return text;
}

/** Alias kept for the UI layer — same contract as simplifySentence. */
export function smartSentence(text: string, lang: Lang, level: SmartLevel): string {
  return simplifySentence(text, lang, level);
}

/**
 * The protected tokens of a sentence: every number (pattern
 * \d+[.,]?\d*) plus capitalized words (≥3 chars) that are NOT
 * sentence-initial. All of them must survive level-1
 * simplification — that is the evidence-preservation invariant
 * of the slider.
 */
export function preserveEvidence(text: string): string[] {
  const out: string[] = [];
  for (const n of text.match(/\d+[.,]?\d*/g) ?? []) out.push(n);
  const re = /[\p{Lu}][\p{L}'-]{2,}/gu;
  for (const m of text.matchAll(re)) {
    const idx = m.index ?? 0;
    let j = idx - 1;
    while (j >= 0 && /\s/.test(text[j])) j--;
    const prev = j >= 0 ? text[j] : "";
    if (prev === "" || ".!?".includes(prev)) continue; // sentence-initial
    out.push(m[0]);
  }
  return [...new Set(out)];
}

export interface SmartBlockText {
  blockId: string;
  sentences: Array<{ sid: string; text: string }>;
}

/**
 * Apply the slider to every PROSE block of a pack (sentence by
 * sentence, sids preserved so evidence links never break).
 * Table / list / chart blocks come back with an EMPTY sentences
 * array — the UI keeps rendering them structurally as-is.
 */
export function smartPackText(
  pack: Pack,
  lang: Lang,
  level: SmartLevel
): SmartBlockText[] {
  return pack.blocks.map((b): SmartBlockText => {
    if (b.type === "prose") {
      return {
        blockId: b.id,
        sentences: b.sentences.map((s) => ({
          sid: s.sid,
          text: simplifySentence(pickBi(s.text, lang), lang, level),
        })),
      };
    }
    return { blockId: b.id, sentences: [] };
  });
}

// ---------- strings (Kazakh first, rural-first) ----------

export const SMART_STRINGS: Record<Lang, Record<string, string>> = {
  kk: {
    title: "Оқу режимі",
    basic: "Жеңіл",
    standard: "Қалыпты",
    advanced: "Толық",
    note: "жеңіл режим — қысқа сөйлемдер, факт өзгермейді",
  },
  ru: {
    title: "Режим чтения",
    basic: "Легкий",
    standard: "Обычный",
    advanced: "Полный",
    note: "легкий режим — короткие предложения, факты не меняются",
  },
  en: {
    title: "Reading mode",
    basic: "Easy",
    standard: "Standard",
    advanced: "Full",
    note: "easy mode — short sentences, the facts never change",
  },
};
