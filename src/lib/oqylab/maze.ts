import type { Bi, Lang } from "./schema";

// ============================================================
// OqyLab «MazeReader» — branching reading scenarios. Each node
// IS the reading: one fact sentence, one question, 2-3 choices.
// Wrong choices are dead ends explained by the fact the student
// just read (factSid "fN" = the fact of node "nN" — local,
// scenario-scoped ids). A choice with next: null is the exit.
// Pure data + pure functions: no randomness, fully offline.
// ============================================================

export interface MazeChoice {
  id: string;
  text: Bi;
  next: string | null; // null = exit / win
  deadEnd?: { explanation: Bi; factSid: string };
}

export interface MazeNode {
  id: string;
  fact: Bi;
  question: Bi;
  choices: MazeChoice[];
}

export interface MazeScenario {
  id: string;
  title: Bi;
  start: string;
  nodes: MazeNode[];
}

// ---------- scenario 1: «Қысқы кеш Астанада» ----------

const astanaWinter: MazeScenario = {
  id: "astana-winter",
  title: { kk: "Қысқы кеш Астанада", ru: "Зимний вечер в Астане", en: "A winter evening in Astana" },
  start: "n1",
  nodes: [
    {
      id: "n1",
      fact: {
        kk: "Пеште жіңішке жарықшақ пайда болды. Көміртегі тотығының иісі де, түсі де жоқ.",
        ru: "В печи появилась тонкая трещина. У угарного газа нет ни запаха, ни цвета.",
        en: "A thin crack has appeared in the stove. Carbon monoxide has no smell or color.",
      },
      question: {
        kk: "Жарықшақты байқадың. Бірінші не істеу керек?",
        ru: "Ты заметил трещину. Что сделать первым?",
        en: "You noticed the crack. What should you do first?",
      },
      choices: [
        {
          id: "c1",
          text: {
            kk: "Қақпақты жауып, жатып қалу",
            ru: "Закрыть заслонку и лечь спать",
            en: "Close the damper and go to sleep",
          },
          next: null,
          deadEnd: {
            explanation: {
              kk: "Қақпақ жабық болса, деңгей өсе береді, ал газды иіскеп сезбейсің — түнде қауіп өседі.",
              ru: "Если заслонка закрыта, уровень растёт, а запаха ты не почувствуешь — ночью опасность растёт.",
              en: "With the damper closed, the level keeps rising and you will not smell the gas — the danger grows at night.",
            },
            factSid: "f1",
          },
        },
        {
          id: "c2",
          text: {
            kk: "Терезені ашып, бөлмені желдету",
            ru: "Открыть окно и проветрить комнату",
            en: "Open the window and air the room out",
          },
          next: "n2",
        },
        {
          id: "c3",
          text: {
            kk: "Ештеңе істемеу: жарықшақ өте кішкентай",
            ru: "Ничего не делать: трещина очень маленькая",
            en: "Do nothing: the crack is very small",
          },
          next: null,
          deadEnd: {
            explanation: {
              kk: "Кішкентай жарықшақтан да түнде газ жинала береді; оның иісі жоқ.",
              ru: "Даже через маленькую трещину газ ночью накапливается; запаха у него нет.",
              en: "Even through a small crack the gas builds up at night; it has no smell.",
            },
            factSid: "f1",
          },
        },
      ],
    },
    {
      id: "n2",
      fact: {
        kk: "Датчик қауіпті деңгейден — 150 ppm-ден бастап — үздіксіз дыбыс шығарады.",
        ru: "Датчик подаёт непрерывный сигнал с опасного уровня — от 150 ppm.",
        en: "The detector sounds a continuous alarm from the dangerous level — 150 ppm and up.",
      },
      question: {
        kk: "Датчик қатты дыбыс шығарып тұр. Не істеу керек?",
        ru: "Датчик громко пищит. Что делать?",
        en: "The detector is beeping loudly. What should you do?",
      },
      choices: [
        {
          id: "c1",
          text: { kk: "104 нөміріне қоңырау шалу", ru: "Позвонить по номеру 104", en: "Call number 104" },
          next: "n3",
        },
        {
          id: "c2",
          text: { kk: "Есікті ашып, ас үйде күту", ru: "Открыть дверь и ждать на кухне", en: "Open the door and wait in the kitchen" },
          next: null,
          deadEnd: {
            explanation: {
              kk: "Ас үй — пеш тұрған бөлме; онда тұрып күту қауіпті, өйткені деңгей 150 ppm-ден асқан.",
              ru: "Кухня — комната с печью; ждать там опасно, ведь уровень превысил 150 ppm.",
              en: "The kitchen is the room with the stove; waiting there is dangerous, because the level has exceeded 150 ppm.",
            },
            factSid: "f2",
          },
        },
        {
          id: "c3",
          text: {
            kk: "Датчиктің батареясын ауыстыру",
            ru: "Поменять батарейку датчика",
            en: "Replace the detector's battery",
          },
          next: null,
          deadEnd: {
            explanation: {
              kk: "Датчик 150 ppm-ді көрсетіп тұр — бұл батарея емес, нағыз қауіп белгісі.",
              ru: "Датчик показывает 150 ppm — это не батарейка, а настоящий сигнал опасности.",
              en: "The detector is reading 150 ppm — this is not the battery, it is a real danger signal.",
            },
            factSid: "f2",
          },
        },
      ],
    },
    {
      id: "n3",
      fact: {
        kk: "Құтқарушылар келгенше барлық адамның үйден шығуын және адамдарды санауды өтінеді.",
        ru: "Спасатели просят вывести всех из дома до их приезда и пересчитать людей.",
        en: "The rescuers ask that everyone leave the house before they arrive and that the people be counted.",
      },
      question: {
        kk: "Телефонда құтқарушы сөйлеп тұр. Не істеу керек?",
        ru: "По телефону говорит спасатель. Что делать?",
        en: "A rescuer is speaking on the phone. What should you do?",
      },
      choices: [
        {
          id: "c1",
          text: {
            kk: "Барлығын жинап, үйден шығып, адамдарды санау",
            ru: "Собрать всех, выйти из дома и пересчитать людей",
            en: "Gather everyone, leave the house and count the people",
          },
          next: "n4",
        },
        {
          id: "c2",
          text: {
            kk: "Кіімдерімді алу үшін қайта кіру",
            ru: "Вернуться в дом за вещами",
            en: "Go back into the house for your things",
          },
          next: null,
          deadEnd: {
            explanation: {
              kk: "Құтқарушы үйге кірмеуді айтқан: деңгей әлі жоғары.",
              ru: "Спасатель сказал не входить в дом: уровень всё ещё высокий.",
              en: "The rescuer said not to enter the house: the level is still high.",
            },
            factSid: "f3",
          },
        },
      ],
    },
    {
      id: "n4",
      fact: {
        kk: "Таза ауада бас ауыруы басылады, бірақ ұйқы келуі — уыттанудың белгісі: ұйықтауға болмайды.",
        ru: "На свежем воздухе головная боль проходит, но сонливость — признак отравления: засыпать нельзя.",
        en: "In fresh air the headache goes away, but drowsiness is a sign of poisoning: you must not fall asleep.",
      },
      question: {
        kk: "Далада ініңнің ұйқысы келіп тұр. Не істеу керек?",
        ru: "На улице младший брат хочет спать. Что делать?",
        en: "Outside, your little brother is getting sleepy. What should you do?",
      },
      choices: [
        {
          id: "c1",
          text: {
            kk: "Оны оятып, алыстау тұрып, қызметті күту",
            ru: "Не дать ему уснуть, отойти подальше и ждать службу",
            en: "Keep him from falling asleep, move farther away and wait for the rescue service",
          },
          next: "n5",
        },
        {
          id: "c2",
          text: { kk: "Күн суық — үйге кіріп күту", ru: "На улице холодно — ждать в доме", en: "It is cold outside — wait in the house" },
          next: null,
          deadEnd: {
            explanation: {
              kk: "Ұйқы келуі — уыттанудың белгісі; үйдегі деңгей әлі түскен жоқ.",
              ru: "Сонливость — признак отравления; уровень в доме ещё не спал.",
              en: "Drowsiness is a sign of poisoning; the level in the house has not come down yet.",
            },
            factSid: "f4",
          },
        },
      ],
    },
    {
      id: "n5",
      fact: {
        kk: "Құтқарушылар бөлмені желдетіп, жарықшақты жөндеді: пеш қайта қауіпсіз.",
        ru: "Спасатели проветрили комнату и заделали трещину: печь снова безопасна.",
        en: "The rescuers aired out the room and sealed the crack: the stove is safe again.",
      },
      question: {
        kk: "Үй қауіпсіз болды. Қыс бойы не ұмытпау керек?",
        ru: "Дом снова безопасен. Что нельзя забывать всю зиму?",
        en: "The house is safe again. What must you not forget all winter?",
      },
      choices: [
        {
          id: "c1",
          text: {
            kk: "Датчик қыс бойы үздіксіз істеп тұруы керек",
            ru: "Датчик должен работать всю зиму без перерыва",
            en: "The detector must run all winter without a break",
          },
          next: null,
        },
        {
          id: "c2",
          text: {
            kk: "Енді қауіп жоқ, датчикті өшіруге болады",
            ru: "Теперь опасности нет, датчик можно выключить",
            en: "The danger is over now, the detector can be turned off",
          },
          next: null,
          deadEnd: {
            explanation: {
              kk: "Жарықшақ қайта пайда болуы мүмкін; датчик қыс бойы қосылып тұруы керек.",
              ru: "Трещина может появиться снова; датчик должен быть включён всю зиму.",
              en: "A crack can appear again; the detector must stay on all winter.",
            },
            factSid: "f5",
          },
        },
      ],
    },
  ],
};

// ---------- scenario 2: «Қолсай сөресі» ----------

const kolsaiTrail: MazeScenario = {
  id: "kolsai-trail",
  title: { kk: "Қолсай сөресі", ru: "Тропа Кольсая", en: "The Kolsai trail" },
  start: "n1",
  nodes: [
    {
      id: "n1",
      fact: {
        kk: "Кіреберісдегі екі хабарлама: «Бүгін 16:00-нен кейін жаңбыр мен суық күтілуде», «№3 сөресі көктемге дейін жабық».",
        ru: "У входа два объявления: «После 16:00 сегодня ожидаются дождь и холод», «Тропа №3 закрыта до весны».",
        en: "At the entrance there are two notices: “Rain and cold are expected after 16:00 today”, “Trail №3 is closed until spring”.",
      },
      question: {
        kk: "Бүгін жүруге шештің. Қай сөремен жүру керек?",
        ru: "Ты решил идти сегодня. По какой тропе идти?",
        en: "You have decided to go today. Which trail should you take?",
      },
      choices: [
        { id: "c1", text: { kk: "№1 сөресімен жүру", ru: "Идти по тропе №1", en: "Take trail №1" }, next: "n2" },
        {
          id: "c2",
          text: { kk: "№3 сөресімен жүру", ru: "Идти по тропе №3", en: "Take trail №3" },
          next: null,
          deadEnd: {
            explanation: {
              kk: "Хабарламада «№3 сөресі көктемге дейін жабық» делінген — бұл ережені бұзуға болмайды.",
              ru: "В объявлении сказано: «Тропа №3 закрыта до весны» — нарушать правило нельзя.",
              en: "The notice says: “Trail №3 is closed until spring” — the rule must not be broken.",
            },
            factSid: "f1",
          },
        },
      ],
    },
    {
      id: "n2",
      fact: {
        kk: "Сөредегі белгі: «Көтерілу — 3 сағат. 15:00-нен кейін жоғарыға шығуға тыйым салынады: кешкі суық пен жаңбыр қауіпті».",
        ru: "Знак на тропе: «Подъём — 3 часа. После 15:00 наверх подниматься запрещено: вечерний холод и дождь опасны».",
        en: "A sign on the trail: “The climb takes 3 hours. After 15:00 it is forbidden to go up: evening cold and rain are dangerous”.",
      },
      question: {
        kk: "Сөреге шығып келе жатырсың. Нені қабылдап кету керек?",
        ru: "Ты поднимаешься по тропе. Что взять с собой?",
        en: "You are climbing the trail. What should you take with you?",
      },
      choices: [
        {
          id: "c1",
          text: { kk: "Жылы киім мен суды", ru: "Тёплую одежду и воду", en: "Warm clothes and water" },
          next: "n3",
        },
        {
          id: "c2",
          text: { kk: "Ештеңе: сөре қысқа ғой", ru: "Ничего: тропа ведь короткая", en: "Nothing: the trail is short, after all" },
          next: null,
          deadEnd: {
            explanation: {
              kk: "16:00-нан кейін жаңбыр мен суық күтілуде — жылы киімсіз кешке суықта қаласың.",
              ru: "После 16:00 ожидаются дождь и холод — без тёплой одежды к вечеру замёрзнешь.",
              en: "After 16:00 rain and cold are expected — without warm clothes you will freeze by evening.",
            },
            factSid: "f2",
          },
        },
      ],
    },
    {
      id: "n3",
      fact: {
        kk: "Соңғы 500 метр тар әрі жаңбырдан кейін тайғақ; көлге жету тағы бір сағат алады.",
        ru: "Последние 500 метров узкие и после дождя скользкие; до озера идти ещё час.",
        en: "The last 500 meters are narrow and slippery after rain; it is another hour to the lake.",
      },
      question: {
        kk: "Сағат 14:50. Көлге тағы 1 сағат жол. Не істеу керек?",
        ru: "Часы показывают 14:50. До озера ещё 1 час пути. Что делать?",
        en: "The clock shows 14:50. The lake is another 1 hour away. What should you do?",
      },
      choices: [
        {
          id: "c1",
          text: { kk: "15:00-ге қарай артқа бұрылу", ru: "Повернуть назад к 15:00", en: "Turn back by 15:00" },
          next: "n4",
        },
        {
          id: "c2",
          text: {
            kk: "Қалғаны аз ғой — көлге жетуге тырысу",
            ru: "Осталось немного — попытаться дойти до озера",
            en: "Only a little left — try to make it to the lake",
          },
          next: null,
          deadEnd: {
            explanation: {
              kk: "Тар, тайғақ жолмен тағы бір сағат — 15:00-нен кейін жоғарыға шығуға тыйым салынған.",
              ru: "Узкий скользкий путь ещё час — после 15:00 подниматься наверх запрещено.",
              en: "A narrow, slippery path for another hour — after 15:00 going up is forbidden.",
            },
            factSid: "f3",
          },
        },
      ],
    },
    {
      id: "n4",
      fact: {
        kk: "15:30-да жаңбыр басталды. Сөре шетіндегі белгі: «Еңіске 2 сағат. Құлама беткейден жүруге тыйым».",
        ru: "В 15:30 начался дождь. Знак у края тропы: «Спуск — 2 часа. По крутому склону ходить запрещено».",
        en: "At 15:30 the rain started. A sign at the edge of the trail: “The descent takes 2 hours. Walking on the steep slope is forbidden”.",
      },
      question: {
        kk: "Жаңбыр жауып тұр. Қалай түсу керек?",
        ru: "Идёт дождь. Как спускаться?",
        en: "It is raining. How should you go down?",
      },
      choices: [
        {
          id: "c1",
          text: {
            kk: "Белгіленген сөремен, байыппен түсу",
            ru: "Спускаться спокойно по размеченной тропе",
            en: "Descend calmly along the marked trail",
          },
          next: "n5",
        },
        {
          id: "c2",
          text: {
            kk: "Беткейден тура түсу — жақынырақ",
            ru: "Спуститься прямо по склону — так ближе",
            en: "Go straight down the slope — it is closer that way",
          },
          next: null,
          deadEnd: {
            explanation: {
              kk: "Белгіде «құлама беткейден жүруге тыйым» делінген: жаңбырдан кейін беткей тайғақ.",
              ru: "На знаке написано: «По крутому склону ходить запрещено»: после дождя склон скользкий.",
              en: "The sign says: “Walking on the steep slope is forbidden”: after the rain the slope is slippery.",
            },
            factSid: "f4",
          },
        },
      ],
    },
    {
      id: "n5",
      fact: {
        kk: "17:00-де кіреберіске құрғақ әрі қауіпсіз жеттің: хабарламаларды оқып, уақытында бұрылдың.",
        ru: "В 17:00 ты дошёл до входа сухим и целым: читал объявления и вовремя повернул.",
        en: "At 17:00 you reached the entrance dry and in one piece: you read the notices and turned back in time.",
      },
      question: {
        kk: "Сені жаңбыр жуып кетпеді. Неге?",
        ru: "Почему дождь тебя не промочил?",
        en: "Why didn't the rain soak you?",
      },
      choices: [
        {
          id: "c1",
          text: {
            kk: "Хабарламаларды оқыдым және уақытында бұрылдым",
            ru: "Я читал объявления и вовремя повернул",
            en: "I read the notices and turned back in time",
          },
          next: null,
        },
        {
          id: "c2",
          text: { kk: "Прогноз дұрыс болмай шықты ғой", ru: "Просто прогноз не сбылся", en: "The forecast simply didn't come true" },
          next: null,
          deadEnd: {
            explanation: {
              kk: "Жоқ: 15:30-да жаңбыр шын басталды — сені хабарламаны оқып, уақытында бұрылуың құтқарды.",
              ru: "Нет: в 15:30 дождь действительно начался — тебя спасло то, что ты читал объявление и вовремя повернул.",
              en: "No: at 15:30 the rain really did start — you were saved by reading the notice and turning back in time.",
            },
            factSid: "f5",
          },
        },
      ],
    },
  ],
};

export const MAZES: MazeScenario[] = [astanaWinter, kolsaiTrail];

export function mazeById(id: string): MazeScenario | null {
  return MAZES.find((m) => m.id === id) ?? null;
}

export function startMaze(
  id: string
): { scenarioId: string; node: string; finished: boolean } | null {
  const sc = mazeById(id);
  if (!sc) return null;
  return { scenarioId: sc.id, node: sc.start, finished: false };
}

/**
 * Take a choice inside a node.
 * - dead-end choice → { kind: "deadEnd", deadEnd } (retry returns
 *   to the SAME node's fact);
 * - choice with next: null → { kind: "win" };
 * - normal choice → { kind: "node", node: next }.
 * Safe behaviour for unknown ids (documented contract):
 * - unknown choiceId → no-op: { kind: "node", node: nodeId } (stay);
 * - unknown nodeId → safe restart: { kind: "node", node: start }.
 */
export function chooseNode(
  scenario: MazeScenario,
  nodeId: string,
  choiceId: string
): {
  kind: "node" | "deadEnd" | "win";
  node?: string;
  deadEnd?: { explanation: Bi; factSid: string };
} {
  const node = scenario.nodes.find((n) => n.id === nodeId);
  if (!node) return { kind: "node", node: scenario.start };
  const choice = node.choices.find((c) => c.id === choiceId);
  if (!choice) return { kind: "node", node: nodeId };
  if (choice.deadEnd) return { kind: "deadEnd", deadEnd: choice.deadEnd };
  if (choice.next === null || choice.next === undefined) return { kind: "win" };
  return { kind: "node", node: choice.next };
}

// ---------- strings (Kazakh first, rural-first) ----------

export const MAZE_STRINGS: Record<Lang, Record<string, string>> = {
  kk: {
    title: "Оқу лабиринті",
    subtitle: "фактты оқы — жолды таңда",
    scenario1: "Қысқы кеш Астанада",
    scenario2: "Қолсай сөресі",
    start: "Бастау",
    fact: "Факт",
    deadEnd: "Жол тұйық",
    why: "Неге",
    retry: "Фактқа оралу",
    win: "Сен шықтың! Оқу күнді құтқарды",
    progress: "Жол",
  },
  ru: {
    title: "Лабиринт чтения",
    subtitle: "читай факты — выбирай путь",
    scenario1: "Зимний вечер в Астане",
    scenario2: "Тропа Кольсая",
    start: "Начать",
    fact: "Факт",
    deadEnd: "Тупик",
    why: "Почему",
    retry: "Назад к факту",
    win: "Ты вышел! Чтение спасло день",
    progress: "Путь",
  },
  en: {
    title: "Reading maze",
    subtitle: "read the facts — choose your path",
    scenario1: "A winter evening in Astana",
    scenario2: "The Kolsai trail",
    start: "Start",
    fact: "Fact",
    deadEnd: "Dead end",
    why: "Why",
    retry: "Back to the fact",
    win: "You made it out! Reading saved the day",
    progress: "Path",
  },
};
