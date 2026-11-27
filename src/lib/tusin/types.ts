// TÜSIN — core domain types
// One content format, one skill model, one class memory — shared by all six surfaces.

export type Lang = "kk" | "ru" | "en";
export type ContentLang = "kk" | "ru"; // texts exist in Kazakh and Russian only

/** PISA skill ids — the SAME ids everywhere: paper, home, projector, reports. */
export type SkillId = "find" | "infer" | "evaluate" | "math";

export type CompetencyTag =
  | "explicit_info"
  | "main_idea"
  | "vocab_in_context"
  | "inference"
  | "fact_vs_opinion"
  | "connect_across_text"
  | "source_reliability"
  | "apply_to_life";

export type TrapId =
  | "number_magnet"      // grabbed the number from the wrong paragraph
  | "synonym_swap"
  | "opinion_in_fact_costume"
  | "wrong_paragraph"
  | "half_truth"         // true but not what was asked
  | "first_match_stop"   // stopped at the first matching word
  | "unit_slip"
  | "weekday_weekend_mixup"
  | "advert_as_rule"
  | "author_voice_blur"
  | "too_broad"
  | "too_narrow"
  | "negation_miss";

export type Genre =
  | "notice"
  | "timetable"
  | "bill"
  | "news"
  | "instruction"
  | "letter"
  | "chart"
  | "essay";

export interface Sentence {
  id: number;          // 1-based, printed on the sheet
  text: string;
}

export interface Option {
  id: "A" | "B" | "C" | "D";
  text: string;
  /** true only on the single correct option; absent = wrong. */
  correct?: boolean;
  trapId?: TrapId;     // every WRONG option must carry a named trap
  whyTempting?: string; // teacher-only explanation
}

export interface LadderRung {
  /** Never contains the answer. Enforced by the Ladder Leak Test. */
  text: string;
}

export type TaskKind = "mcq" | "open" | "numeric" | "evidence_pick";

export interface Task {
  id: string;
  skill: SkillId;
  tags: CompetencyTag[];
  kind: TaskKind;
  prompt: string;
  options?: Option[];              // mcq: 4 options, >=2 trap-tagged
  evidenceSentenceIds: number[];   // teacher-only key
  numeric?: { steps: string[]; answer: number; tolerance: number; unit?: string };
  rubric?: { 0: string; 1: string; 2: string }; // open answers — partial understanding is visible
  ladder: LadderRung[];            // 3 rungs, tied to the trap when possible
  debrief?: string;                // shown ONLY after the student succeeds
  difficulty: number;              // Elo-style seed rating 800–1600
  family?: boolean;                // the "solve aloud with a parent" question
}

export interface GlossEntry {
  word: string;
  gloss: string;       // plain explanation in the OTHER language
  exampleFromText: string;
}

export interface SmsCard {
  slice: string;       // ≤160 chars text slice
  question: string;    // ≤160 chars
  replyHint: string;   // "reply with a digit" — never the answer
  correct: 1 | 2 | 3;
}

export type ReviewStatus = "draft" | "needs_native_review" | "approved";

export interface Pack {
  id: string;                  // e.g. "stove-ru"
  plotId: string;              // links KZ and RU versions of the same plot
  lang: ContentLang;
  title: string;
  genre: Genre;
  region?: string;             // Akmola/Korgalzhyn, Astana, Almaty/Kaskelen
  sentences: Sentence[];
  tasks: Task[];
  glossary: GlossEntry[];
  familyQuestion?: Task;
  smsCard?: SmsCard;
  meta: {
    author: "human" | "ai_draft";
    reviewedBy?: string;
    reviewStatus: ReviewStatus;
    readingLevel: 7 | 8 | 9;
    words: number;
    track: "education" | "eco" | "travel";
    license: string;
    seed?: boolean;
  };
}

/** A student pseudonym — NEVER a real name on any server or QR. */
export interface Pseudonym {
  code: string;        // e.g. "Бүркіт-14" / QR content
  avatar: string;      // ink glyph name
}

export interface TaskResult {
  taskId: string;
  skill: SkillId;
  correct: boolean;
  trapId?: TrapId;
  rubricScore?: 0 | 1 | 2;   // open answers
  ladderUsed: boolean;
  selfCorrected: boolean;    // climbed the ladder and fixed it alone
  evidencePicked: number[];  // sentence ids the student marked
  confidence?: "unsure" | "ok" | "sure";
}

export interface Attempt {
  id: string;
  pseudo: string;
  packId: string;
  results: TaskResult[];
  source: "paper" | "home" | "projector" | "duel" | "diagnostic_entry" | "diagnostic_exit" | "demo";
  ts: number;
}

export interface ClassInfo {
  id: string;
  name: string;
  lang: ContentLang;
  region: string;
  pseudonyms: string[];
  isDemo?: boolean;      // jury mode class — always badged DEMO
  createdAt: number;
}

export interface SkillRating {
  find: number; infer: number; evaluate: number; math: number; // 0–100 display scale
}

export interface StudentProfile {
  id: string;
  pseudo: string;
  lang: ContentLang;
  ratings: SkillRating;
  trapCounters: Partial<Record<TrapId, number>>;
  streak: number;
  badges: string[];
  createdAt: number;
}

export type View =
  | "landing"
  | "student"
  | "teacher"
  | "paper"
  | "projector"
  | "studio"
  | "jury"
  | "sms"
  | "district"
  | "how";

export const SKILL_IDS: SkillId[] = ["find", "infer", "evaluate", "math"];

export const SKILL_LABELS: Record<Lang, Record<SkillId, string>> = {
  kk: { find: "Табу", infer: "Қорытынды", evaluate: "Бағалау", math: "Есеп" },
  ru: { find: "Найти", infer: "Вывод", evaluate: "Оценить", math: "Числа" },
  en: { find: "Find", infer: "Infer", evaluate: "Evaluate", math: "Math" },
};

export const TRAP_NAMES: Record<TrapId, Record<Lang, string>> = {
  number_magnet:     { kk: "Сан тартысы", ru: "Магнит числа", en: "Number magnet" },
  synonym_swap:      { kk: "Синоним алмасуы", ru: "Подмена синонимом", en: "Synonym swap" },
  opinion_in_fact_costume: { kk: "Пікір факт бейнесінде", ru: "Мнение в костюме факта", en: "Opinion in fact costume" },
  wrong_paragraph:   { kk: "Басқа абзац", ru: "Не тот абзац", en: "Wrong paragraph" },
  half_truth:        { kk: "Жарты ақиқат", ru: "Полуправда", en: "Half-truth" },
  first_match_stop:  { kk: "Бірінші сөзде тоқтау", ru: "Остановился на первом совпадении", en: "First-match stop" },
  unit_slip:         { kk: "Өлшем бірлігі қателесі", ru: "Ошибся в единицах", en: "Unit slip" },
  weekday_weekend_mixup: { kk: "Жұмыс күні/демалыс араласуы", ru: "Будни/выходные перепутались", en: "Weekday/weekend mixup" },
  advert_as_rule:    { kk: "Жарнама — ереже емес", ru: "Реклама как правило", en: "Advert as rule" },
  author_voice_blur: { kk: "Автор дауысы араласуы", ru: "Голос автора размыт", en: "Author voice blur" },
  too_broad:         { kk: "Тым кең", ru: "Слишком широко", en: "Too broad" },
  too_narrow:        { kk: "Тым тар", ru: "Слишком узко", en: "Too narrow" },
  negation_miss:     { kk: "Болымсыздық көрінбейді", ru: "Пропустил отрицание", en: "Negation miss" },
};
