import type { Lang } from "./schema";

// ============================================================
// WAICY 2026 judge-facing additions (P0): strings for the Judge
// Quick Tour, "AI Under the Hood" and "Ethics & Limits" tabs.
// Additive only — nothing here affects the Órleu Hack mode.
// ============================================================

export const WAICY_STRINGS: Record<Lang, Record<string, string>> = {
  kk: {
    judgeTour: "Жюри-тур",
    judgeTourTitle: "Жюри-тур: 60 секунд",
    judgeTourSub: "Бір батырма — бес аялдам: идея, қате жауап, сілтеме баспалдағы, офлайн, мұғалім көрінісі.",
    tourStart: "Турды бастау",
    tourNext: "Келесі",
    tourBack: "Артқа",
    tourDone: "Дайын",
    tourStepIdeaTitle: "Негізгі идея",
    tourStepIdeaBody:
      "OqyLab — дәлел алдындағы оқу машинасы. ЖИ жауап бермейді: оқушы мәтіннен дәлел келтірмейінше жауап есептелмейді. Бұл — ЖИ-дің бірегей мүмкіндігін білімге қарай бұру.",
    tourStepWrongTitle: "Қате жауап = құлыптау, шешім жоқ",
    tourStepWrongBody:
      "Қате опция ажыратылып, құрылған тұзақ түсіндіріледі, бірақ дұрыс вариант ешқашан ашылмайды — орнына «дәлелде» циклі басталады. Тұзақтар 6 түрге жіктеледі және мұғалім жылу картасында көреді.",
    tourStepLadderTitle: "Сілтеме баспалдағы — жауап емес, жол",
    tourStepLadderBody:
      "Үш деңгей: қайда іздеу керек → қандай сөздерге назар → қай бөлікпен байланыс. Барлық 22 мәтін × 3 тіл тексеріледі: сілтемелерде жауап сөздері/сандары болмауы керек. 36 джейлбрейк-сұрақ бас тартумен жауап алады.",
    tourStepOfflineTitle: "Офлайн — өлшенген, уәде емес",
    tourStepOfflineBody:
      "Төмендегі жазба сессия желісіз жүреді. Әуе режимі қосқанда OqyLab толық жұмыс істейді: барлық мәтін, тапсырма, прогресс — құрылғыда. Өлшенген өлшемі — size.json файлында.",
    tourStepTeacherTitle: "Мұғалім: жылу картасы + ертеңгі план",
    tourStepTeacherBody:
      "Үш дағды бойынша сынып жылу картасы, «сенімді қате» тізімі, тұзақ рейтингі және «ертең не істеу керек» картасы — 10 минуттық сабақ жоспарымен және баспа парағымен.",
    tourStepNumbersTitle: "Өлшенген сандар",
    tourStepNumbersBody:
      "500 оқушы симуляциясы: дәлел қақпасымен бағалау 2,6 есе дәлірек (MAE 0.426 vs 1.126), «меңгердім» үлесі 4 есе аспайды. OMR 20 синтетикалық парақта 100%. Барлық сан қайта есептеледі.",
    tourStepEndTitle: "Тур аяқталды",
    tourStepEndBody: "Толық питч — «Питч» қойындысында. Технология — «Қаптал астында», этика — «Этика және шектеулер» қойындысында.",
    underhoodTab: "ЖИ қаптал астында",
    ethicsTab: "Этика және шектеулер",
    liveDemoLabel: "ТІРІ ДЕМО",
    screenshotLabel: "нақты қосымшадан скриншот",
  },
  ru: {
    judgeTour: "Тур жюри",
    judgeTourTitle: "Тур жюри: 60 секунд",
    judgeTourSub: "Одна кнопка — пять остановок: идея, неверный ответ, лестница подсказок, офлайн, кабинет учителя.",
    tourStart: "Начать тур",
    tourNext: "Дальше",
    tourBack: "Назад",
    tourDone: "Готово",
    tourStepIdeaTitle: "Главная идея",
    tourStepIdeaBody:
      "OqyLab — машина чтения с доказательством. ИИ не даёт ответ: ответ не засчитывается, пока ученик не докажет его цитатой из текста. Это использование уникальной способности ИИ — в обучении, а не в подсказках.",
    tourStepWrongTitle: "Неверный ответ = блокировка, не решение",
    tourStepWrongBody:
      "Неверный вариант отключается, сработавший капкан объясняется, но правильный вариант никогда не раскрывается — запускается цикл доказательства. Капканы разбиты на 6 типов и видны учителю на тепловой карте.",
    tourStepLadderTitle: "Лестница подсказок — путь, а не ответ",
    tourStepLadderBody:
      "Три ступени: где искать → на какие слова смотреть → с какой частью связано. Все 22 текста × 3 языка проверяются тестами: в подсказках не должно быть слов и чисел ответа. 36 джейлбрейк-вопросов получают отказ.",
    tourStepOfflineTitle: "Офлайн — измерено, не обещано",
    tourStepOfflineBody:
      "Запись сессии ниже идёт без сети. В авиарежиме OqyLab работает полностью: все тексты, задания, прогресс — на устройстве. Измеренный вес — в файле size.json.",
    tourStepTeacherTitle: "Учитель: тепловая карта + план на завтра",
    tourStepTeacherBody:
      "Тепловая карта класса по трём навыкам, список «уверенных ошибок», рейтинг капканов и карточка «что делать завтра» — с планом урока на 10 минут и печатным листом.",
    tourStepNumbersTitle: "Измеренные числа",
    tourStepNumbersBody:
      "Симуляция 500 учеников: оценка с доказательным гейтом в 2,6 раза точнее (MAE 0.426 против 1.126), доля «освоивших» не завышается в 4 раза. OMR — 100% на 20 синтетических листах. Каждое число пересчитывается.",
    tourStepEndTitle: "Тур завершён",
    tourStepEndBody: "Полный питч — во вкладке «Питч». Технологии — «Под капотом», этика — «Этика и ограничения».",
    underhoodTab: "Под капотом ИИ",
    ethicsTab: "Этика и ограничения",
    liveDemoLabel: "ЖИВАЯ ДЕМО",
    screenshotLabel: "скриншот реального приложения",
  },
  en: {
    judgeTour: "Judge tour",
    judgeTourTitle: "Judge Quick Tour: 60 seconds",
    judgeTourSub: "One button — five stops: the key idea, a wrong answer, the hint ladder, offline mode, and the teacher view.",
    tourStart: "Start the tour",
    tourNext: "Next",
    tourBack: "Back",
    tourDone: "Done",
    tourStepIdeaTitle: "The key idea",
    tourStepIdeaBody:
      "OqyLab is an evidence-first reading machine. The AI never gives the answer: an answer does not count until the student proves it with a quote from the text. That is AI's unique ability turned toward learning — not toward cheating.",
    tourStepWrongTitle: "A wrong answer locks — it never reveals",
    tourStepWrongBody:
      "The wrong option locks, the trap that fired is explained, but the correct option is never revealed — a proof cycle starts instead. Traps fall into 6 named types and appear on the teacher's heatmap.",
    tourStepLadderTitle: "The hint ladder shows the way, never the answer",
    tourStepLadderBody:
      "Three steps: where to look → which words matter → how it connects. Every text × every language is tested: hints must not contain the answer's words or numbers. 36 jailbreak prompts are all refused.",
    tourStepOfflineTitle: "Offline — measured, not promised",
    tourStepOfflineBody:
      "The session replay below runs with no network. In airplane mode OqyLab keeps working fully: every text, task and progress record lives on the device. The measured byte size is in size.json.",
    tourStepTeacherTitle: "Teacher: a heatmap + tomorrow's plan",
    tourStepTeacherBody:
      "A class heatmap across three skills, the confident-misconception list, the trap ranking, and a \u201cwhat to do tomorrow\u201d card — with a 10-minute lesson plan and a printable sheet.",
    tourStepNumbersTitle: "Measured numbers",
    tourStepNumbersBody:
      "A 500-student simulation: evidence-gated scoring is 2.6\u00d7 more accurate (MAE 0.426 vs 1.126) and does not inflate \u201cmastered\u201d four-fold. OMR reads 20 synthetic sheets at 100%. Every number can be re-run from the repo.",
    tourStepEndTitle: "Tour complete",
    tourStepEndBody: "The full pitch lives in the Pitch tab. Technology — \u201cAI Under the Hood\u201d; ethics — \u201cEthics & Limits\u201d.",
    underhoodTab: "AI Under the Hood",
    ethicsTab: "Ethics & Limits",
    liveDemoLabel: "LIVE DEMO",
    screenshotLabel: "screenshot of the real app",
  },
};
