import type { Lang } from "./schema";

// ============================================================
// OqyLab «Отбасы / Семья» — family-mode UI strings.
// Kazakh first, rural-first: simple words a grandmother can
// read aloud. Family mode has no timer and no pressure — the
// wording stays warm. Dictionary discipline: family strings
// live in their own module so the main i18n dictionary stays
// untouched (append-only, same as sms.ts / parentReport.ts).
// ============================================================

export const FAMILY_STRINGS: Record<Lang, Record<string, string>> = {
  kk: {
    title: "Отбасымен бірге",
    subtitle: "Мәтінді бірге оқыңыз, сұрақты дауыстап талқылаңыз",
    pickQuestion: "Сұрақты таңдаңыз",
    voicePrompt: "сұрақты дауыс оқиды — жауабы онда жоқ",
    voiceOff: "бұл құрылғыда дауыс жоқ — сұрақты көзбен оқыңыз",
    listen: "Сұрақты тыңдау",
    whoReads: "Кім оқиды?",
    readsParent: "Ата-ана оқиды",
    readsChild: "Бала оқиды",
    discussed: "Дауыстап талқыладық",
    nextStep: "Келесі қадам: SMS-Ойлан",
    familyDone: "Жарайды! Отбасымен бірге оқыдыңыз",
    smsTitle: "SMS-Ойлан",
    smsSubtitle: "кнопкалы телефон үшін — интернет қажет емес",
    smsSend: "SMS жіберу",
    smsReplyPh: "1A",
    smsCheck: "Жауапты тексер",
    smsCorrect: "Дұрыс! Жауабың дұрыс жетті.",
    smsWrong: "Қате. Жаңа SMS келді — жолдама.",
    smsHintSent: "SMS-жолдама келді",
    parentTitle: "Ата-анаға есеп",
    parentSubtitle: "қысқа, жылы, нақты — салыстырусыз",
    parentGenerate: "Есепті жасау",
    whatsapp: "WhatsApp-та жіберу",
    telegram: "Telegram-ға көшіру",
    privacy: "есім серверге жіберілмейді — тек осы құрылғыда",
    empty: "Мәтін табылмады",
  },
  ru: {
    title: "Вместе с семьёй",
    subtitle: "Читайте текст вместе и обсуждайте вопрос вслух",
    pickQuestion: "Выберите вопрос",
    voicePrompt: "вопрос читает голос — ответа в нём нет",
    voiceOff: "на этом устройстве нет голоса — прочитайте вопрос глазами",
    listen: "Послушать вопрос",
    whoReads: "Кто читает?",
    readsParent: "Родитель читает вслух",
    readsChild: "Ребёнок читает вслух",
    discussed: "мы обсудили вслух",
    nextStep: "Следующий шаг: SMS-Ойлан",
    familyDone: "Молодец! Прочитали всей семьёй",
    smsTitle: "SMS-Ойлан",
    smsSubtitle: "для кнопочного телефона — без интернета",
    smsSend: "Отправить SMS",
    smsReplyPh: "1A",
    smsCheck: "Проверить ответ",
    smsCorrect: "Верно! Ответ дошёл правильно.",
    smsWrong: "Неверно. Пришло новое SMS — подсказка.",
    smsHintSent: "Пришла SMS-подсказка",
    parentTitle: "Отчёт родителям",
    parentSubtitle: "коротко, тепло, конкретно — без сравнений",
    parentGenerate: "Создать отчёт",
    whatsapp: "Отправить в WhatsApp",
    telegram: "Скопировать для Telegram",
    privacy: "имя не уходит на сервер — только на этом устройстве",
    empty: "Текст не найден",
  },
};
