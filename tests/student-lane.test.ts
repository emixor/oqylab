// ============================================================
// Student-lane tests (Task D) — tap dictionary «OfflinePhrase»,
// «Пікірталас» debate, MazeReader scenarios, SmartRead slider,
// TilDose retelling coach, badges and the skill tree.
// Pure functions: deterministic, no network, no DB.
// ============================================================

import { describe, expect, test } from "bun:test";
import {
  findGloss,
  glossaryForPack,
  GLOSSARY,
  GLOSSARY_STRINGS,
  normalizeWord,
  PACK_TOPICS,
  tapWord,
} from "../src/lib/oqylab/glossary";
import {
  DEBATE_STRINGS,
  judgeDefense,
  startDebate,
} from "../src/lib/oqylab/debate";
import {
  chooseNode,
  MAZES,
  MAZE_STRINGS,
  mazeById,
  startMaze,
  type MazeScenario,
} from "../src/lib/oqylab/maze";
import {
  preserveEvidence,
  simplifySentence,
  smartPackText,
  SMART_STRINGS,
  smartSentence,
} from "../src/lib/oqylab/smartread";
import {
  keyTerms,
  RETELL_STRINGS,
  scoreRetell,
} from "../src/lib/oqylab/retell";
import {
  BADGES,
  BADGE_STRINGS,
  evalBadges,
  type BadgeInput,
} from "../src/lib/oqylab/badges";
import {
  stageOf,
  STAGE_EDGES,
  TREE_PARTS,
  TREE_STRINGS,
  treeState,
} from "../src/lib/oqylab/skilltree";
import type { Pack } from "../src/lib/oqylab/schema";

// ---------- helpers / fixtures ----------

const bi = (kk: string, ru: string) => ({ kk, ru });

function fakeHints() {
  return [bi("h", "h"), bi("h", "h"), bi("h", "h")];
}

// fake pack for the debate (1 choice question + 1 open question)
const debatePack = {
  id: "debate-fake",
  version: 2,
  title: bi("Т", "Т"),
  blocks: [
    {
      id: "b1",
      type: "prose" as const,
      sentences: [
        { sid: "s1", text: bi("Қақпақ жабық болды.", "Заслонка была закрыта.") },
        { sid: "s2", text: bi("Деңгей сағатына 20 ppm өсті.", "Уровень рос на 20 ppm в час.") },
      ],
    },
  ],
  questions: [
    {
      id: "q1",
      skill: "interpret" as const,
      kind: "choice" as const,
      level: 2,
      prompt: bi("Түнде деңгей неге өсті?", "Почему за ночь вырос уровень?"),
      options: [
        { id: "A", text: bi("Қақпақ жабық болды", "Заслонка была закрыта") },
        {
          id: "B",
          text: bi("Пеш тым ыстық еді", "Печь была слишком горячей"),
          trap: "outside_knowledge" as const,
          why: bi("Мәтінде ыстық туралы айтылмаған.", "В тексте о жаре не говорится."),
        },
        {
          id: "C",
          text: bi("Терезе ашық еді", "Окно было открыто"),
          trap: "opposite" as const,
          why: bi("Керісінше: терезе ашық болса, деңгей төмендеу еді.", "Наоборот: при открытом окне уровень был бы ниже."),
        },
        {
          id: "D",
          text: bi("Көрші көмірді көп жақты", "Сосед сжёг много угля"),
          trap: "word_match" as const,
          why: bi("Мәтінде көрші жайында ештеңе жоқ.", "В тексте о соседе ничего нет."),
        },
      ],
      correct: "A",
      acceptedEvidenceSets: [["s1", "s2"]],
      hints: fakeHints(),
    },
    {
      id: "q2",
      skill: "locate" as const,
      kind: "open" as const,
      level: 1,
      prompt: bi("Ашық сұрақ", "Открытый вопрос"),
      hints: fakeHints(),
    },
  ],
} as unknown as Pack;

// fake pack for smartread + retell (prose with distinct numbers + table)
const studentPack = {
  id: "student-fake",
  version: 2,
  title: bi("Т", "Т"),
  blocks: [
    {
      id: "b1",
      type: "prose" as const,
      sentences: [
        {
          sid: "s1",
          text: bi(
            "Бастапқы деңгей 30 ppm болды және пеш 6 сағат жанды.",
            "Начальная отметка была 30 ppm, и печь горела 6 часов."
          ),
        },
        {
          sid: "s2",
          text: bi(
            "Датчик 150 ppm деңгейінен 104 нөміріне хабарлайды.",
            "Датчик сообщает на номер 104 с уровня 150 ppm."
          ),
        },
        {
          sid: "s3",
          text: bi(
            "Қыс бойы пеш үздіксіз жұмыс істеді.",
            "Всю зиму печь работала без перерыва."
          ),
        },
      ],
    },
    {
      id: "b2",
      type: "table" as const,
      title: bi("Кесте", "Таблица"),
      columns: [{ key: "a", label: bi("a", "a") }],
      rows: [{ rid: "r1", cells: [{ cid: "c1", text: bi("1", "1") }] }],
    },
  ],
  questions: [
    {
      id: "q1",
      skill: "locate" as const,
      kind: "open" as const,
      level: 1,
      prompt: bi("Сұрақ", "Вопрос"),
      hints: fakeHints(),
    },
    {
      id: "q2",
      skill: "interpret" as const,
      kind: "open" as const,
      level: 1,
      prompt: bi("Сұрақ", "Вопрос"),
      hints: fakeHints(),
    },
  ],
} as unknown as Pack;

// ============================================================
// 1. glossary — «OfflinePhrase»
// ============================================================

describe("D1 — tap dictionary (glossary)", () => {
  test("GLOSSARY has ≥30 entries, every field non-empty, keys unique", () => {
    expect(GLOSSARY.length).toBeGreaterThanOrEqual(30);
    const keys = new Set<string>();
    for (const e of GLOSSARY) {
      keys.add(e.key);
      expect(e.kk.word.length).toBeGreaterThan(0);
      expect(e.kk.gloss.length).toBeGreaterThan(0);
      expect(e.kk.example.length).toBeGreaterThan(0);
      expect(e.ru.word.length).toBeGreaterThan(0);
      expect(e.ru.gloss.length).toBeGreaterThan(0);
      expect(e.ru.example.length).toBeGreaterThan(0);
    }
    expect(keys.size).toBe(GLOSSARY.length);
    // real Kazakh letters are present in the headwords
    expect(GLOSSARY.some((e) => /[әғқңөүұһі]/.test(e.kk.word))).toBe(true);
  });

  test("normalizeWord lowercases, strips punctuation, keeps Kazakh letters", () => {
    expect(normalizeWord("Кесте")).toBe("кесте");
    expect(normalizeWord("«Кесте,» мысақ!")).toBe("кесте мысақ");
    expect(normalizeWord("— көміртегі тотығы...")).toBe("көміртегі тотығы");
    expect(normalizeWord("Шот-фактура")).toBe("шотфактура");
    expect(normalizeWord("әкімдік")).toBe("әкімдік");
  });

  test("findGloss: exact match on kk and ru headwords", () => {
    expect(findGloss("кесте")?.key).toBe("timetable");
    expect(findGloss("Расписание")?.key).toBe("timetable");
    expect(findGloss("датчик")?.key).toBe("sensor");
    expect(findGloss("түбіртек")?.key).toBe("check");
  });

  test("findGloss: stem match handles Kazakh agglutination", () => {
    // tapped word is a prefix of the multi-word entry (көміртегі → көміртегі тотығы)
    expect(findGloss("көміртегі")?.key).toBe("co-gas");
    // agglutinative ending: көміртегінің starts with көміртегі
    expect(findGloss("көміртегінің")?.key).toBe("co-gas");
    // case endings: тарифте → тариф, квитанциясы → квитанция
    expect(findGloss("тарифте")?.key).toBe("tariff");
    expect(findGloss("квитанциясы")?.key).toBe("receipt");
    expect(findGloss("тарифами")?.key).toBe("tariff");
  });

  test("findGloss returns null for unknown words", () => {
    expect(findGloss("аобл")).toBeNull();
    expect(findGloss("")).toBeNull();
  });

  test("tapWord extracts the word containing the char index", () => {
    const t = "Угарный газ собрался в комнате.";
    expect(tapWord(t, 0)).toBe("Угарный");
    expect(tapWord(t, 3)).toBe("Угарный");
    expect(tapWord(t, t.indexOf("газ"))).toBe("газ");
    expect(tapWord(t, t.indexOf("комнате"))).toBe("комнате");
    // a space and out-of-range indices give null
    expect(tapWord(t, 7)).toBeNull();
    expect(tapWord(t, t.length)).toBeNull();
    expect(tapWord(t, -1)).toBeNull();
  });

  test("glossaryForPack returns 4-6 real entries for every mapped pack", () => {
    const validKeys = new Set(GLOSSARY.map((e) => e.key));
    const mappedIds = Object.keys(PACK_TOPICS);
    expect(mappedIds.length).toBeGreaterThanOrEqual(10);
    for (const id of mappedIds) {
      const entries = glossaryForPack(id);
      expect(entries.length).toBeGreaterThanOrEqual(4);
      expect(entries.length).toBeLessThanOrEqual(6);
      for (const e of entries) {
        expect(validKeys.has(e.key)).toBe(true);
        expect(PACK_TOPICS[id]).toContain(e.key);
      }
    }
    // the scenario packs from the task are all mapped
    expect(mappedIds).toContain("stove-co");
    expect(mappedIds).toContain("bus-timetable");
    // unknown pack → empty, never a crash
    expect(glossaryForPack("no-such-pack")).toEqual([]);
  });
});

// ============================================================
// 2. debate — «Пікірталас»
// ============================================================

describe("D2 — devil's advocate debate", () => {
  test("startDebate builds a claim + 2-3 counters from distractors", () => {
    const d = startDebate(debatePack, "q1");
    expect(d).not.toBeNull();
    // claim = the question prompt framed as "defend your answer"
    expect(d!.claim.kk).toContain("Түнде деңгей неге өсті?");
    expect(d!.claim.ru).toContain("Почему за ночь вырос уровень?");
    // 4 options → 3 distractors → 3 counters
    expect(d!.counters.length).toBe(3);
    expect(d!.counters.length).toBeGreaterThanOrEqual(2);
    expect(d!.counters.length).toBeLessThanOrEqual(3);
  });

  test("counters NEVER contain the correct option text", () => {
    const d = startDebate(debatePack, "q1")!;
    for (const c of d!.counters) {
      expect(c.text.kk).not.toContain("Қақпақ жабық болды");
      expect(c.text.ru).not.toContain("Заслонка была закрыта");
      // challenge form built from the distractor's own why-text
      expect(c.text.ru).toMatch(/^А может, .+\? Проверь: /);
      expect(c.text.kk).toContain("Тексер:");
    }
    // first counter comes from distractor B with its trap + why
    expect(d.counters[0].trapId).toBe("outside_knowledge");
    expect(d.counters[0].text.ru).toContain("В тексте о жаре не говорится.");
  });

  test("evidenceSid = first sid of the first accepted evidence set", () => {
    const d = startDebate(debatePack, "q1")!;
    for (const c of d.counters) expect(c.evidenceSid).toBe("s1");
  });

  test("startDebate returns null for missing/open questions", () => {
    expect(startDebate(debatePack, "nope")).toBeNull();
    expect(startDebate(debatePack, "q2")).toBeNull(); // open kind, no options
  });

  test("judgeDefense: correct answer + full evidence set → grounded", () => {
    const g = judgeDefense(["s2", "s1"], [["s1", "s2"]], true);
    expect(g.verdict).toBe("grounded");
    expect(g.feedback.kk.length).toBeGreaterThan(0);
    expect(g.feedback.ru.length).toBeGreaterThan(0);
  });

  test("judgeDefense: correct answer, missing/extra evidence → ungrounded", () => {
    const noEvidence = judgeDefense([], [["s1", "s2"]], true);
    expect(noEvidence.verdict).toBe("ungrounded");
    expect(noEvidence.feedback.kk).toContain("дәлел жоқ");
    const partial = judgeDefense(["s1"], [["s1", "s2"]], true);
    expect(partial.verdict).toBe("ungrounded");
    // a superset that still fully contains the accepted set IS grounded
    const superset = judgeDefense(["s1", "s2", "s9"], [["s1", "s2"]], true);
    expect(superset.verdict).toBe("grounded");
  });

  test("judgeDefense: wrong answer → ungrounded even with evidence", () => {
    const g = judgeDefense(["s1", "s2"], [["s1", "s2"]], false);
    expect(g.verdict).toBe("ungrounded");
    expect(g.feedback.kk).toContain("жауап қате");
    expect(g.feedback.ru).toContain("ответ неверен");
  });
});

// ============================================================
// 3. maze — MazeReader
// ============================================================

function winPathExists(sc: MazeScenario): boolean {
  const byId = new Map(sc.nodes.map((n) => [n.id, n]));
  const seen = new Set<string>();
  const dfs = (id: string): boolean => {
    if (seen.has(id)) return false;
    seen.add(id);
    const node = byId.get(id);
    if (!node) return false;
    return node.choices.some((c) => {
      if (c.deadEnd) return false;
      if (c.next === null) return true;
      return dfs(c.next);
    });
  };
  return dfs(sc.start);
}

describe("D3 — MazeReader scenarios", () => {
  test("exactly 2 bilingual scenarios with the expected ids", () => {
    expect(MAZES.length).toBe(2);
    expect(MAZES.map((m) => m.id)).toEqual(["astana-winter", "kolsai-trail"]);
    expect(MAZES[0].title.kk).toBe("Қысқы кеш Астанада");
    expect(MAZES[0].title.ru).toBe("Зимний вечер в Астане");
    expect(MAZES[1].title.kk).toBe("Қолсай сөресі");
    expect(MAZES[1].title.ru).toBe("Тропа Кольсая");
  });

  test("every node: fact + question + 2-3 choices, all links resolve", () => {
    for (const sc of MAZES) {
      const ids = new Set(sc.nodes.map((n) => n.id));
      expect(ids.has(sc.start)).toBe(true);
      for (const n of sc.nodes) {
        expect(n.fact.kk.length).toBeGreaterThan(0);
        expect(n.fact.ru.length).toBeGreaterThan(0);
        expect(n.question.kk.length).toBeGreaterThan(0);
        expect(n.question.ru.length).toBeGreaterThan(0);
        expect(n.choices.length).toBeGreaterThanOrEqual(2);
        expect(n.choices.length).toBeLessThanOrEqual(3);
        for (const c of n.choices) {
          expect(c.text.kk.length).toBeGreaterThan(0);
          expect(c.text.ru.length).toBeGreaterThan(0);
          if (!c.deadEnd && c.next !== null) {
            expect(ids.has(c.next)).toBe(true); // no dangling links
          }
        }
      }
    }
  });

  test("every dead end has a bilingual explanation + a resolvable factSid", () => {
    for (const sc of MAZES) {
      const ids = new Set(sc.nodes.map((n) => n.id));
      let deadEnds = 0;
      for (const n of sc.nodes) {
        for (const c of n.choices) {
          if (!c.deadEnd) continue;
          deadEnds++;
          expect(c.deadEnd.explanation.kk.length).toBeGreaterThan(0);
          expect(c.deadEnd.explanation.ru.length).toBeGreaterThan(0);
          // factSid "fN" resolves to node "nN" of THIS scenario
          expect(c.deadEnd.factSid).toMatch(/^f\d+$/);
          const nodeId = "n" + c.deadEnd.factSid.slice(1);
          expect(ids.has(nodeId)).toBe(true);
        }
      }
      expect(deadEnds).toBeGreaterThanOrEqual(1); // a dead end exists
    }
  });

  test("a full WIN path exists from start in both scenarios", () => {
    for (const sc of MAZES) {
      expect(winPathExists(sc)).toBe(true);
    }
  });

  test("astana-winter: walk the intended win path via chooseNode", () => {
    const sc = mazeById("astana-winter")!;
    const start = startMaze("astana-winter")!;
    expect(start).toEqual({
      scenarioId: "astana-winter",
      node: "n1",
      finished: false,
    });
    const path: Array<[string, string]> = [
      ["n1", "c2"], // open the window → ventilate
      ["n2", "c1"], // call 104
      ["n3", "c1"], // gather everyone outside
      ["n4", "c1"], // keep the brother awake
      ["n5", "c1"], // the detector stays on all winter → exit
    ];
    let current = start.node;
    for (let i = 0; i < path.length; i++) {
      const [nodeId, choiceId] = path[i];
      expect(current).toBe(nodeId);
      const r = chooseNode(sc, current, choiceId);
      if (i === path.length - 1) {
        expect(r.kind).toBe("win");
        expect(r.node).toBeUndefined();
        expect(r.deadEnd).toBeUndefined();
      } else {
        expect(r.kind).toBe("node");
        current = r.node!;
      }
    }
  });

  test("dead-end choice returns kind deadEnd citing the node's own fact", () => {
    const sc = mazeById("astana-winter")!;
    const r = chooseNode(sc, "n2", "c2"); // wait in the kitchen
    expect(r.kind).toBe("deadEnd");
    expect(r.deadEnd!.factSid).toBe("f2");
    expect(r.deadEnd!.explanation.ru).toContain("150 ppm");
  });

  test("unknown ids are safe: unknown choice = no-op, unknown node = restart", () => {
    const sc = mazeById("kolsai-trail")!;
    // unknown choice → stay on the same node (documented no-op)
    expect(chooseNode(sc, "n1", "zzz")).toEqual({ kind: "node", node: "n1" });
    // unknown node → safe restart at the scenario start
    expect(chooseNode(sc, "nope", "c1")).toEqual({ kind: "node", node: "n1" });
  });

  test("mazeById / startMaze return null for unknown scenarios", () => {
    expect(mazeById("nope")).toBeNull();
    expect(startMaze("nope")).toBeNull();
  });
});

// ============================================================
// 4. smartread — complexity slider
// ============================================================

describe("D4 — SmartRead slider", () => {
  test("levels 2 and 3 keep the original text untouched", () => {
    const kk = "Бастапқы деңгей 30 ppm болды және пеш 6 сағат жанды.";
    expect(simplifySentence(kk, "kk", 2)).toBe(kk);
    expect(simplifySentence(kk, "kk", 3)).toBe(kk);
    const ru = "Отметка была 30 ppm, и печь горела 6 часов.";
    expect(simplifySentence(ru, "ru", 2)).toBe(ru);
    expect(simplifySentence(ru, "ru", 3)).toBe(ru);
  });

  test("level 1 splits at connectors into short sentences", () => {
    expect(simplifySentence("А және Б", "kk", 1)).toBe("А. Б");
    expect(simplifySentence("Азамат көрді және Айгүл естіді.", "kk", 1)).toBe(
      "Азамат көрді. Айгүл естіді."
    );
    expect(simplifySentence("Азамат увидел и Айгуль услышала.", "ru", 1)).toBe(
      "Азамат увидел. Айгуль услышала."
    );
    const split = simplifySentence(
      "Деңгей өсті, себебі қақпақ жабық болды.",
      "kk",
      1
    );
    expect(split).toContain(". ");
    expect(split).not.toContain(" себебі ");
    // smartSentence is the UI alias with the same contract
    expect(smartSentence("А және Б", "kk", 1)).toBe("А. Б");
    expect(smartSentence("А және Б", "kk", 2)).toBe("А және Б");
  });

  test("level 1 removes parenthetical remarks but keeps the facts", () => {
    const s = "Датчик 150 ppm-ден (қауіпті деңгей) дыбыс шығарады.";
    const out = simplifySentence(s, "kk", 1);
    expect(out).not.toContain("(");
    expect(out).not.toContain("қауіпті");
    expect(out).toContain("150");
    expect(out).toContain("дыбыс шығарады.");
  });

  test("preserveEvidence: numbers and names survive level-1 simplification", () => {
    const s = "Айгүл апай мен Азамат 30 ppm көрді және Марат 150 ppm естіді.";
    const tokens = preserveEvidence(s);
    // 3 numbers and 2 non-sentence-initial names (Айгүл is sentence-initial)
    expect(tokens).toContain("30");
    expect(tokens).toContain("150");
    expect(tokens).toContain("Азамат");
    expect(tokens).toContain("Марат");
    expect(tokens).not.toContain("Айгүл");
    const simplified = simplifySentence(s, "kk", 1);
    for (const t of tokens) {
      expect(simplified).toContain(t);
    }
  });

  test("smartPackText transforms prose only, keeps sids, empties structure", () => {
    const level2 = smartPackText(studentPack, "kk", 2);
    expect(level2).toHaveLength(2); // one entry per block
    const prose2 = level2.find((b) => b.blockId === "b1")!;
    expect(prose2.sentences.map((s) => s.sid)).toEqual(["s1", "s2", "s3"]);
    expect(prose2.sentences[0].text).toBe(
      "Бастапқы деңгей 30 ppm болды және пеш 6 сағат жанды."
    );
    // structural block → empty sentences, rendered as-is by the UI
    const table = level2.find((b) => b.blockId === "b2")!;
    expect(table.sentences).toEqual([]);

    const level1 = smartPackText(studentPack, "kk", 1);
    const prose1 = level1.find((b) => b.blockId === "b1")!;
    expect(prose1.sentences[0].text).toBe(
      "Бастапқы деңгей 30 ppm болды. Пеш 6 сағат жанды."
    );
    expect(prose1.sentences[0].sid).toBe("s1");
  });
});

// ============================================================
// 5. retell — TilDose 30-sec coach
// ============================================================

describe("D5 — TilDose retelling coach", () => {
  test("keyTerms: numbers first, ≥6-letter words, lowercase, deduped, max 4", () => {
    const t = keyTerms("Датчик 150 ppm деңгейінен 104 нөміріне хабарлайды.");
    expect(t).toContain("150");
    expect(t).toContain("104");
    expect(t.length).toBeLessThanOrEqual(4);
    expect(t[0]).toBe("150");
    // dedup is case-insensitive, numbers kept verbatim
    expect(keyTerms("Датчик датчик 150")).toEqual(["150", "датчик"]);
    expect(keyTerms("қысқа сөз")).toEqual([]);
  });

  test("scoreRetell: 2 anchored sentences → score 2", () => {
    const r = scoreRetell(
      "Деңгей 30 еді, пеш 6 сағат жанды, датчик 150-ден 104-ке хабарлады.",
      studentPack,
      "kk"
    );
    expect(r.anchors).toContain("s1");
    expect(r.anchors).toContain("s2");
    expect(r.score).toBe(2);
    expect(r.feedback.ru).toBe("Пересказ опирается на факты из текста.");
  });

  test("scoreRetell: exactly 1 anchor → score 1", () => {
    const r = scoreRetell(
      "Деңгей 30 еді және пеш 6 сағат жанды.",
      studentPack,
      "kk"
    );
    expect(r.anchors).toEqual(["s1"]);
    expect(r.score).toBe(1);
    expect(r.feedback.ru).toBe("Есть опора на один факт — добавь ещё.");
  });

  test("scoreRetell: unrelated transcript → score 0", () => {
    const r = scoreRetell("Бүгін ауа райы өте қызықты болды.", studentPack, "kk");
    expect(r.anchors).toEqual([]);
    expect(r.score).toBe(0);
    expect(r.feedback.ru).toContain("Перескажи");
  });

  test("scoreRetell works on the Russian side too", () => {
    const r = scoreRetell(
      "Отметка была 30, печь горела 6 часов, датчик сообщил 104 про 150.",
      studentPack,
      "ru"
    );
    expect(r.score).toBe(2);
    expect(r.anchors).toEqual(["s1", "s2"]);
  });

  test("number boundaries respected: 104 does not match 1040", () => {
    const r = scoreRetell(
      "Деңгей 30 шықты және пеш 6 тұрды, хабарлама 1040 болды.",
      studentPack,
      "kk"
    );
    // "104" inside "1040" is NOT a hit; s2 needs two of its terms
    expect(r.anchors).toEqual(["s1"]);
    expect(r.score).toBe(1);
  });
});

// ============================================================
// 6. badges
// ============================================================

describe("D6 — badges", () => {
  const emptyInput: BadgeInput = {
    attempts: [],
    streakDays: 0,
    diagnosticBefore: null,
    diagnosticAfter: null,
    mazeFinished: 0,
    dictTaps: 0,
    debateWon: 0,
    retellScores: [],
  };

  test("BADGES defines all 10 badges with lucide icons and bilingual text", () => {
    expect(BADGES.map((b) => b.id)).toEqual([
      "proof_first",
      "ladder_climber",
      "trap_slayer",
      "streak_7",
      "evidence_master",
      "maze_walker",
      "word_explorer",
      "first_debate",
      "reteller",
      "diagnostic_done",
    ]);
    for (const b of BADGES) {
      expect(b.name.kk.length).toBeGreaterThan(0);
      expect(b.name.ru.length).toBeGreaterThan(0);
      expect(b.desc.kk.length).toBeGreaterThan(0);
      expect(b.desc.ru.length).toBeGreaterThan(0);
      expect(/^[A-Z][A-Za-z]+$/.test(b.icon)).toBe(true);
    }
  });

  test("empty input earns nothing", () => {
    expect(evalBadges(emptyInput, [])).toEqual([]);
  });

  test("proof_first: any full outcome", () => {
    const got = evalBadges(
      { ...emptyInput, attempts: [{ outcome: "full" }] },
      []
    );
    expect(got).toContain("proof_first");
    expect(got).not.toContain("ladder_climber");
  });

  test("ladder_climber: 3 successes after ≥1 hint", () => {
    const got = evalBadges(
      {
        ...emptyInput,
        attempts: [
          { hints: 1, outcome: "almost" },
          { hints: 2, outcome: "full" },
          { hints: 1, outcome: "almost" },
        ],
      },
      []
    );
    expect(got).toContain("ladder_climber");
    // hintless successes do NOT count
    const noHints = evalBadges(
      {
        ...emptyInput,
        attempts: [
          { hints: 0, outcome: "full" },
          { hints: 0, outcome: "full" },
          { hints: 0, outcome: "full" },
        ],
      },
      []
    );
    expect(noHints).not.toContain("ladder_climber");
  });

  test("trap_slayer: 5 distinct traps", () => {
    const traps = [
      "word_match",
      "near_detail",
      "outside_knowledge",
      "overgeneralize",
      "opposite",
    ];
    const got = evalBadges(
      { ...emptyInput, attempts: traps.map((t) => ({ outcome: "wrong", trap: t })) },
      []
    );
    expect(got).toContain("trap_slayer");
    const four = evalBadges(
      {
        ...emptyInput,
        attempts: traps.slice(0, 4).map((t) => ({ outcome: "wrong", trap: t })),
      },
      []
    );
    expect(four).not.toContain("trap_slayer");
  });

  test("streak / maze / dictionary / debate / retell counters", () => {
    expect(evalBadges({ ...emptyInput, streakDays: 7 }, [])).toContain("streak_7");
    expect(evalBadges({ ...emptyInput, streakDays: 6 }, [])).not.toContain("streak_7");
    expect(evalBadges({ ...emptyInput, mazeFinished: 2 }, [])).toContain("maze_walker");
    expect(evalBadges({ ...emptyInput, mazeFinished: 1 }, [])).not.toContain("maze_walker");
    expect(evalBadges({ ...emptyInput, dictTaps: 20 }, [])).toContain("word_explorer");
    expect(evalBadges({ ...emptyInput, dictTaps: 19 }, [])).not.toContain("word_explorer");
    expect(evalBadges({ ...emptyInput, debateWon: 1 }, [])).toContain("first_debate");
    expect(evalBadges({ ...emptyInput, retellScores: [1] }, [])).toContain("reteller");
    expect(evalBadges({ ...emptyInput, retellScores: [0] }, [])).not.toContain("reteller");
  });

  test("evidence_master: 10 attempts with evidenceOk 2", () => {
    const ten = evalBadges(
      { ...emptyInput, attempts: Array.from({ length: 10 }, () => ({ evidenceOk: 2 })) },
      []
    );
    expect(ten).toContain("evidence_master");
    const nine = evalBadges(
      { ...emptyInput, attempts: Array.from({ length: 9 }, () => ({ evidenceOk: 2 })) },
      []
    );
    expect(nine).not.toContain("evidence_master");
  });

  test("diagnostic_done: both diagnostics must be non-null", () => {
    const both = evalBadges(
      { ...emptyInput, diagnosticBefore: { done: true }, diagnosticAfter: { done: true } },
      []
    );
    expect(both).toContain("diagnostic_done");
    const one = evalBadges(
      { ...emptyInput, diagnosticBefore: { done: true }, diagnosticAfter: null },
      []
    );
    expect(one).not.toContain("diagnostic_done");
  });

  test("alreadyEarned are excluded from the result", () => {
    const got = evalBadges({ ...emptyInput, attempts: [{ outcome: "full" }] }, [
      "proof_first",
    ]);
    expect(got).toEqual([]);
  });

  test("kitchen-sink input earns all 10 badges", () => {
    const input: BadgeInput = {
      attempts: [
        { outcome: "full", evidenceOk: 2 },
        { hints: 1, outcome: "almost", evidenceOk: 2 },
        { hints: 2, outcome: "full", evidenceOk: 2 },
        { hints: 1, outcome: "almost", evidenceOk: 2 },
        { outcome: "wrong", trap: "word_match" },
        { outcome: "wrong", trap: "near_detail" },
        { outcome: "wrong", trap: "outside_knowledge" },
        { outcome: "wrong", trap: "overgeneralize" },
        { outcome: "wrong", trap: "opposite" },
        { outcome: "full", evidenceOk: 2 },
        { outcome: "full", evidenceOk: 2 },
        { outcome: "full", evidenceOk: 2 },
        { outcome: "full", evidenceOk: 2 },
        { outcome: "full", evidenceOk: 2 },
        { outcome: "full", evidenceOk: 2 },
      ],
      streakDays: 7,
      diagnosticBefore: { done: true },
      diagnosticAfter: { done: true },
      mazeFinished: 2,
      dictTaps: 25,
      debateWon: 1,
      retellScores: [2],
    };
    expect(evalBadges(input, [])).toEqual(BADGES.map((b) => b.id));
  });
});

// ============================================================
// 7. skilltree
// ============================================================

describe("D7 — skill tree", () => {
  test("STAGE_EDGES match the 5 unlock thresholds", () => {
    expect(STAGE_EDGES).toEqual([2.0, 2.75, 3.5, 4.25, 5.0]);
  });

  test("stageOf boundaries: 1.99→0, 2.0→1, 2.75→2, 5.0→5", () => {
    expect(stageOf(0.5)).toBe(0);
    expect(stageOf(1.99)).toBe(0);
    expect(stageOf(2.0)).toBe(1);
    expect(stageOf(2.74)).toBe(1);
    expect(stageOf(2.75)).toBe(2);
    expect(stageOf(3.49)).toBe(2);
    expect(stageOf(3.5)).toBe(3);
    expect(stageOf(4.24)).toBe(3);
    expect(stageOf(4.25)).toBe(4);
    expect(stageOf(4.99)).toBe(4);
    expect(stageOf(5.0)).toBe(5);
    expect(stageOf(6)).toBe(5);
  });

  test("treeState maps all three skills + the fruit", () => {
    const t = treeState({ locate: 2.0, interpret: 3.5, evaluate: 5.0 }, 4);
    expect(t).toEqual({ locate: 1, interpret: 3, evaluate: 5, fruit: 3 });
    const zero = treeState({ locate: 1, interpret: 1.5, evaluate: 1.99 }, 0);
    expect(zero).toEqual({ locate: 0, interpret: 0, evaluate: 0, fruit: 0 });
  });

  test("TREE_PARTS: 4 parts in skill order with bilingual names/hints", () => {
    expect(TREE_PARTS.map((p) => p.skill)).toEqual([
      "locate",
      "interpret",
      "evaluate",
      "fruit",
    ]);
    for (const p of TREE_PARTS) {
      expect(p.name.kk.length).toBeGreaterThan(0);
      expect(p.name.ru.length).toBeGreaterThan(0);
      expect(p.hint.kk.length).toBeGreaterThan(0);
      expect(p.hint.ru.length).toBeGreaterThan(0);
    }
    expect(TREE_PARTS[0].name.kk).toBe("Тамыр");
    expect(TREE_PARTS[3].name.ru).toBe("Плоды");
  });
});

// ============================================================
// 8. string tables — bilingual parity, Kazakh first, no emojis
// ============================================================

describe("D8 — feature strings (kk/ru parity, no emojis)", () => {
  const tables: Array<[string, Record<string, Record<string, string>>]> = [
    ["GLOSSARY_STRINGS", GLOSSARY_STRINGS],
    ["DEBATE_STRINGS", DEBATE_STRINGS],
    ["MAZE_STRINGS", MAZE_STRINGS],
    ["SMART_STRINGS", SMART_STRINGS],
    ["RETELL_STRINGS", RETELL_STRINGS],
    ["BADGE_STRINGS", BADGE_STRINGS],
    ["TREE_STRINGS", TREE_STRINGS],
  ];

  test("every table has non-empty kk + ru values with identical key sets", () => {
    for (const [name, table] of tables) {
      const kkKeys = Object.keys(table.kk ?? {}).sort();
      const ruKeys = Object.keys(table.ru ?? {}).sort();
      expect(kkKeys.length).toBeGreaterThan(0);
      expect(ruKeys).toEqual(kkKeys);
      for (const k of kkKeys) {
        expect(table.kk[k].length).toBeGreaterThan(0);
        expect(table.ru[k].length).toBeGreaterThan(0);
      }
    }
  });

  test("no emojis anywhere in the string tables", () => {
    const emoji = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/u;
    for (const [, table] of tables) {
      for (const lang of ["kk", "ru"] as const) {
        for (const v of Object.values(table[lang] ?? {})) {
          expect(emoji.test(v)).toBe(false);
        }
      }
    }
  });

  test("Kazakh strings really use Kazakh letters", () => {
    const kkAll = tables
      .map(([, t]) => Object.values(t.kk ?? {}).join(" "))
      .join(" ");
    expect(/[әғқңөүұһі]/.test(kkAll)).toBe(true);
  });
});
