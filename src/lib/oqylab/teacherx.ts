import type { Lang } from "./schema";

// ============================================================
// teacherx — UI strings for the teacher extension panels
// (OmrPanel, PairsPanel). ONE shared home, Kazakh first,
// Russian second. Plain Record<Lang, Record<string, string>>
// (the pairs.ts pattern) so the panels can pull keys without
// touching the big i18n dictionary.
// ============================================================

export const OMR_STRINGS: Record<Lang, Record<string, string>> = {
  kk: {
    title: "ОМР станциясы",
    subtitle: "детерминистік ОМР — нейрожелі қатыспайды",
    blank: "Бос бланк",
    sample1: "Үлгі: таза",
    sample2: "Үлгі: қарындаш",
    sample3: "Үлгі: бұрылған",
    asIf: "Суретке түскендей",
    running: "Оқылуда…",
    results: "Нәтиже",
    correct: "дұрыс",
    wrong: "қате",
    blankAns: "бос",
    ambiguous: "күмәнді",
    confidence: "сенімділік",
    key: "кілт",
    purge: "фотолар жойылды — тексеріс біте салысымен",
    canvasNote: "синтетикалық бланк — 4 бұрыштық маркер + көпіршік торы",
    accuracy: "дәлдік",
    retake: "Қайта түсіру",
    question: "сұрақ",
    double: "екі белгі",
    readFail: "Бланк оқылмады — бұрыштық маркерлер табылмады",
    rotation: "бұрылыс",
    privacy: "құпиялық",
  },
  ru: {
    title: "Станция ОМР",
    subtitle: "детерминированный OMR — без нейросети",
    blank: "Пустой бланк",
    sample1: "Образец: чистый",
    sample2: "Образец: карандаш",
    sample3: "Образец: повёрнут",
    asIf: "Как будто сфотографировали",
    running: "Чтение…",
    results: "Результаты",
    correct: "верно",
    wrong: "неверно",
    blankAns: "пусто",
    ambiguous: "сомнительно",
    confidence: "уверенность",
    key: "ключ",
    purge: "фото удалены — сразу после проверки",
    canvasNote: "синтетический бланк — 4 угловых маркера + сетка пузырьков",
    accuracy: "точность",
    retake: "Переснять",
    question: "вопрос",
    double: "два знака",
    readFail: "Бланк не читается — угловые маркеры не найдены",
    rotation: "поворот",
    privacy: "приватность",
  },
};

export const PAIRS_UI_STRINGS: Record<Lang, Record<string, string>> = {
  kk: {
    title: "Көмек-жұптар",
    subtitle: "дағдысы күшті оқушы + дағдысы әлсіз оқушы — 5 минут",
    from: "демо-сыныптан",
    form: "Жұптарды құру",
    pairOf: "жұп",
    skill: "дағды",
    card: "5 минуттық карточка",
    print: "Басып шығару",
    leftover: "мұғалімен жұмыс істейді",
    empty: "оқушы жоқ",
    hint: "Түймені басыңыз — жұптар әрқашан дәл осылай құрылады (детерминистік).",
  },
  ru: {
    title: "Пары «Көмек»",
    subtitle: "сильный в навыке + слабый в навыке — 5 минут",
    from: "из демо-класса",
    form: "Составить пары",
    pairOf: "пара",
    skill: "навык",
    card: "Карточка 5 минут",
    print: "Печать",
    leftover: "работает с учителем",
    empty: "нет учеников",
    hint: "Нажмите кнопку — пары всегда собираются одинаково (детерминизм).",
  },
};
