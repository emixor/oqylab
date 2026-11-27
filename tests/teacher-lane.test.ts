// ============================================================
// Teacher-lane tests (Task C) — projector «Зал», KomekPeer
// pairs, SMS-Ойлан simulator and the parent report card.
// Pure functions: deterministic, no network, no DB.
// ============================================================

import { describe, expect, test } from "bun:test";
import {
  duelQuestions,
  duelScore,
  HALL_STRINGS,
  LESSON_PHASES,
  phaseAt,
  phaseTotal,
  tallyVotes,
} from "../src/lib/oqylab/hall";
import {
  makePairs,
  pairScenario,
  PAIR_STRINGS,
  type PairStudent,
} from "../src/lib/oqylab/pairs";
import {
  buildSmsCard,
  parseSmsReply,
  smsDailyCard,
  smsHint,
  SMS_MAX,
  smsSlice,
  SMS_STRINGS,
} from "../src/lib/oqylab/sms";
import {
  parentCard,
  PARENT_STRINGS,
  skillShare,
  telegramText,
  weakestSkillName,
  whatsappUrl,
  type ParentInput,
} from "../src/lib/oqylab/parentReport";
import type {
  Pack,
  Question,
  QuestionKind,
} from "../src/lib/oqylab/schema";

// ---------- fixtures ----------

function fakeQuestion(id: string, kind: QuestionKind, opts: boolean): Question {
  return {
    id,
    skill: "locate",
    kind,
    level: 2,
    prompt: { kk: "Сұрақ", ru: "Вопрос" },
    ...(opts
      ? {
          options: [
            { id: "A", text: { kk: "a", ru: "a" } },
            { id: "B", text: { kk: "b", ru: "b" } },
          ],
          correct: "A",
        }
      : {}),
    hints: [
      { kk: "h", ru: "h" },
      { kk: "h", ru: "h" },
      { kk: "h", ru: "h" },
    ],
  } as unknown as Question;
}

const student = (
  id: string,
  name: string,
  locate: number,
  interpret: number,
  evaluate: number
): PairStudent => ({ id, name, theta: { locate, interpret, evaluate } });

// word helpers for length-exact SMS fixtures
const sentence = (word: string, n: number) =>
  `${Array(n).fill(word).join(" ")}.`;

// ============================================================
// hall — projector mode
// ============================================================

describe("hall — 15-minute lesson arc", () => {
  test("LESSON_PHASES matches the spec table and totals 15 minutes", () => {
    expect(LESSON_PHASES).toEqual([
      { id: "read", min: 5 },
      { id: "think", min: 3 },
      { id: "evidence", min: 4 },
      { id: "discuss", min: 3 },
    ]);
    expect(phaseTotal()).toBe(15);
    expect(
      LESSON_PHASES.reduce((s, p) => s + p.min, 0)
    ).toBe(phaseTotal());
  });

  test("phaseAt boundaries: 0 read, 300 think, 480 evidence, 720 discuss, 900 null", () => {
    expect(phaseAt(0)).toEqual({ index: 0, id: "read", remaining: 300, elapsed: 0 });
    expect(phaseAt(300).id).toBe("think");
    expect(phaseAt(480).id).toBe("evidence");
    expect(phaseAt(720).id).toBe("discuss");
    expect(phaseAt(900).id).toBe(null);
  });

  test("phaseAt counts remaining/elapsed inside each phase", () => {
    expect(phaseAt(299)).toEqual({ index: 0, id: "read", remaining: 1, elapsed: 299 });
    expect(phaseAt(300)).toEqual({ index: 1, id: "think", remaining: 180, elapsed: 0 });
    expect(phaseAt(310)).toEqual({ index: 1, id: "think", remaining: 170, elapsed: 10 });
    expect(phaseAt(480)).toEqual({ index: 2, id: "evidence", remaining: 240, elapsed: 0 });
    expect(phaseAt(720)).toEqual({ index: 3, id: "discuss", remaining: 180, elapsed: 0 });
    expect(phaseAt(899)).toEqual({ index: 3, id: "discuss", remaining: 1, elapsed: 179 });
    expect(phaseAt(900)).toEqual({ index: -1, id: null, remaining: 0, elapsed: 900 });
    expect(phaseAt(2000).id).toBe(null);
  });

  test("negative elapsed clamps to the start of reading", () => {
    expect(phaseAt(-10).id).toBe("read");
    expect(phaseAt(-10).remaining).toBe(300);
  });
});

describe("hall — row voting", () => {
  test("tallyVotes: more total votes wins, tie → 0", () => {
    expect(tallyVotes([3, 1, 0, 0], [1, 0, 2, 0])).toEqual({ winner: 1, total: 7 });
    expect(tallyVotes([0, 1], [2, 2])).toEqual({ winner: 2, total: 5 });
    expect(tallyVotes([2, 0], [1, 1])).toEqual({ winner: 0, total: 4 });
    expect(tallyVotes([], [])).toEqual({ winner: 0, total: 0 });
  });
});

describe("hall — duel questions", () => {
  test("exactly 4, choice/check with options preferred, stable by id", () => {
    const pack = {
      id: "hall-pack",
      version: 2,
      title: { kk: "Мәтін", ru: "Текст" },
      blocks: [],
      questions: [
        fakeQuestion("q1", "choice", true),
        fakeQuestion("q2", "numeric", false),
        fakeQuestion("q3", "check", true),
        fakeQuestion("q4", "open", false),
        fakeQuestion("q5", "choice", true),
        fakeQuestion("q6", "evidence", false),
      ],
    } as unknown as Pack;
    const qs = duelQuestions(pack);
    expect(qs).toHaveLength(4);
    expect(qs.map((x) => x.id)).toEqual(["q1", "q3", "q5", "q2"]);
  });

  test("choice WITHOUT options is not preferred", () => {
    const pack = {
      id: "p2",
      version: 2,
      title: { kk: "Мәтін", ru: "Текст" },
      blocks: [],
      questions: [
        fakeQuestion("q7", "choice", false),
        fakeQuestion("q8", "choice", true),
      ],
    } as unknown as Pack;
    expect(duelQuestions(pack).map((x) => x.id)).toEqual(["q8", "q7"]);
  });

  test("fewer than 4 choice/check → topped up with other kinds", () => {
    const pack = {
      id: "p3",
      version: 2,
      title: { kk: "Мәтін", ru: "Текст" },
      blocks: [],
      questions: [
        fakeQuestion("c1", "choice", true),
        fakeQuestion("c2", "choice", true),
        fakeQuestion("n1", "numeric", false),
        fakeQuestion("n2", "numeric", false),
        fakeQuestion("o1", "open", false),
      ],
    } as unknown as Pack;
    expect(duelQuestions(pack).map((x) => x.id)).toEqual(["c1", "c2", "n1", "n2"]);
  });

  test("pack with <4 questions returns what exists", () => {
    const pack = {
      id: "p4",
      version: 2,
      title: { kk: "Мәтін", ru: "Текст" },
      blocks: [],
      questions: [fakeQuestion("c1", "choice", true), fakeQuestion("o1", "open", false)],
    } as unknown as Pack;
    const qs = duelQuestions(pack);
    expect(qs).toHaveLength(2);
    expect(qs.map((x) => x.id)).toEqual(["c1", "o1"]);
  });
});

describe("hall — duel score", () => {
  test("sums per-row correct rounds", () => {
    expect(duelScore([])).toEqual({ row1: 0, row2: 0 });
    expect(
      duelScore([
        { row1Correct: true, row2Correct: false },
        { row1Correct: false, row2Correct: true },
        { row1Correct: true, row2Correct: true },
      ])
    ).toEqual({ row1: 2, row2: 2 });
    expect(
      duelScore([
        { row1Correct: true, row2Correct: false },
        { row1Correct: true, row2Correct: false },
        { row1Correct: false, row2Correct: true },
      ])
    ).toEqual({ row1: 2, row2: 1 });
  });
});

// ============================================================
// pairs — KomekPeer
// ============================================================

describe("pairs — deterministic pairing", () => {
  const four = [
    student("aig", "Айгерім", 5.0, 4.0, 3.0), // total 12, best locate
    student("nur", "Нұрлан", 1.5, 3.0, 2.0), // total 6.5, weakest overall
    student("dau", "Дәулет", 4.5, 2.0, 2.5), // total 9
    student("sal", "Салтанат", 2.0, 3.5, 3.0), // total 8.5
  ];

  test("strong-in-locate paired with weak-in-locate on the weakest student", () => {
    const { pairs, leftover } = makePairs(four);
    expect(pairs).toHaveLength(2);
    expect(leftover).toEqual([]);
    expect(pairs[0].a).toBe("aig"); // strongest in locate
    expect(pairs[0].b).toBe("nur"); // weakest overall, weakest in locate
    expect(pairs[0].skill).toBe("locate");
    expect(pairs[0].note).toContain("Айгерім");
    expect(pairs[0].note).toContain("Нұрлан");
  });

  test("everyone is placed exactly once, nobody pairs with themselves", () => {
    const { pairs, leftover } = makePairs(four);
    const placed = pairs.flatMap((p) => [p.a, p.b]).concat(leftover);
    expect(placed.sort()).toEqual(["aig", "dau", "nur", "sal"]);
    for (const p of pairs) expect(p.a === p.b).toBe(false);
  });

  test("stable: same input → same output, input order does not matter", () => {
    const a = makePairs(four);
    const b = makePairs(four);
    const reversed = makePairs([...four].reverse());
    expect(b).toEqual(a);
    expect(reversed).toEqual(a);
  });

  test("odd roster → exactly one leftover", () => {
    const five = [...four, student("eri", "Ерлан", 3.0, 3.0, 3.0)];
    const { pairs, leftover } = makePairs(five);
    expect(pairs).toHaveLength(2);
    expect(leftover).toEqual(["eri"]);
    const placed = pairs.flatMap((p) => [p.a, p.b]).concat(leftover);
    expect(placed.sort()).toEqual(["aig", "dau", "eri", "nur", "sal"]);
  });

  test("fewer than 2 students → all leftover", () => {
    expect(makePairs([])).toEqual({ pairs: [], leftover: [] });
    expect(makePairs([student("solo", "Жан", 2, 2, 2)])).toEqual({
      pairs: [],
      leftover: ["solo"],
    });
  });
});

describe("pairs — the 5-minute pair card", () => {
  test("kk: the stronger partner asks questions only («тек сұрақ»)", () => {
    const s = pairScenario("kk", "locate");
    expect(s).toContain("тек сұрақ");
    expect(s).toContain("5 минут");
    expect(s).toContain("Мәтінде бұл қай жерде жазылған?");
  });

  test("ru: «только вопрос», never tell the answer", () => {
    const s = pairScenario("ru", "evaluate");
    expect(s).toContain("только вопрос");
    expect(s).toContain("5 минут");
    expect(s).toContain("Это факт или мнение?");
  });

  test("unknown skill falls back to the generic ladder", () => {
    expect(pairScenario("kk", "whatever")).toContain("тек сұрақ");
    expect(pairScenario("ru", "whatever")).toContain("только вопрос");
  });
});

// ============================================================
// sms — SMS-Ойлан simulator
// ============================================================

describe("sms — slicing", () => {
  test("short text passes through unchanged", () => {
    expect(smsSlice("Қысқа мәтін.")).toBe("Қысқа мәтін.");
  });

  test("long text → first ~2 sentences when they fit the limit", () => {
    const s1 = sentence("алма", 20); // 100 chars
    const s2 = sentence("алмұрт", 6); // 42 chars
    const s3 = sentence("өрік", 20); // 100 chars
    const out = smsSlice(`${s1} ${s2} ${s3}`);
    expect(out).toBe(`${s1} ${s2}`); // 143 chars, no ellipsis
    expect(out).not.toContain("…");
  });

  test("oversized single sentence → word-boundary cut + «…»", () => {
    const out = smsSlice(sentence("алма", 100)); // 500 chars, one sentence
    expect(out.endsWith("…")).toBe(true);
    expect(out.length).toBeLessThanOrEqual(151); // 150 + ellipsis
    expect(out.slice(0, -1).endsWith(" ")).toBe(false); // cut at a word edge
    expect(out.startsWith("алма")).toBe(true);
  });
});

describe("sms — the 3-message card", () => {
  test("exactly 3 chunks, every one ≤ SMS_MAX, kk", () => {
    const chunks = buildSmsCard(
      sentence("алма", 100),
      sentence("сұрақ", 40),
      "kk"
    );
    expect(chunks).toHaveLength(3);
    for (const c of chunks) expect(c.length).toBeLessThanOrEqual(SMS_MAX);
    expect(chunks[1]).toContain("Жауап");
    expect(chunks[2]).toBe("…"); // reply placeholder
  });

  test("exactly 3 chunks, every one ≤ SMS_MAX, ru", () => {
    const chunks = buildSmsCard(
      sentence("текст", 60),
      sentence("вопрос", 40),
      "ru"
    );
    expect(chunks).toHaveLength(3);
    for (const c of chunks) expect(c.length).toBeLessThanOrEqual(SMS_MAX);
    expect(chunks[1]).toContain("Ответ");
  });

  test("short text and prompt are kept whole", () => {
    const chunks = buildSmsCard("Қысқа мәтін.", "Басты ой не?", "kk");
    expect(chunks[0]).toBe("Қысқа мәтін.");
    expect(chunks[1]).toBe("Басты ой не? Жауап: 1A түрінде жібер.");
  });

  test("daily card: pack title leads message 1, still ≤160", () => {
    const chunks = smsDailyCard(
      { title: { kk: "Күн мәтіні", ru: "Текст дня" } },
      { prompt: { kk: "Басты ой не?", ru: "Главная мысль?" } },
      sentence("алма", 100),
      "kk"
    );
    expect(chunks).toHaveLength(3);
    for (const c of chunks) expect(c.length).toBeLessThanOrEqual(SMS_MAX);
    expect(chunks[0].startsWith("Күн мәтіні")).toBe(true);
    expect(chunks[1]).toContain("Жауап");
  });
});

describe("sms — reply parsing", () => {
  test("latin, case-insensitive", () => {
    expect(parseSmsReply("1B 2a")).toEqual([
      { q: 1, letter: "B" },
      { q: 2, letter: "A" },
    ]);
  });

  test("cyrillic а-д map by alphabet position (б→B, в→C)", () => {
    expect(parseSmsReply("1б 2В 3 x")).toEqual([
      { q: 1, letter: "B" },
      { q: 2, letter: "C" },
    ]);
    expect(parseSmsReply("2д")).toEqual([{ q: 2, letter: "E" }]);
  });

  test("any separators, garbage ignored", () => {
    expect(parseSmsReply("1a,2г")).toEqual([
      { q: 1, letter: "A" },
      { q: 2, letter: "D" },
    ]);
    expect(parseSmsReply("сәлем 99 zz 12")).toEqual([]);
    expect(parseSmsReply("")).toEqual([]);
  });

  test("first answer per question wins", () => {
    expect(parseSmsReply("1A 1B")).toEqual([{ q: 1, letter: "A" }]);
  });
});

describe("sms — hint", () => {
  test("short hint unchanged", () => {
    expect(smsHint("Мәтіндегі 2-сөйлемге қара.", "kk")).toBe(
      "Мәтіндегі 2-сөйлемге қара."
    );
  });

  test("never exceeds 160 chars", () => {
    const long = "жолдама ".repeat(100);
    const out = smsHint(long, "kk");
    expect(out.length).toBeLessThanOrEqual(SMS_MAX);
    expect(out.endsWith("…")).toBe(true);
    // exactly at the limit stays whole, one char over gets cut
    expect(smsHint("а".repeat(160), "ru").length).toBe(160);
    expect(smsHint("а".repeat(161), "ru").length).toBeLessThanOrEqual(160);
  });
});

// ============================================================
// parentReport — the parent card
// ============================================================

describe("parentReport — scales", () => {
  test("skillShare: θ1→0.0, θ6→4.0, 1 decimal", () => {
    expect(skillShare(1)).toBe(0);
    expect(skillShare(6)).toBe(4);
    expect(skillShare(2)).toBe(0.8);
    expect(skillShare(3.5)).toBe(2);
    expect(skillShare(4.25)).toBe(2.6);
  });

  test("weakestSkillName with deterministic tie-break", () => {
    const theta = { locate: 2, interpret: 2, evaluate: 5 };
    expect(weakestSkillName(theta, "kk")).toBe("факт табу"); // tie → locate
    expect(weakestSkillName(theta, "ru")).toBe("поиск факта");
    expect(weakestSkillName({ locate: 5, interpret: 4, evaluate: 2 }, "ru")).toBe("оценка");
  });
});

describe("parentReport — the card", () => {
  const input: ParentInput = {
    firstName: "Айгерім",
    theta: { locate: 5, interpret: 4, evaluate: 2 },
    diagBefore: { locate: 30, interpret: 50, evaluate: 40 },
    diagAfter: { locate: 75, interpret: 55, evaluate: 50 },
    streak: 3,
  };

  test("contains the first name and the weakest skill in both langs", () => {
    const kk = parentCard(input, "kk");
    const ru = parentCard(input, "ru");
    expect(kk).toContain("Айгерім");
    expect(ru).toContain("Айгерім");
    expect(kk).toContain("бағалау"); // weakest = evaluate
    expect(ru).toContain("оценка");
  });

  test("contains one concrete ask-tonight question", () => {
    expect(parentCard(input, "kk")).toContain("Бұл факт пе, пікір ме?");
    expect(parentCard(input, "ru")).toContain("Это факт или мнение?");
  });

  test("diagnostic growth rendered on the /4 scale (30→75 ⇒ 1.2 → 3.0)", () => {
    expect(parentCard(input, "ru")).toContain("1.2 → 3.0");
    expect(parentCard(input, "kk")).toContain("1.2 → 3.0");
  });

  test("never compares with other children", () => {
    const forbidden = /лучше всех|сыныпта|чем остальные|қалған/;
    expect(parentCard(input, "kk")).not.toMatch(forbidden);
    expect(parentCard(input, "ru")).not.toMatch(forbidden);
  });

  test("without diagnostics the streak leads the good news", () => {
    const noDiag: ParentInput = {
      firstName: "Асхат",
      theta: { locate: 2.5, interpret: 5, evaluate: 4.5 },
      diagBefore: null,
      diagAfter: null,
      streak: 7,
    };
    const kk = parentCard(noDiag, "kk");
    const ru = parentCard(noDiag, "ru");
    expect(kk).toContain("7 күн");
    expect(ru).toContain("7 дней");
    expect(kk).toContain("факт табу");
    expect(ru).toContain("поиск факта");
  });

  test("no diagnostics and no streak still names the child", () => {
    const bare: ParentInput = {
      firstName: "Дана",
      theta: { locate: 3, interpret: 3, evaluate: 3 },
      diagBefore: null,
      diagAfter: null,
      streak: 0,
    };
    expect(parentCard(bare, "kk")).toContain("Дана");
    expect(parentCard(bare, "ru")).toContain("Дана");
  });
});

describe("parentReport — sharing", () => {
  test("whatsappUrl is a wa.me link with URI-encoded text", () => {
    const card = parentCard(
      {
        firstName: "Айгерім",
        theta: { locate: 5, interpret: 4, evaluate: 2 },
        diagBefore: null,
        diagAfter: null,
        streak: 2,
      },
      "ru"
    );
    const url = whatsappUrl(card);
    expect(url.startsWith("https://wa.me/?text=")).toBe(true);
    expect(url).toBe("https://wa.me/?text=" + encodeURIComponent(card));
    expect(url).toMatch(/%/); // encoded, not raw Cyrillic
    expect(decodeURIComponent(url.slice("https://wa.me/?text=".length))).toBe(card);
  });

  test("telegramText keeps the text verbatim for copy", () => {
    expect(telegramText("Сәлем!")).toBe("Сәлем!");
  });
});

// ============================================================
// strings parity — kk/ru expose the same non-empty keys
// ============================================================

describe("teacher-lane strings", () => {
  const bundles = [
    ["HALL", HALL_STRINGS],
    ["PAIR", PAIR_STRINGS],
    ["SMS", SMS_STRINGS],
    ["PARENT", PARENT_STRINGS],
  ] as const;

  test("kk and ru expose identical, non-empty key sets", () => {
    for (const [, s] of bundles) {
      const kk = Object.keys(s.kk).sort();
      const ru = Object.keys(s.ru).sort();
      expect(ru).toEqual(kk);
      for (const v of Object.values(s.kk)) expect(v.length).toBeGreaterThan(0);
      for (const v of Object.values(s.ru)) expect(v.length).toBeGreaterThan(0);
    }
  });

  test("required keys present with the spec'd sizes", () => {
    expect(Object.keys(HALL_STRINGS.kk)).toHaveLength(26);
    expect(Object.keys(PAIR_STRINGS.kk)).toHaveLength(12);
    expect(Object.keys(SMS_STRINGS.kk)).toHaveLength(11);
    expect(Object.keys(PARENT_STRINGS.kk)).toHaveLength(8);
    expect(Object.keys(HALL_STRINGS.kk)).toContain("projectorHint");
    expect(Object.keys(HALL_STRINGS.kk)).toContain("lessonPlan");
    expect(Object.keys(PAIR_STRINGS.kk)).toContain("neverTell");
    expect(Object.keys(SMS_STRINGS.kk)).toContain("wrongFormat");
    expect(Object.keys(PARENT_STRINGS.kk)).toContain("askTonight");
  });

  test("no emojis anywhere", () => {
    const emoji = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/u;
    for (const [, s] of bundles) {
      for (const v of [...Object.values(s.kk), ...Object.values(s.ru)]) {
        expect(emoji.test(v)).toBe(false);
      }
    }
  });
});
