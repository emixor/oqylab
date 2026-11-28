// ============================================================
// AI mock mode (W6 operating rule 1: "the demo must never
// depend on an API"). When OQYLAB_AI_MOCK=1 every AI route
// short-circuits to a deterministic mock reply — used by tests
// and by offline demos. Server-side only.
// ============================================================

export function isAiMock(): boolean {
  return process.env.OQYLAB_AI_MOCK === "1";
}

/** Deterministic Socratic hint per phase (never reveals). */
export function mockHint(phase: string, lang: "kk" | "ru" | "en"): string {
  const bank: Record<string, [string, string, string]> = {
    trace: [
      "Мәтіндегі сан тұрған жерді қайта оқы: сұрақтағы атау мен сәйкес сөзді ізде.",
      "Перечитай место с числами: ищи слово из вопроса рядом с ними.",
      "Re-read the part of the text with numbers: look for the word from the question near them.",
    ],
    answer: [
      "Сұрақтағы «неге/почему» сөзіне назар сал — мәтінде себебі тікелей жазылған.",
      "Обрати внимание на слово «почему» в вопросе — причина названа прямо в тексте.",
      "Look at the word \"why\" in the question — the reason is stated directly in the text.",
    ],
    retry: [
      "Бұрынғы таңдауың мәтінмен сәйкеспеді. Кестені/сөйлемдерді бір-бірден тексер.",
      "Предыдущий выбор не совпал с текстом. Проверяй предложения по одному.",
      "Your last choice did not match the text. Check the sentences one by one.",
    ],
    prove: [
      "Дәлелді кесте жолдарынан немесе 2-3-сөйлемнен ізде — онда сандық дерек көрсетілген.",
      "Ищи доказательство в строках таблицы или в предложениях 2-3 — там числовая информация.",
      "Look for proof in the table rows or sentences 2-3 — that is where the numbers are.",
    ],
    done: [
      "Жақсы! Енді себебін өз сөзіңмен түсіндір.",
      "Хорошо! Теперь объясни причину своими словами.",
      "Good! Now explain the reason in your own words.",
    ],
  };
  const pair = bank[phase] ?? bank.answer;
  return lang === "kk" ? pair[0] : lang === "ru" ? pair[1] : pair[2];
}

/** Deterministic tutor reply (phase-aware, leak-free). */
export function mockTutor(lang: "kk" | "ru" | "en"): string {
  if (lang === "kk")
    return "Мәтінді қайта оқып шық: сұрақтағы басты сөзді тауып, соның қасындағы сөйлемді белгіле. Не таптың?";
  if (lang === "ru")
    return "Перечитай текст: найди главное слово из вопроса и отметь предложение рядом с ним. Что нашёл?";
  return "Re-read the text: find the key word from the question and mark the sentence next to it. What did you find?";
}

/** Deterministic coach feedback for open answers. */
export function mockCoach(lang: "kk" | "ru" | "en"): string {
  if (lang === "kk")
    return "Жауабыңда мәтіндегі нақты дерек бар — жақсы. Енді өз пікіріңді қосып, себебін жаз.";
  if (lang === "ru")
    return "В твоём ответе есть конкретный факт из текста — хорошо. Теперь добавь своё мнение и причину.";
  return "Your answer cites a concrete fact from the text — good. Now add your own view and the reason.";
}
