import type { Lang, Skill } from "./schema";
import { SKILL_KEYS } from "./engine";

// ============================================================
// OqyLab «Көмек-жұп» (KomekPeer) — the 5-minute pair card.
// The engine pairs a student who is STRONG in a skill with one
// who is WEAK in the same skill; the stronger partner may only
// ask ladder-style questions and never say the answer. Fully
// deterministic: same roster → same pairs, on every device.
// ============================================================

export interface PairStudent {
  id: string;
  name: string;
  theta: Record<Skill, number>; // 1..6 IRT scale
}

export interface Pairing {
  a: string; // the STRONGER partner in `skill`
  b: string; // the weaker partner in `skill`
  skill: Skill; // where a is strong and b is weak
  note: string; // human-readable line for the pair card
}

function totalTheta(s: PairStudent): number {
  return SKILL_KEYS.reduce((sum, k) => sum + (s.theta[k] ?? 0), 0);
}

/** argmax θ; ties resolved in SKILL_KEYS order (locate, interpret, evaluate). */
function bestSkillOf(s: PairStudent): Skill {
  let best: Skill = SKILL_KEYS[0];
  for (const k of SKILL_KEYS) {
    if ((s.theta[k] ?? 0) > (s.theta[best] ?? 0)) best = k;
  }
  return best;
}

/** argmin θ; ties resolved in SKILL_KEYS order. */
function weakestSkillOf(s: PairStudent): Skill {
  let worst: Skill = SKILL_KEYS[0];
  for (const k of SKILL_KEYS) {
    if ((s.theta[k] ?? 0) < (s.theta[worst] ?? 0)) worst = k;
  }
  return worst;
}

const byId = (x: { id: string }, y: { id: string }) =>
  x.id < y.id ? -1 : x.id > y.id ? 1 : 0;

/**
 * Deterministic pairing:
 * 1. take the weakest student overall (min total θ; tie → lowest id);
 * 2. their WEAKEST skill is the pair's focus skill;
 * 3. pair them with the unpaired student whose BEST skill is that
 *    focus skill and who has the largest θ in it (tie → lowest id);
 *    if nobody's best skill matches, fall back to the unpaired
 *    student with the largest θ in the focus skill;
 * 4. repeat. An odd roster leaves exactly one student unpaired
 *    (they work with the teacher); fewer than 2 students → all leftover.
 * `a` is always the stronger partner in the focus skill.
 */
export function makePairs(students: PairStudent[]): {
  pairs: Pairing[];
  leftover: string[];
} {
  const pairs: Pairing[] = [];
  // sorted base → output order never depends on input order
  const pool = [...students].sort(byId);
  const studentsById = new Map(pool.map((s) => [s.id, s]));
  const unpaired = new Set(pool.map((s) => s.id));

  while (unpaired.size >= 2) {
    // 1 — weakest overall (sorted ids + strict < keeps the lowest id on ties)
    let weak: PairStudent | null = null;
    for (const id of [...unpaired].sort()) {
      const s = studentsById.get(id);
      if (!s) continue;
      if (!weak || totalTheta(s) < totalTheta(weak)) weak = s;
    }
    if (!weak) break;

    const focus = weakestSkillOf(weak);

    // 3 — partner: best skill == focus, largest θ in it (tie → lowest id)
    let partner: PairStudent | null = null;
    for (const id of [...unpaired].sort()) {
      if (id === weak.id) continue;
      const s = studentsById.get(id);
      if (!s || bestSkillOf(s) !== focus) continue;
      if (!partner || (s.theta[focus] ?? 0) > (partner.theta[focus] ?? 0)) {
        partner = s;
      }
    }
    // fallback: nobody's best skill matches → largest θ in the focus skill
    if (!partner) {
      for (const id of [...unpaired].sort()) {
        if (id === weak.id) continue;
        const s = studentsById.get(id);
        if (!s) continue;
        if (!partner || (s.theta[focus] ?? 0) > (partner.theta[focus] ?? 0)) {
          partner = s;
        }
      }
    }
    if (!partner) break; // cannot happen while unpaired.size >= 2

    // orient: a = strong in the focus skill, b = weak
    const partnerT = partner.theta[focus] ?? 0;
    const weakT = weak.theta[focus] ?? 0;
    const strong = partnerT >= weakT ? partner : weak;
    const weakSide = partnerT >= weakT ? weak : partner;
    const strongT = Math.max(partnerT, weakT);
    pairs.push({
      a: strong.id,
      b: weakSide.id,
      skill: focus,
      note: `${focus}: ${strong.name} (${strongT.toFixed(1)}) + ${weakSide.name} (${Math.min(partnerT, weakT).toFixed(1)})`,
    });
    unpaired.delete(weak.id);
    unpaired.delete(partner.id);
  }

  return {
    pairs,
    leftover: pool.filter((s) => unpaired.has(s.id)).map((s) => s.id),
  };
}

// ---------- the 5-minute pair card ----------

// Ladder-style sample questions per skill — the STRONGER partner
// asks, never tells. Unknown skill ids get the generic ladder.
const SCENARIO_QUESTIONS: Record<Lang, Record<string, string[]>> = {
  kk: {
    locate: [
      "«Мәтінде бұл қай жерде жазылған?»",
      "«Дәл қай сөйлемде айтылған?»",
      "«Сен оны қайдан таптың?»",
    ],
    interpret: [
      "«Неге олай ойлайсың?»",
      "«Мәтіндегі қай сөз осыны айтады?»",
      "«Бұл сөйлем не дегені?»",
    ],
    evaluate: [
      "«Бұл факт пе, пікір ме?»",
      "«Авторға сенуге бола ма?»",
      "«Кім бұлай айтқан және неге?»",
    ],
    default: [
      "«Мәтіннен қай жерде жазылған?»",
      "«Неге олай ойлайсың?»",
      "«Дәлелі қандай?»",
    ],
  },
  ru: {
    locate: [
      "«Где это написано в тексте?»",
      "«В каком именно предложении?»",
      "«Откуда ты это взял?»",
    ],
    interpret: [
      "«Почему ты так думаешь?»",
      "«Какие слова текста на это указывают?»",
      "«Что значит это предложение?»",
    ],
    evaluate: [
      "«Это факт или мнение?»",
      "«Можно ли верить автору?»",
      "«Кто так говорит и зачем?»",
    ],
    default: [
      "«Где это написано в тексте?»",
      "«Почему ты так думаешь?»",
      "«Какое доказательство?»",
    ],
  },
  en: {
    locate: [
      "“Where is this written in the text?”",
      "“In which exact sentence?”",
      "“Where did you get that from?”",
    ],
    interpret: [
      "“Why do you think so?”",
      "“Which words in the text point to this?”",
      "“What does this sentence mean?”",
    ],
    evaluate: [
      "“Is it a fact or an opinion?”",
      "“Can the author be trusted?”",
      "“Who says this, and why?”",
    ],
    default: [
      "“Where is this written in the text?”",
      "“Why do you think so?”",
      "“What is the evidence?”",
    ],
  },
};

/**
 * The 5-minute pair card text for the STRONGER partner: they may
 * only ask ladder-style questions about the focus skill and never
 * say the answer.
 */
export function pairScenario(lang: Lang, skill: string): string {
  const qs = SCENARIO_QUESTIONS[lang][skill] ?? SCENARIO_QUESTIONS[lang].default;
  if (lang === "kk") {
    return (
      "Сен бұл жұпта күштісің: жауапты айтпай, тек сұрақ қой. " +
      `Мына сатыдан таңда: ${qs[0]} ${qs[1]} ${qs[2]} ` +
      "Жұптас жауап бере алмаса — келесі сұраққа көш. " +
      "Уақытың — 5 минут."
    );
  }
  return (
    "Ты в этой паре сильный: не говори ответ, задавай только вопросы. " +
    `Выбирай из лестницы: ${qs[0]} ${qs[1]} ${qs[2]} ` +
    "Если напарник не может ответить — переходи к следующему вопросу. " +
    "У вас 5 минут."
  );
}

// ---------- strings (Kazakh first, rural-first) ----------

export const PAIR_STRINGS: Record<Lang, Record<string, string>> = {
  kk: {
    title: "Көмек-жұптар",
    subtitle: "факттан күшті + факттан әлсіз",
    form: "Жұптарды құру",
    pairCard: "Жұп картасы",
    scenarioTitle: "Күшті оқушының жоспары",
    minutes5: "5 минут",
    nobody: "оқушы жоқ",
    leftover: "мұғалімен жұмыс істейді",
    strong: "күшті",
    weak: "әлсіз",
    ask: "сұрақ қой",
    neverTell: "жауапты айтпа",
  },
  ru: {
    title: "Пары «Көмек»",
    subtitle: "сильный в фактах + слабый в фактах",
    form: "Собрать пары",
    pairCard: "Карточка пары",
    scenarioTitle: "План сильного партнёра",
    minutes5: "5 минут",
    nobody: "нет учеников",
    leftover: "работает с учителем",
    strong: "сильный",
    weak: "слабый",
    ask: "задай вопрос",
    neverTell: "не говори ответ",
  },
  en: {
    title: "Komek pairs",
    subtitle: "strong with facts + weak with facts",
    form: "Form pairs",
    pairCard: "Pair card",
    scenarioTitle: "The stronger partner's plan",
    minutes5: "5 minutes",
    nobody: "no students",
    leftover: "works with the teacher",
    strong: "strong",
    weak: "weak",
    ask: "ask a question",
    neverTell: "never tell the answer",
  },
};
