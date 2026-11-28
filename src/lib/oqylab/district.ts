import type { Bi, Lang, Skill } from "./schema";
import { SKILL_KEYS } from "./engine";

// ============================================================
// OqyLab district view (admin lane, B2G) — schools and skills,
// never children. Every number here is a SHARE of students
// (0–100 ints summing to 100 per skill), fully anonymised:
// no names, no classes, no individuals — the privacy contract
// promised to the akimat. Twin Classes: one city class + one
// village class work the same packs for 4 weeks; we watch the
// GAP, not the ranking.
// ============================================================

/** Share of students per skill: below L2 / L2–4 / above L4 (ints, sum 100). */
export type SkillShares = { belowL2: number; l2to4: number; above4: number };

export interface DistrictSchool {
  id: string;
  name: Bi;
  profile: Bi;
  students: number;
  skills: Record<Skill, SkillShares>;
  northStarDelta: number; // pp change in the L2+ share this term (demo)
}

// ---------- 3 deterministic DEMO schools ----------
// The story: city QCS-model school is healthy-ish, the crowded
// Astana school is worse, the Korgalzhyn village school is the
// weakest — but its north-star delta is the biggest (villages
// grow faster from a low base when they get the same practice).

export const DISTRICT_SCHOOLS: DistrictSchool[] = [
  {
    id: "qcs-city",
    name: {
      kk: "QCS үлгісіндегі қалалық мектеп (Астана)",
      ru: "Городская школа по образцу QCS (Астана)",
      en: "City school on the QCS model (Astana)",
    },
    profile: { kk: "қала · үлгілік сыныптар", ru: "город · образцовые классы", en: "city · model classes" },
    students: 96,
    skills: {
      locate: { belowL2: 18, l2to4: 60, above4: 22 },
      interpret: { belowL2: 34, l2to4: 52, above4: 14 },
      evaluate: { belowL2: 41, l2to4: 47, above4: 12 },
    },
    northStarDelta: 9,
  },
  {
    id: "astana-crowded",
    name: {
      kk: "Астанадағы толық сынып мектебі (47 оқушы)",
      ru: "Переполненная школа Астаны (47 учеников)",
      en: "Overcrowded school in Astana (47 students)",
    },
    profile: {
      kk: "қала · толық сыныптар",
      ru: "город · переполненные классы",
      en: "city · overcrowded classes",
    },
    students: 846,
    skills: {
      locate: { belowL2: 31, l2to4: 56, above4: 13 },
      interpret: { belowL2: 46, l2to4: 46, above4: 8 },
      evaluate: { belowL2: 55, l2to4: 38, above4: 7 },
    },
    northStarDelta: 6,
  },
  {
    id: "korgalzhyn-village",
    name: {
      kk: "Коргалжын ауылдық мектебі (Ақмола)",
      ru: "Коргалжинская сельская школа (Акмола)",
      en: "Korgalzhyn village school (Akmola)",
    },
    profile: {
      kk: "ауыл · Коргалжын ауданы",
      ru: "село · Коргалжинский район",
      en: "village · Korgalzhyn district",
    },
    students: 61,
    skills: {
      locate: { belowL2: 44, l2to4: 49, above4: 7 },
      interpret: { belowL2: 58, l2to4: 38, above4: 4 },
      evaluate: { belowL2: 63, l2to4: 33, above4: 4 },
    },
    northStarDelta: 11,
  },
];

// ---------- student-weighted aggregate ----------

/**
 * Student-weighted average of the skill shares across schools,
 * rounded ints re-normalised so every skill triple sums to 100.
 * Weighting matters: the 846-student school must dominate a
 * simple 3-way average (tested).
 */
export function districtAggregate(
  schools: DistrictSchool[]
): Record<Skill, SkillShares> {
  const out = {} as Record<Skill, SkillShares>;
  const total = schools.reduce((s, x) => s + x.students, 0);
  for (const k of SKILL_KEYS) {
    if (total <= 0) {
      out[k] = { belowL2: 0, l2to4: 0, above4: 0 };
      continue;
    }
    const weighted = (key: keyof SkillShares) =>
      schools.reduce((s, x) => s + x.skills[k][key] * x.students, 0) / total;
    const t: SkillShares = {
      belowL2: Math.round(weighted("belowL2")),
      l2to4: Math.round(weighted("l2to4")),
      above4: Math.round(weighted("above4")),
    };
    out[k] = renormalize(t);
  }
  return out;
}

/** Repair rounding drift so belowL2 + l2to4 + above4 === 100 exactly. */
function renormalize(t: SkillShares): SkillShares {
  const keys: Array<keyof SkillShares> = ["belowL2", "l2to4", "above4"];
  let sum = t.belowL2 + t.l2to4 + t.above4;
  if (sum === 100) return t;
  // adjust the largest band first (smallest relative distortion)
  const largest = keys.reduce((a, b) => (t[b] > t[a] ? b : a));
  t[largest] = Math.max(0, t[largest] + (100 - sum));
  sum = t.belowL2 + t.l2to4 + t.above4;
  if (sum !== 100) t.l2to4 = Math.max(0, t.l2to4 + (100 - sum));
  return t;
}

// ---------- Twin Classes (4-week demo) ----------

export interface TwinDelta {
  schoolId: string;
  entry: Record<Skill, number>; // % of kids at L2+ at week 0
  exit: Record<Skill, number>; // % of kids at L2+ at week 4
  delta: Record<Skill, number>; // exit − entry
  n: number;
}

function twinOf(
  schoolId: string,
  n: number,
  entry: Record<Skill, number>,
  exit: Record<Skill, number>
): TwinDelta {
  const delta = {} as Record<Skill, number>;
  for (const k of SKILL_KEYS) delta[k] = exit[k] - entry[k];
  return { schoolId, entry, exit, delta, n };
}

/**
 * 4-week Twin Classes demo: city (qcs-city, n=28) vs village
 * (korgalzhyn-village, n=24). The village starts far lower and
 * grows MORE on every skill — the gap closes, which is the whole
 * point of the demo (same packs, same 4 weeks, no ranking).
 * The village evaluate exit is calibrated to 44 so the story
 * holds on every skill (city +14 vs village +15 on evaluate).
 */
export const TWIN_DEMO: TwinDelta[] = [
  twinOf(
    "qcs-city",
    28,
    { locate: 62, interpret: 48, evaluate: 41 },
    { locate: 74, interpret: 61, evaluate: 55 }
  ),
  twinOf(
    "korgalzhyn-village",
    24,
    { locate: 44, interpret: 33, evaluate: 29 },
    { locate: 58, interpret: 47, evaluate: 44 }
  ),
];

/**
 * Twin report — convention: twins[0] is the city twin, twins[1]
 * the village twin (the order TWIN_DEMO is authored in).
 * gapClosed[skill] = how many pp the city−village gap narrowed
 * over the 4 weeks (positive number), or 0 when it did not narrow.
 */
export function twinReport(twins: TwinDelta[]): {
  city: TwinDelta;
  village: TwinDelta;
  gapClosed: Record<Skill, number>;
  caution: Bi;
} {
  const city = twins[0];
  const village = twins[1];
  const gapClosed = {} as Record<Skill, number>;
  for (const k of SKILL_KEYS) {
    const entryGap = (city?.entry[k] ?? 0) - (village?.entry[k] ?? 0);
    const exitGap = (city?.exit[k] ?? 0) - (village?.exit[k] ?? 0);
    gapClosed[k] = exitGap < entryGap ? entryGap - exitGap : 0;
  }
  return {
    city,
    village,
    gapClosed,
    caution: {
      kk: "n кіші — бұл сигнал, дәлел емес",
      ru: "n мал — это сигнал, не доказательство",
      en: "n is small — this is a signal, not proof",
    },
  };
}

// ---------- strings (Kazakh first) ----------

export const DISTRICT_STRINGS: Record<Lang, Record<string, string>> = {
  kk: {
    title: "Аудан көрінісі",
    subtitle: "жеке емес: мектептер мен дағдылар, бала емес",
    demo: "демо-деректер",
    belowL2: "2-деңгейден төмен",
    l2to4: "2–4 деңгей",
    above4: "4-деңгейден жоғары",
    northStar: "2+ деңгейге көтерілген балалар үлесі",
    twin: "Егіз сыныптар",
    entry: "кіру",
    exit: "шығу",
    delta: "өсу",
    weeks: "4 апта",
    gapClosed: "алшақтық азайды",
    caution: "n кіші — бұл сигнал, дәлел емес",
    students: "оқушы",
  },
  ru: {
    title: "Сводка по округу",
    subtitle: "обезличенно: школы и навыки, не дети",
    demo: "демо-данные",
    belowL2: "ниже уровня 2",
    l2to4: "уровни 2–4",
    above4: "выше уровня 4",
    northStar: "доля детей, поднявшихся до уровня 2+",
    twin: "Классы-близнецы",
    entry: "вход",
    exit: "выход",
    delta: "прирост",
    weeks: "4 недели",
    gapClosed: "разрыв сократился",
    caution: "n мал — это сигнал, не доказательство",
    students: "учеников",
  },
  en: {
    title: "District overview",
    subtitle: "anonymized: schools and skills, not children",
    demo: "demo data",
    belowL2: "below level 2",
    l2to4: "levels 2–4",
    above4: "above level 4",
    northStar: "share of children who have moved up to level 2+",
    twin: "Twin classes",
    entry: "entry",
    exit: "exit",
    delta: "growth",
    weeks: "4 weeks",
    gapClosed: "the gap narrowed",
    caution: "n is small — this is a signal, not proof",
    students: "students",
  },
};
