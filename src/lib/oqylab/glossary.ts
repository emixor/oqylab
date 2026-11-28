import type { Lang } from "./schema";

// ============================================================
// OqyLab «OfflinePhrase» — the tap dictionary. A student taps
// any word in a pack text and gets the bilingual gloss plus a
// topic-grounded example sentence. Everything is offline: the
// glossary ships with the app, matching is pure string work.
// Kazakh first: every entry carries a real Kazakh headword and
// a simple Kazakh gloss; Russian mirrors it.
// ============================================================

export interface GlossEntry {
  key: string;
  kk: { word: string; gloss: string; example: string };
  ru: { word: string; gloss: string; example: string };
}

// ---------- the 36-entry core glossary (pack topics) ----------

export const GLOSSARY: GlossEntry[] = [
  {
    key: "receipt",
    kk: {
      word: "квитанция",
      gloss: "Ай сайынғы төлем жазылған ресми қағаз (шот-фактура).",
      example: "Айдар квитанцияны ашып, жылуға қанша төлегенін тексерді.",
    },
    ru: {
      word: "квитанция",
      gloss: "Официальный документ, где записан платёж за месяц (счёт-фактура).",
      example: "Айдар открыл квитанцию и проверил, сколько заплачено за отопление.",
    },
  },
  {
    key: "co-gas",
    kk: {
      word: "көміртегі тотығы",
      gloss: "Иісі де, түсі де жоқ улы газ; ол пештен бөлмеге өтуі мүмкін.",
      example: "Пештегі жарықшақтан бөлмеге көміртегі тотығы жиналды.",
    },
    ru: {
      word: "угарный газ",
      gloss: "Ядовитый газ без запаха и цвета; может пройти из печи в комнату.",
      example: "Из трещины в печи в комнату собрался угарный газ.",
    },
  },
  {
    key: "akimat",
    kk: {
      word: "әкімдік",
      gloss: "Аудан немесе қаланы басқаратын жергілікті билік (акимат).",
      example: "Әкімдік жәрмеңкенің күнін ертерек жариялады.",
    },
    ru: {
      word: "акимат",
      gloss: "Местная власть, которая управляет городом или районом.",
      example: "Акимат заранее объявил день ярмарки.",
    },
  },
  {
    key: "fair",
    kk: {
      word: "жәрмеңке",
      gloss: "Сатушылар мен сатып алушылар жиналатын көше базары (ярмарка).",
      example: "Жәрмеңкеде әкем алма мен балды арзанға алды.",
    },
    ru: {
      word: "ярмарка",
      gloss: "Уличный рынок, куда съезжаются продавцы и покупатели.",
      example: "На ярмарке отец купил яблоки и мёд по низкой цене.",
    },
  },
  {
    key: "timetable",
    kk: {
      word: "кесте",
      gloss: "Қашан не болатынын көрсететін уақыт кестесі (расписание).",
      example: "Автобус кестесі бойынша рейс таңертең сағат 8-де шығады.",
    },
    ru: {
      word: "расписание",
      gloss: "Таблица, которая показывает, когда что происходит.",
      example: "По расписанию автобус отправляется утром в 8 часов.",
    },
  },
  {
    key: "sensor",
    kk: {
      word: "датчик",
      gloss: "Ауадағы қауіпті затты өлшеп, дыбыс шығаратын аспап.",
      example: "Датчик қауіпті деңгейде үздіксіз дыбыс шығара бастады.",
    },
    ru: {
      word: "датчик",
      gloss: "Прибор, который измеряет опасное вещество в воздухе и подаёт сигнал.",
      example: "Датчик начал непрерывно пищать на опасном уровне.",
    },
  },
  {
    key: "tariff",
    kk: {
      word: "тариф",
      gloss: "Бір өлшем үшін алынатын ақы мөлшері, мысалы киловатт үшін.",
      example: "Жаңа тариф бойынша бір киловатт 18 теңге тұрады.",
    },
    ru: {
      word: "тариф",
      gloss: "Плата за единицу услуги, например за киловатт.",
      example: "По новому тарифу один киловатт стоит 18 тенге.",
    },
  },
  {
    key: "dust",
    kk: {
      word: "шаң",
      gloss: "Ауада ұшып жүрген ұсақ қатты бөлшектер (пыль).",
      example: "Жолдағы шаң желмен ауылға қарай ұшты.",
    },
    ru: {
      word: "пыль",
      gloss: "Мелкие твёрдые частицы, летающие в воздухе.",
      example: "Пыль с дороги полетела ветром к аулу.",
    },
  },
  {
    key: "shutdown",
    kk: {
      word: "өшіру",
      gloss: "Бір нәрсені жұмысынан уақытша тоқтату (отключение).",
      example: "Жөндеу күні ауылда суды екі сағатқа өшірді.",
    },
    ru: {
      word: "отключение",
      gloss: "Временная остановка подачи чего-либо, например воды.",
      example: "В день ремонта в ауле отключили воду на два часа.",
    },
  },
  {
    key: "repair",
    kk: {
      word: "жөндеу",
      gloss: "Бұзылған нәрсені қайтадан жақсы күйге келтіру (ремонт).",
      example: "Құбырдың жөндеуі бір күнге созылды.",
    },
    ru: {
      word: "ремонт",
      gloss: "Исправление сломанного, возврат в рабочее состояние.",
      example: "Ремонт трубы растянулся на один день.",
    },
  },
  {
    key: "pseudonym",
    kk: {
      word: "бүркеншік ат",
      gloss: "Шын атын жасыратын қойылған ат (псевдоним).",
      example: "Ақын хаттарды бүркеншік атпен жолдады.",
    },
    ru: {
      word: "псевдоним",
      gloss: "Вымышленное имя, которое скрывает настоящее имя автора.",
      example: "Поэт подписывал письма псевдонимом.",
    },
  },
  {
    key: "evidence",
    kk: {
      word: "дәлел",
      gloss: "Пікірдің дұрысын көрсететін факт немесе сілтеме (доказательство).",
      example: "«Қақпақ жабық тұр» деген пікірдің дәлелі — кестедегі жазу.",
    },
    ru: {
      word: "доказательство",
      gloss: "Факт или ссылка, которые подтверждают мысль.",
      example: "Доказательство мысли «заслонка была закрыта» — запись в таблице.",
    },
  },
  {
    key: "opinion",
    kk: {
      word: "пікір",
      gloss: "Адамның жеке ойы; оған бәрі бірдей келісе бермейді (мнение).",
      example: "«Көмір қымбаттайды» — бұл тек әкемнің пікірі.",
    },
    ru: {
      word: "мнение",
      gloss: "Личная мысль человека; с ней могут быть не все согласны.",
      example: "«Уголь подорожает» — это только мнение отца.",
    },
  },
  {
    key: "fact",
    kk: {
      word: "факт",
      gloss: "Өлшенген немесе жазылған, тексеруге болатын дерек.",
      example: "Кестеде жазылған 18 теңге — бұл факт, пікір емес.",
    },
    ru: {
      word: "факт",
      gloss: "Измеренная или записанная информация, которую можно проверить.",
      example: "18 тенге из таблицы — это факт, а не мнение.",
    },
  },
  {
    key: "conclusion",
    kk: {
      word: "қорытынды",
      gloss: "Бірнеше факттан шығарылатын соңғы ой (вывод).",
      example: "Екі квитанцияны салыстырып, қорытынды жасадық.",
    },
    ru: {
      word: "вывод",
      gloss: "Итоговая мысль, которую делают из нескольких фактов.",
      example: "Сравнив две квитанции, мы сделали вывод.",
    },
  },
  {
    key: "doubt",
    kk: {
      word: "күдік",
      gloss: "Бір нәрсенің дұрысына сенбеу, күмәндану (сомнение).",
      example: "ЖИ-дің жауабына күдік туғанда, мәтінді қайта оқы.",
    },
    ru: {
      word: "сомнение",
      gloss: "Недоверие к правильности чего-либо.",
      example: "Когда возникает сомнение в ответе ИИ, перечитай текст.",
    },
  },
  {
    key: "safety",
    kk: {
      word: "қауіпсіздік",
      gloss: "Зиян келмейтін, қауіп жоқ күй (безопасность).",
      example: "Қауіпсіздік үшін терезені ашып, бөлмені желдетті.",
    },
    ru: {
      word: "безопасность",
      gloss: "Состояние, когда нет опасности и вреда.",
      example: "Ради безопасности открыли окно и проветрили комнату.",
    },
  },
  {
    key: "order",
    kk: {
      word: "тәртіп",
      gloss: "Белгіленген ереже бойынша жасалатын реттілік (порядок).",
      example: "Мектепте телефонды тәртіппен, тек үзілісте қолданамыз.",
    },
    ru: {
      word: "порядок",
      gloss: "Последовательность действий по установленному правилу.",
      example: "В школе телефоном пользуемся по порядку — только на перемене.",
    },
  },
  {
    key: "decree",
    kk: {
      word: "бұйрық",
      gloss: "Басшы шығаратын, орындалуы міндетті құжат (приказ).",
      example: "Директордың бұйрығымен сабақ 25 қаңтарда басталады.",
    },
    ru: {
      word: "приказ",
      gloss: "Документ от руководителя, обязательный к исполнению.",
      example: "По приказу директора занятия начинаются 25 января.",
    },
  },
  {
    key: "proposal",
    kk: {
      word: "ұсыныс",
      gloss: "Бір нәрсені жасау туралы көтерілген идея (предложение).",
      example: "Әкімдікке жаңа аялдама орнату туралы ұсыныс жібердік.",
    },
    ru: {
      word: "предложение",
      gloss: "Идея что-то сделать, которую выносят на обсуждение.",
      example: "Мы отправили в акимат предложение поставить новую остановку.",
    },
  },
  {
    key: "cause",
    kk: {
      word: "себеп",
      gloss: "Бір нәрсені тудырған алғышарт (причина).",
      example: "Шоттың үлкеюінің себебі — пәтердің ауданы.",
    },
    ru: {
      word: "причина",
      gloss: "То, что породило событие.",
      example: "Причина роста счёта — площадь квартиры.",
    },
  },
  {
    key: "effect",
    kk: {
      word: "салдар",
      gloss: "Себептен кейін болатын нәтиже (следствие).",
      example: "Қақпақтың жабық қалуының салдары — деңгейдің өсуі.",
    },
    ru: {
      word: "следствие",
      gloss: "Результат, который наступает после причины.",
      example: "Следствие закрытой заслонки — рост уровня.",
    },
  },
  {
    key: "grade",
    kk: {
      word: "баға",
      gloss: "Білімнің немесе жұмыстың сапасын көрсететін белгі (оценка).",
      example: "Жазбаша жұмысқа «бес» бағасын алдым.",
    },
    ru: {
      word: "оценка",
      gloss: "Отметка, которая показывает качество работы.",
      example: "За письменную работу я получил оценку «пять».",
    },
  },
  {
    key: "price",
    kk: {
      word: "баға",
      gloss: "Бір заттың ақшалай құны (цена).",
      example: "Дүкендегі нанның бағасы 200 теңге.",
    },
    ru: {
      word: "цена",
      gloss: "Денежная стоимость вещи.",
      example: "Цена хлеба в магазине — 200 тенге.",
    },
  },
  {
    key: "measure",
    kk: {
      word: "өлшем",
      gloss: "Заттың мөлшерін көрсететін сан (мера).",
      example: "Шаңның өлшемі — бір шаршы метрге микрограм.",
    },
    ru: {
      word: "мера",
      gloss: "Число, которое показывает количество.",
      example: "Мера пыли — микрограмм на квадратный метр.",
    },
  },
  {
    key: "calculation",
    kk: {
      word: "есеп",
      gloss: "Сандарды қосып, алып, жауап шығарату (расчёт).",
      example: "Жылу шығынының есебін дәптерге жаздық.",
    },
    ru: {
      word: "расчёт",
      gloss: "Действия с числами, из которых выходит ответ.",
      example: "Расчёт расхода тепла записали в тетрадь.",
    },
  },
  {
    key: "expense",
    kk: {
      word: "шығын",
      gloss: "Бір нәрсеге жұмсалған ақша немесе ресурс (расход).",
      example: "Апталық көмірдің шығыны екі тоннаға жетті.",
    },
    ru: {
      word: "расход",
      gloss: "Деньги или ресурс, которые потрачены.",
      example: "Расход угля за неделю дошёл до двух тонн.",
    },
  },
  {
    key: "income",
    kk: {
      word: "табыс",
      gloss: "Жұмыстан немесе сатудан келген ақша (доход).",
      example: "Отбасының айлық табысы 150 000 теңге.",
    },
    ru: {
      word: "доход",
      gloss: "Деньги, полученные от работы или продажи.",
      example: "Месячный доход семьи — 150 000 тенге.",
    },
  },
  {
    key: "guarantee",
    kk: {
      word: "кепілдік",
      gloss: "Сатып алушыға берілген уәде: бұзылса тегін жөндейді (гарантия).",
      example: "Пешке бір жылдық кепілдік берілді.",
    },
    ru: {
      word: "гарантия",
      gloss: "Обещание покупателю: при поломке починят бесплатно.",
      example: "На печь дали гарантию на один год.",
    },
  },
  {
    key: "rule",
    kk: {
      word: "ереже",
      gloss: "Барлығы сақтауға тиіс жазылған норма (правило).",
      example: "Саяжайдың ережесі бойынша от жағуға тыйым салынады.",
    },
    ru: {
      word: "правило",
      gloss: "Записанная норма, которую должны соблюдать все.",
      example: "По правилам садового участка разводить огонь запрещено.",
    },
  },
  {
    key: "limit",
    kk: {
      word: "шектеу",
      gloss: "Белгіленген шектен асыруға болмайтын тыйым (ограничение).",
      example: "Арзан тарифтің шектеуі — айына 90 киловатт.",
    },
    ru: {
      word: "ограничение",
      gloss: "Предел, за который нельзя выходить.",
      example: "Ограничение льготного тарифа — 90 киловатт в месяц.",
    },
  },
  {
    key: "fine",
    kk: {
      word: "айыппұл",
      gloss: "Ереже бұзғаны үшін төленетін ақша (штраф).",
      example: "Ережені бұзғаны үшін айыппұл салды.",
    },
    ru: {
      word: "штраф",
      gloss: "Деньги, которые платят за нарушение правила.",
      example: "За нарушение правила выписали штраф.",
    },
  },
  {
    key: "payment",
    kk: {
      word: "төлем",
      gloss: "Қызмет немесе тауар үшін төленетін ақша (платёж).",
      example: "Айлық төлемді 25-іне дейін жасау керек.",
    },
    ru: {
      word: "платёж",
      gloss: "Деньги, которые платят за услугу или товар.",
      example: "Месячный платёж нужно внести до 25-го числа.",
    },
  },
  {
    key: "discount",
    kk: {
      word: "жеңілдік",
      gloss: "Бағаның арзандатылуы (скидка).",
      example: "Жәрмеңкеде қарттарға 10 пайыз жеңілдік бар.",
    },
    ru: {
      word: "скидка",
      gloss: "Уменьшение цены для отдельных покупателей.",
      example: "На ярмарке пенсионерам скидка 10 процентов.",
    },
  },
  {
    key: "check",
    kk: {
      word: "түбіртек",
      gloss: "Сатып алу туралы кішкене қағаз (чек).",
      example: "Түбіртекте нағыз баға — 1400 теңге деп тұр.",
    },
    ru: {
      word: "чек",
      gloss: "Маленький документ о покупке.",
      example: "На чеке указана настоящая цена — 1400 тенге.",
    },
  },
  {
    key: "crack",
    kk: {
      word: "жарықшақ",
      gloss: "Пеште немесе қабырғада пайда болған жіңішке ақау (трещина).",
      example: "Пештегі жарықшақтан газ бөлмеге өтеді.",
    },
    ru: {
      word: "трещина",
      gloss: "Узкий дефект, появившийся в печи или стене.",
      example: "Через трещину в печи газ проходит в комнату.",
    },
  },
];

// ---------- pack → glossary keys (which entries to surface) ----------

/** Which glossary keys (by `key` field) belong to each pack topic. */
export const PACK_TOPICS: Record<string, string[]> = {
  "stove-co": ["co-gas", "sensor", "safety", "crack", "fact"],
  "water-shutdown": ["shutdown", "repair", "timetable", "rule", "safety"],
  "heating-bill": ["receipt", "tariff", "payment", "price", "calculation"],
  "akimat-fair": ["akimat", "fair", "proposal", "discount", "price"],
  "esil-river": ["dust", "measure", "cause", "effect", "limit"],
  "phone-ban-letter": ["decree", "rule", "order", "opinion", "evidence"],
  "shop-change": ["price", "check", "calculation", "discount", "payment"],
  "coal-week": ["expense", "calculation", "measure", "income", "price"],
  "bus-timetable": ["timetable", "rule", "order", "measure", "calculation"],
  "electricity-bill": ["tariff", "receipt", "payment", "limit", "expense"],
};

/** Entries relevant to a pack (in GLOSSARY order); unknown id → empty list. */
export function glossaryForPack(packId: string): GlossEntry[] {
  const keys = new Set(PACK_TOPICS[packId] ?? []);
  return GLOSSARY.filter((e) => keys.has(e.key));
}

// ---------- normalization + lookup ----------

/**
 * Lowercase + strip punctuation (.,!?;:«»()"—-…) while keeping all
 * Kazakh letters (ә,ғ,қ,ң,ө,ү,ұ,һ,і). Internal spaces collapse.
 */
export function normalizeWord(w: string): string {
  return w
    .toLowerCase()
    .replace(/[.,!?;:«»()"…—-]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * The word (letters only, per the tap regex) that contains
 * `charIndex`; null when the index lands outside any word
 * (whitespace, a bare digit run, out of range).
 */
export function tapWord(text: string, charIndex: number): string | null {
  if (charIndex < 0 || charIndex >= text.length) return null;
  const re = /[\p{L}\u0400-\u04FF'-]+/gu;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (charIndex >= m.index && charIndex < m.index + m[0].length) {
      return m[0];
    }
  }
  return null;
}

function entryWords(e: GlossEntry): string[] {
  return [
    ...normalizeWord(e.kk.word).split(" "),
    ...normalizeWord(e.ru.word).split(" "),
  ].filter(Boolean);
}

/**
 * Lookup: exact headword match first, then stem matches (both
 * directions, ≥4 chars) so Kazakh agglutinative endings work —
 * «көміртегінің» → entry «көміртегі тотығы», and a partial tap
 * «көміртегі» → the same entry. Returns the FIRST matching entry
 * in GLOSSARY order.
 */
export function findGloss(word: string): GlossEntry | null {
  const tapped = normalizeWord(word);
  if (!tapped) return null;
  // 1) exact phrase match (kk or ru headword)
  for (const e of GLOSSARY) {
    if (tapped === normalizeWord(e.kk.word) || tapped === normalizeWord(e.ru.word)) {
      return e;
    }
  }
  // 2) stem match, word by word (handles case endings and prefixes)
  for (const e of GLOSSARY) {
    for (const w of entryWords(e)) {
      if (w.length < 4 || tapped.length < 4) continue;
      if (tapped.startsWith(w) || w.startsWith(tapped)) return e;
    }
  }
  return null;
}

// ---------- strings (Kazakh first, rural-first) ----------

export const GLOSSARY_STRINGS: Record<Lang, Record<string, string>> = {
  kk: {
    title: "Офлайн сөздік",
    subtitle: "сөзді тап — аударма мен мысал",
    notFound: "Бұл сөз сөздікте жоқ",
    example: "Мысал",
    close: "Жабу",
  },
  ru: {
    title: "Офлайн-словарь",
    subtitle: "тап по слову — перевод и пример",
    notFound: "Этого слова нет в словаре",
    example: "Пример",
    close: "Закрыть",
  },
  en: {
    title: "Offline dictionary",
    subtitle: "tap a word — translation and example",
    notFound: "This word is not in the dictionary",
    example: "Example",
    close: "Close",
  },
};
