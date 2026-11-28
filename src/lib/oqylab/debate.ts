import type { Bi, Lang, Pack } from "./schema";

// ============================================================
// OqyLab «Пікірталас» — the devil's-advocate debate. After the
// student answers a choice question, an offline "opponent"
// challenges the answer using the question's OWN distractor
// explanations (never the correct option). The student defends
// by citing evidence sentences from the text; the judge then
// checks answer correctness AND an accepted evidence set.
// Fully deterministic: same pack → same debate.
// ============================================================

export interface DebateTurn {
  role: "opponent" | "student";
  text: Bi;
  evidenceSid?: string;
}

export interface DebateOpening {
  claim: Bi;
  counters: Array<{
    text: Bi;
    evidenceSid: string | null;
    trapId: string | null;
  }>;
}

/**
 * Open the debate on one question of a pack.
 * - claim: the question prompt framed as "defend your answer: ...".
 * - counters: up to 3 challenges, one per distractor, built from
 *   the distractor's own `why` text («А может, ...? Проверь: ...»).
 *   The CORRECT option's text is never used in a counter.
 * - evidenceSid: the first sid of the first accepted evidence set
 *   (the sentence the student should find), or null.
 * Returns null when the question is missing or has no usable
 * distractors (no options / only the correct option).
 */
export function startDebate(pack: Pack, questionId: string): DebateOpening | null {
  const q = pack.questions.find((x) => x.id === questionId);
  if (!q || !q.options || q.options.length === 0) return null;

  const correctOpt = q.options.find((o) => o.id === q.correct);
  // distractors only — the correct answer must never leak into a counter
  const distractors = q.options.filter((o) => {
    if (o.id === q.correct) return false;
    if (
      correctOpt &&
      (o.text.kk === correctOpt.text.kk || o.text.ru === correctOpt.text.ru)
    ) {
      return false; // paranoia: identical text would leak the answer
    }
    return true;
  });
  if (distractors.length === 0) return null;

  // fuzzy leak guard (v2.1, Ladder Leak discipline): a counter must not
  // carry the words that DISTINCTLY identify the correct option (words
  // shared with other distractors are generic and reveal nothing), nor
  // the correct option's numbers.
  const norm = (s: string) =>
    s.toLowerCase().replace(/[.,!?;:«»()"—\-…]/g, " ").replace(/\s+/g, " ").trim();
  const longWords = (s: string) =>
    norm(s).split(" ").filter((w) => w.length >= 5);
  const numbers = (s: string) =>
    (norm(s).match(/\d+(?:[.,]\d+)?/g) ?? []).map((n) => n.replace(",", "."));
  const leaksCorrect = (suspect: string, distractorTexts: Bi[]): boolean => {
    if (!correctOpt) return false;
    for (const lang of ["kk", "ru"] as const) {
      const distractorWords = new Set(distractorTexts.flatMap((t) => longWords(t[lang])));
      const distinctive = longWords(correctOpt.text[lang]).filter(
        (w) => !distractorWords.has(w)
      );
      const suspectWords = new Set(longWords(suspect));
      if (distinctive.length > 0 && distinctive.every((w) => suspectWords.has(w))) {
        return true;
      }
      const correctNums = new Set(numbers(correctOpt.text[lang]));
      if (correctNums.size > 0) {
        for (const n of numbers(suspect)) {
          if (correctNums.has(n)) return true;
        }
      }
    }
    return false;
  };

  const claim: Bi = {
    kk: `Жауабыңды дәлелмен қорға: ${q.prompt.kk}`,
    ru: `Защити свой ответ: ${q.prompt.ru}`,
    en: `Defend your answer: ${q.prompt.en ?? q.prompt.ru}`,
  };

  const firstSet = q.acceptedEvidenceSets?.[0];
  const evidenceSid =
    firstSet && firstSet.length > 0 && typeof firstSet[0] === "string"
      ? firstSet[0]
      : null;

  const counters: DebateOpening["counters"] = [];
  for (const o of distractors.slice(0, 3)) {
    const text: Bi = {
      kk: o.why
        ? `Ал мүмкін: ${o.text.kk}? Тексер: ${o.why.kk}`
        : `Ал мүмкін: ${o.text.kk}?`,
      ru: o.why
        ? `А может, ${o.text.ru}? Проверь: ${o.why.ru}`
        : `А может, ${o.text.ru}?`,
      en: o.why
        ? `Or maybe, ${o.text.en ?? o.text.ru}? Check: ${o.why.en ?? o.why.ru}`
        : `Or maybe, ${o.text.en ?? o.text.ru}?`,
    };
    // drop a counter that would (fuzzily) reveal the correct answer
    if (
      leaksCorrect(text.kk, distractors.map((d) => d.text)) ||
      leaksCorrect(text.ru, distractors.map((d) => d.text))
    ) {
      continue;
    }
    counters.push({ text, evidenceSid, trapId: o.trap ?? null });
  }
  if (counters.length === 0) {
    // every distractor explanation revealed too much: fall back to
    // generic socratic challenges that quote nothing
    counters.push(
      {
        text: {
          kk: "Ал мүмкін, дұрыс жауап басқа? Тексер: мәтіндегі сөйлем-дәлелді өзің тап.",
          ru: "А вдруг верный ответ другой? Проверь: найди предложение-доказательство в тексте сам.",
          en: "What if the correct answer is different? Check: find the proof sentence in the text yourself.",
        },
        evidenceSid,
        trapId: null,
      },
      {
        text: {
          kk: "Осы жауап мәтіннен дәлел таба ма? Дәлелсіз жауап — болжам ғана.",
          ru: "Найдёт ли этот ответ подтверждение в тексте? Ответ без доказательства — только догадка.",
          en: "Will this answer find confirmation in the text? An answer without proof is only a guess.",
        },
        evidenceSid,
        trapId: null,
      }
    );
  }

  return { claim, counters };
}

function acceptedSetContained(acceptedSets: string[][], selected: string[]): boolean {
  if (selected.length === 0) return false;
  const sel = new Set(selected);
  return acceptedSets.some((set) => set.length > 0 && set.every((s) => sel.has(s)));
}

/**
 * Judge the defense. "grounded" = the answer was correct AND the
 * cited sentences fully contain an accepted evidence set. Wrong
 * answer → ungrounded (the evidence may be fine, the answer is
 * not); correct answer without a full evidence set → ungrounded
 * («right for no reason» is exactly what the debate trains away).
 */
export function judgeDefense(
  selectedSids: string[],
  acceptedSets: string[][],
  answerWasCorrect: boolean
): { verdict: "grounded" | "ungrounded"; feedback: Bi } {
  const proven = acceptedSetContained(acceptedSets, selectedSids);
  if (answerWasCorrect && proven) {
    return {
      verdict: "grounded",
      feedback: {
        kk: "Жауап дұрыс әрі дәлелмен бекітілген — жеңіс!",
        ru: "Ответ верный и подтверждён доказательством из текста — победа!",
        en: "The answer is correct and confirmed by proof from the text — victory!",
      },
    };
  }
  if (!answerWasCorrect) {
    return {
      verdict: "ungrounded",
      feedback: {
        kk: "Дәлел дұрыс бағытта, бірақ жауап қате — қайта оқы.",
        ru: "Доказательство в верном направлении, но ответ неверен — перечитай.",
        en: "The proof points the right way, but the answer is wrong — reread the text.",
      },
    };
  }
  return {
    verdict: "ungrounded",
    feedback: {
      kk: "Жауап дұрыс, бірақ дәлел жоқ — мәтінден сөйлем таңда.",
      ru: "Ответ верный, но доказательства нет — выбери предложение из текста.",
      en: "The answer is correct, but there is no proof — choose a sentence from the text.",
    },
  };
}

// ---------- strings (Kazakh first, rural-first) ----------

export const DEBATE_STRINGS: Record<Lang, Record<string, string>> = {
  kk: {
    title: "Пікірталас",
    subtitle: "жауабыңды мәтіндегі дәлелмен қорға",
    opponent: "Оппонент",
    you: "Сен",
    respond: "Жауап бер",
    verdict: "Үкім",
    grounded: "Дәлелді",
    ungrounded: "Дәлелсіз",
    again: "Қайта талас",
    win: "Дәлелденді!",
    citeHint: "мәтінден дәлел-сөйлемді бас",
  },
  ru: {
    title: "Диспут",
    subtitle: "защити ответ цитатой из текста",
    opponent: "Оппонент",
    you: "Ты",
    respond: "Возразить",
    verdict: "Вердикт",
    grounded: "Доказано фактами",
    ungrounded: "Без доказательств",
    again: "Спорить снова",
    win: "Доказано!",
    citeHint: "нажми предложение-доказательство в тексте",
  },
  en: {
    title: "Debate",
    subtitle: "defend your answer with a quote from the text",
    opponent: "Opponent",
    you: "You",
    respond: "Counter",
    verdict: "Verdict",
    grounded: "Proven with facts",
    ungrounded: "Without proof",
    again: "Debate again",
    win: "PROVED!",
    citeHint: "tap the proof sentence in the text",
  },
};
