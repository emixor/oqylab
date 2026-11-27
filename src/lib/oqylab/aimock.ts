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
export function mockHint(phase: string, lang: "kk" | "ru"): string {
  const bank: Record<string, [string, string]> = {
    trace: [
      "Мәтіндегі сан тұрған жерді қайта оқы: сұрақтағы атау мен сәйкес сөзді ізде.",
      "Перечитай место с числами: ищи слово из вопроса рядом с ними.",
    ],
    answer: [
      "Сұрақтағы «неге/почему» сөзіне назар сал — мәтінде себебі тікелей жазылған.",
      "Обрати внимание на слово «почему» в вопросе — причина названа прямо в тексте.",
    ],
    retry: [
      "Бұрынғы таңдауың мәтінмен сәйкеспеді. Кестені/сөйлемдерді бір-бірден тексер.",
      "Предыдущий выбор не совпал с текстом. Проверяй предложения по одному.",
    ],
    prove: [
      "Дәлелді кесте жолдарынан немесе 2-3-сөйлемнен ізде — онда сандық дерек көрсетілген.",
      "Ищи доказательство в строках таблицы или в предложениях 2-3 — там числовая информация.",
    ],
    done: [
      "Жақсы! Енді себебін өз сөзіңмен түсіндір.",
      "Хорошо! Теперь объясни причину своими словами.",
    ],
  };
  const pair = bank[phase] ?? bank.answer;
  return lang === "kk" ? pair[0] : pair[1];
}

/** Deterministic tutor reply (phase-aware, leak-free). */
export function mockTutor(lang: "kk" | "ru"): string {
  return lang === "kk"
    ? "Мәтінді қайта оқып шық: сұрақтағы басты сөзді тауып, соның қасындағы сөйлемді белгіле. Не таптың?"
    : "Перечитай текст: найди главное слово из вопроса и отметь предложение рядом с ним. Что нашёл?";
}

/** Deterministic coach feedback for open answers. */
export function mockCoach(lang: "kk" | "ru"): string {
  return lang === "kk"
    ? "Жауабыңда мәтіндегі нақты дерек бар — жақсы. Енді өз пікіріңді қосып, себебін жаз."
    : "В твоём ответе есть конкретный факт из текста — хорошо. Теперь добавь своё мнение и причину.";
}
