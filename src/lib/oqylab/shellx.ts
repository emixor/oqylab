import type { Lang } from "./schema";

// ============================================================
// Shell extras strings (v2.1) — airplane guard toggle + family
// profile slots (siblings on one device). Kazakh first, Russian
// second, no emojis.
// ============================================================

export const SHELL_STRINGS: Record<Lang, Record<string, string>> = {
  kk: {
    airplaneOn: "Авиарежим: сеть блокталды",
    airplaneOff: "Авиарежим қосулы емес",
    airplaneHint: "барлық fetch сұраныстары блокталады — ішіндегі деректер жергілікті",
    blocked: "блокталған сұраныс",
    bytes: "байт",
    profiles: "Профильдер",
    profilesTitle: "Бір телефон — бірнеше бала",
    profilesSubtitle:
      "Әр профильдің өз прогресі бар. Ауыстырғанда барлық деректер сақталады.",
    slotLabel: "Профиль атауы",
    slotPh: "мысалы: Айдана 8А",
    save: "Сақтау",
    load: "Ауыстыру",
    delete: "Өшіру",
    saved: "Сақталды",
    empty: "Әзірше профиль жоқ",
    confirmLoad: "Ауыстыру керек пе? Ағымдағы прогресс алдымен сақталынады.",
    yes: "Иә, ауыстыру",
    no: "Болды",
    reloadNote: "Ауыстырғаннан кейін бет жаңарады",
  },
  ru: {
    airplaneOn: "Авиарежим: сеть заблокирована",
    airplaneOff: "Авиарежим выключен",
    airplaneHint: "все fetch-запросы блокируются — всё работает локально",
    blocked: "заблокировано запросов",
    bytes: "байт",
    profiles: "Профили",
    profilesTitle: "Один телефон — несколько детей",
    profilesSubtitle:
      "У каждого профиля свой прогресс. При переключении все данные сохраняются.",
    slotLabel: "Название профиля",
    slotPh: "например: Айдана 8А",
    save: "Сохранить",
    load: "Переключить",
    delete: "Удалить",
    saved: "Сохранено",
    empty: "Профилей пока нет",
    confirmLoad: "Переключить? Текущий прогресс сначала сохранится.",
    yes: "Да, переключить",
    no: "Отмена",
    reloadNote: "После переключения страница перезагрузится",
  },
  en: {
    airplaneOn: "Airplane mode: network blocked",
    airplaneOff: "Airplane mode is off",
    airplaneHint: "all fetch requests are blocked — everything runs locally",
    blocked: "requests blocked",
    bytes: "bytes",
    profiles: "Profiles",
    profilesTitle: "One phone — several children",
    profilesSubtitle: "Each profile has its own progress. When you switch, all data is saved.",
    slotLabel: "Profile name",
    slotPh: "for example: Aidana 8A",
    save: "Save",
    load: "Switch",
    delete: "Delete",
    saved: "Saved",
    empty: "No profiles yet",
    confirmLoad: "Switch profiles? Your current progress will be saved first.",
    yes: "Yes, switch",
    no: "Cancel",
    reloadNote: "The page will reload after switching",
  },
};
