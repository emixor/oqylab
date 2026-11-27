// ============================================================
// API route tests (W6/W10) — direct handler invocation against
// the dedicated test SQLite DB with OQYLAB_AI_MOCK=1 (no network,
// no LLM — operating rule 1). Covers: sync idempotency + chunk
// cap, class create/authorize, packs publish limit, hint leak
// guard + mock, blind-solve gate, report aggregates-only.
// ============================================================

import { afterAll, describe, expect, test } from "bun:test";
import { NextRequest } from "next/server";
import { db } from "../src/lib/db";
import { POST as syncPost } from "../src/app/api/oqylab/sync/route";
import { POST as classPost, GET as classGet } from "../src/app/api/oqylab/class/route";
import { POST as packsPost, GET as packsGet } from "../src/app/api/oqylab/packs/route";
import { POST as hintPost } from "../src/app/api/oqylab/hint/route";
import { POST as blindSolvePost } from "../src/app/api/oqylab/blind-solve/route";
import { POST as reportPost } from "../src/app/api/oqylab/report/route";
import { GET as demoClassGet } from "../src/app/api/oqylab/demo-class/route";
import { PACKS } from "../src/data/packs";

function req(url: string, body: unknown, headers: Record<string, string> = {}): NextRequest {
  return new NextRequest(`http://localhost${url}`, {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "content-type": "application/json", ...headers },
  });
}

const run = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

afterAll(async () => {
  // cleanup: only this run's rows
  await db.attempt.deleteMany({ where: { studentId: { startsWith: `t-${run}` } } });
  await db.classRoom.deleteMany({ where: { name: { contains: run } } });
});

describe("W10 — POST /api/oqylab/sync", () => {
  const mk = (i: number, over: Record<string, unknown> = {}) => ({
    id: `t-${run}-${i}`,
    studentId: `t-${run}-student`,
    textId: "aral-sea",
    questionId: `q${i}`,
    skill: "locate",
    level: 2,
    score: 0.75,
    hints: 1,
    answer: "o1",
    ts: 1700000000 + i,
    outcome: "full",
    evidenceOk: 2,
    reasonOk: true,
    confidence: 3,
    firstTry: true,
    withHelp: false,
    trap: null,
    ...over,
  });

  test("chunk of attempts saved; envelope {ok,data}", async () => {
    const res = await syncPost(req("/api/oqylab/sync", { attempts: [mk(1), mk(2)] }));
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.data.saved).toBe(2);
  });

  test("idempotent: re-sending the same chunk creates no duplicates", async () => {
    await syncPost(req("/api/oqylab/sync", { attempts: [mk(1), mk(2)] }));
    await syncPost(req("/api/oqylab/sync", { attempts: [mk(1), mk(2)] }));
    const count = await db.attempt.count({ where: { studentId: `t-${run}-student` } });
    expect(count).toBe(2);
  });

  test("v2 fields persist (outcome, evidenceOk, confidence, trap, diagnostic)", async () => {
    await syncPost(
      req("/api/oqylab/sync", {
        attempts: [
          mk(3, { outcome: "partial_guess", evidenceOk: 0, confidence: 3, trap: "word_match", diagnostic: "before" }),
        ],
      })
    );
    const row = await db.attempt.findUnique({ where: { id: `t-${run}-3` } });
    expect(row?.outcome).toBe("partial_guess");
    expect(row?.evidenceOk).toBe(0);
    expect(row?.confidence).toBe(3);
    expect(row?.trap).toBe("word_match");
    expect(row?.diagnostic).toBe("before");
  });

  test(">200 attempts rejected with TOO_MANY", async () => {
    const res = await syncPost(
      req("/api/oqylab/sync", { attempts: Array.from({ length: 201 }, (_, i) => mk(1000 + i)) })
    );
    const json = await res.json();
    expect(json.ok).toBe(false);
    expect(json.error).toBe("TOO_MANY");
  });

  test("empty payload rejected with NO_SOURCE", async () => {
    const json = await (await syncPost(req("/api/oqylab/sync", { attempts: [] }))).json();
    expect(json.ok).toBe(false);
    expect(json.error).toBe("NO_SOURCE");
  });
});

describe("W10 — /api/oqylab/class + packs publish", () => {
  let code = "";
  let teacherKey = "";

  test("create class → ABC-123 code + teacherKey once", async () => {
    const json = await (
      await classPost(req("/api/oqylab/class", { name: `Test ${run}` }))
    ).json();
    expect(json.ok).toBe(true);
    expect(json.data.code).toMatch(/^[A-Z]{3}-\d{3}$/);
    expect(json.data.teacherKey.length).toBeGreaterThan(10);
    code = json.data.code;
    teacherKey = json.data.teacherKey;
  });

  test("GET with the correct key authorizes; wrong key → FORBIDDEN", async () => {
    const okRes = await classGet(
      new NextRequest(`http://localhost/api/oqylab/class?code=${code}&withLearners=1`, {
        headers: { "x-teacher-key": teacherKey },
      })
    );
    expect((await okRes.json()).ok).toBe(true);

    const badRes = await classGet(
      new NextRequest(`http://localhost/api/oqylab/class?code=${code}&withLearners=1`, {
        headers: { "x-teacher-key": "wrong-key" },
      })
    );
    const badJson = await badRes.json();
    expect(badJson.ok).toBe(false);
    expect(badJson.error).toBe("FORBIDDEN");

    // without the roster, the class info is public but marked unauthorized
    const pub = await classGet(
      new NextRequest(`http://localhost/api/oqylab/class?code=${code}`)
    );
    const pubJson = await pub.json();
    expect(pubJson.ok).toBe(true);
    expect(pubJson.data.authorized).toBe(false);
  });

  test("publish a seed pack to the class; students see it via GET", async () => {
    const pub = await (
      await packsPost(req("/api/oqylab/packs", { classCode: code, packId: "aral-sea" }))
    ).json();
    expect(pub.ok).toBe(true);

    const got = await (
      await packsGet(new NextRequest(`http://localhost/api/oqylab/packs?class=${code}`))
    ).json();
    expect(got.ok).toBe(true);
    expect(got.data.packs).toContain("aral-sea");
  });

  test("custom AI draft is validated server-side and carried to students", async () => {
    const draft = JSON.parse(JSON.stringify(PACKS[1]));
    draft.id = `studio-test-${run}`;
    const pub = await (
      await packsPost(
        req("/api/oqylab/packs", {
          classCode: code,
          packId: draft.id,
          pack: draft,
          blindSolve: { solved: true, match: 2, total: 2 },
        })
      )
    ).json();
    expect(pub.ok).toBe(true);

    const got = await (
      await packsGet(new NextRequest(`http://localhost/api/oqylab/packs?class=${code}`))
    ).json();
    const custom = got.data.customPacks.find((p: { id: string }) => p.id === draft.id);
    expect(custom).toBeDefined();

    const stored = await db.pisaText.findUnique({ where: { id: draft.id } });
    expect(stored?.custom).toBe(true);
    expect(stored?.passport).toContain("ai+human");
    expect(stored?.passport).toContain("blindSolve");
  });

  test("broken custom pack rejected with PACK_INVALID + issues", async () => {
    const broken = JSON.parse(JSON.stringify(PACKS[1]));
    broken.id = `studio-broken-${run}`;
    broken.questions[0].acceptedEvidenceSets = [["s999"]];
    const pub = await (
      await packsPost(
        req("/api/oqylab/packs", { classCode: code, packId: broken.id, pack: broken })
      )
    ).json();
    expect(pub.ok).toBe(false);
    expect(pub.error).toBe("PACK_INVALID");
    expect(pub.issues.length).toBeGreaterThan(0);
  });

  test("TOO_MANY_PACKS at 30", async () => {
    // fill to the cap
    for (let i = 0; i < 29; i++) {
      await packsPost(
        req("/api/oqylab/packs", {
          classCode: code,
          packId: `filler-${run}-${i}`,
          pack: { ...JSON.parse(JSON.stringify(PACKS[2])), id: `filler-${run}-${i}` },
        })
      );
    }
    const over = await (
      await packsPost(
        req("/api/oqylab/packs", {
          classCode: code,
          packId: `filler-${run}-over`,
          pack: { ...JSON.parse(JSON.stringify(PACKS[2])), id: `filler-${run}-over` },
        })
      )
    ).json();
    expect(over.ok).toBe(false);
    expect(over.error).toBe("TOO_MANY_PACKS");
  });

  test("demo-class endpoint returns 12 deterministic learners", async () => {
    const json = await (await demoClassGet()).json();
    expect(json.ok).toBe(true);
    expect(json.data.learners.length).toBe(12);
    expect(json.data.learners[0].attempts.length).toBeGreaterThan(0);
  });
});

describe("W6 — POST /api/oqylab/hint (mock mode, leak-free)", () => {
  test("socratic hint for a real question, never the answer", async () => {
    const pack = PACKS[0];
    const q = pack.questions.find((x) => x.kind === "choice")!;
    const json = await (
      await hintPost(
        req("/api/oqylab/hint", {
          kind: "socratic",
          questionId: `${pack.id}/${q.id}`,
          phase: "answer",
          lang: "kk",
        })
      )
    ).json();
    expect(json.ok).toBe(true);
    expect(json.data.hint.length).toBeGreaterThan(5);
    expect(json.data.hint.length).toBeLessThanOrEqual(500);
    // leak guard: the hint must not contain the correct option text
    const correct = q.options!.find((o) => o.id === q.correct)!;
    expect(json.data.hint).not.toContain(correct.text.kk.slice(0, 12));
  });

  test("open-coach gives feedback on a student answer", async () => {
    const json = await (
      await hintPost(
        req("/api/oqylab/hint", {
          kind: "open-coach",
          questionId: "aral-sea/q1",
          prompt: "Почему Арал пересох?",
          rubric: "упоминание забора воды на хлопок",
          lang: "ru",
          studentAnswer: "Вода ушла на полив хлопка",
        })
      )
    ).json();
    expect(json.ok).toBe(true);
    expect(json.data.feedback.length).toBeGreaterThan(5);
  });

  test("unknown question → NO_SOURCE", async () => {
    const json = await (
      await hintPost(
        req("/api/oqylab/hint", { kind: "socratic", questionId: "nope/zzz-none", phase: "answer", lang: "kk" })
      )
    ).json();
    expect(json.ok).toBe(false);
    expect(json.error).toBe("NO_SOURCE");
  });

  test("open-coach with empty answer → NO_SOURCE", async () => {
    const json = await (
      await hintPost(
        req("/api/oqylab/hint", { kind: "open-coach", prompt: "p", rubric: "r", lang: "kk", studentAnswer: "" })
      )
    ).json();
    expect(json.ok).toBe(false);
    expect(json.error).toBe("NO_SOURCE");
  });
});

describe("W3/W6 — POST /api/oqylab/blind-solve (the publish gate)", () => {
  test("mock solver agrees 100% with the key → solved", async () => {
    const json = await (
      await blindSolvePost(req("/api/oqylab/blind-solve", { pack: PACKS[0], lang: "kk" }))
    ).json();
    expect(json.ok).toBe(true);
    expect(json.data.solved).toBe(true);
    expect(json.data.match).toBe(json.data.total);
    expect(json.data.total).toBeGreaterThan(0);
  });

  test("garbage pack → NO_SOURCE", async () => {
    const json = await (
      await blindSolvePost(req("/api/oqylab/blind-solve", { pack: { questions: null }, lang: "kk" }))
    ).json();
    expect(json.ok).toBe(false);
    expect(json.error).toBe("NO_SOURCE");
  });
});

describe("W6 — POST /api/oqylab/report (aggregates only)", () => {
  test("aggregates payload → headline + 3 tips (mock)", async () => {
    const json = await (
      await reportPost(
        req("/api/oqylab/report", {
          lang: "ru",
          skills: [
            { n: 10, pct: 72, guessedPct: 18 },
            { n: 8, pct: 41, guessedPct: 38 },
            { n: 6, pct: 55, guessedPct: 10 },
          ],
          students: 12,
          answers: 24,
        })
      )
    ).json();
    expect(json.ok).toBe(true);
    expect(json.data.ai).toBe(true);
    expect(typeof json.data.headline).toBe("string");
    expect(json.data.tips.length).toBe(3);
  });

  test("answers < 3 → NO_SOURCE (rule-based conclusion renders client-side)", async () => {
    const json = await (
      await reportPost(
        req("/api/oqylab/report", { lang: "ru", skills: [], students: 2, answers: 1 })
      )
    ).json();
    expect(json.ok).toBe(false);
    expect(json.error).toBe("NO_SOURCE");
  });
});
