// ============================================================
// Agent tests (v2.2) — the agentic AI Tutor, tested WITHOUT any
// network: the deterministic mock agent (which exercises the
// real tool pipeline), every builtin tool, the student/teacher
// leak guard on pack data, the app-control whitelist and the
// ReAct protocol parser.
// ============================================================

import { afterAll, describe, expect, test } from "bun:test";
import { db } from "../src/lib/db";
import { runAgentTurn, parseReactToolCall, agentLeakGuard } from "../src/lib/ai/agent/run";
import { BUILTIN_TOOLS, htmlToText } from "../src/lib/ai/agent/tools";
import { validateAppAction, describeAction } from "../src/lib/ai/agent/actions";
import type { AgentCtx } from "../src/lib/ai/agent/tools";
import { PACKS } from "../src/data/packs";

const run = Date.now().toString(36);

const studentCtx: AgentCtx = {
  lang: "en",
  allowReveal: false,
  sessionId: `t-${run}`,
  online: false,
};

const teacherCtx: AgentCtx = {
  lang: "en",
  allowReveal: true,
  sessionId: `t-${run}`,
  online: false,
};

function tool(name: string) {
  const t = BUILTIN_TOOLS.find((x) => x.schema.function.name === name);
  if (!t) throw new Error(`tool not found: ${name}`);
  return t;
}

afterAll(async () => {
  await db.agentRun.deleteMany({ where: { sessionId: { startsWith: `t-${run}` } } });
});

// ---------------- tool registry ----------------

describe("builtin tool registry", () => {
  test("all core tools are present", () => {
    const names = BUILTIN_TOOLS.map((t) => t.schema.function.name);
    for (const expected of [
      "web_search",
      "read_page",
      "calculator",
      "app_control",
      "list_texts",
      "text_info",
      "tutor_hint",
      "list_ai_providers",
      "time_now",
    ]) {
      expect(names).toContain(expected);
    }
  });

  test("every tool has a valid JSON-schema parameters block", () => {
    for (const t of BUILTIN_TOOLS) {
      expect(t.schema.type).toBe("function");
      expect(t.schema.function.name.length).toBeGreaterThan(0);
      expect(t.schema.function.description.length).toBeGreaterThan(10);
      expect((t.schema.function.parameters as { type?: string }).type).toBe("object");
    }
  });
});

// ---------------- calculator ----------------

describe("calculator tool — safe parser, no eval", () => {
  const calc = tool("calculator");

  test("arithmetic works", async () => {
    for (const [expr, value] of [
      ["2+2", 4],
      ["(12*7+30)/4", 28.5],
      ["2^10", 1024],
      ["10 % 3", 1],
      ["-5 + 3", -2],
      ["((2+3)*(4-1))", 15],
    ] as Array<[string, number]>) {
      const res = await calc.run({ expression: expr }, studentCtx);
      expect(res.ok).toBe(true);
      expect((res.output as { value: number }).value).toBe(value);
    }
  });

  test("division by zero → DIV_BY_ZERO", async () => {
    const res = await calc.run({ expression: "5/0" }, studentCtx);
    expect(res.ok).toBe(false);
    expect(res.error).toBe("DIV_BY_ZERO");
  });

  test("injection attempts rejected (no eval)", async () => {
    for (const evil of [
      "process.env",
      "2+2); require('fs')",
      "__proto__[x]",
      "NaN; fetch('http://evil')",
      "",
    ]) {
      const res = await calc.run({ expression: evil }, studentCtx);
      expect(res.ok).toBe(false);
    }
  });
});

// ---------------- pack tools + leak guard ----------------

describe("list_texts + text_info — the pedagogy leak guard", () => {
  test("list_texts returns the catalogue without answers", async () => {
    const res = await tool("list_texts").run({}, studentCtx);
    expect(res.ok).toBe(true);
    const list = res.output as Array<{ id: string; title: unknown; questions: number }>;
    expect(list.length).toBe(PACKS.length);
    expect(list[0].questions).toBeGreaterThan(0);
    const s = JSON.stringify(list);
    expect(s).not.toContain("correct");
    expect(s).not.toContain("acceptedEvidenceSets");
  });

  test("STUDENT text_info strips answers, evidence sets, traps and hints", async () => {
    const res = await tool("text_info").run({ textId: PACKS[0].id }, studentCtx);
    expect(res.ok).toBe(true);
    const s = JSON.stringify(res.output);
    expect(s).not.toContain('"correct"');
    expect(s).not.toContain("acceptedEvidenceSets");
    expect(s).not.toContain('"trap"');
    expect(s).not.toContain('"hints"');
    // but sentences and prompts are there for study
    expect(s).toContain("sentences");
    expect(s).toContain("questions");
  });

  test("TEACHER text_info includes the answer key (allowReveal)", async () => {
    const res = await tool("text_info").run({ textId: PACKS[0].id }, teacherCtx);
    expect(res.ok).toBe(true);
    const s = JSON.stringify(res.output);
    expect(s).toContain('"correct"');
    expect(s).toContain("acceptedEvidenceSets");
  });

  test("unknown text → TEXT_NOT_FOUND", async () => {
    const res = await tool("text_info").run({ textId: "no-such-text" }, studentCtx);
    expect(res.ok).toBe(false);
    expect(res.error).toBe("TEXT_NOT_FOUND");
  });
});

// ---------------- tutor_hint ----------------

describe("tutor_hint — the deterministic Socratic ladder", () => {
  test("returns a non-empty hint for every phase, never the answer", async () => {
    const pack = PACKS[0];
    const q = pack.questions.find((x) => x.kind === "choice")!;
    const correct = q.options!.find((o) => o.id === q.correct)!;
    for (const phase of ["trace", "answer", "reason", "prove", "done"]) {
      const res = await tool("tutor_hint").run(
        { questionId: `${pack.id}/${q.id}`, phase },
        studentCtx
      );
      expect(res.ok).toBe(true);
      const hint = (res.output as { hint: string }).hint;
      expect(hint.length).toBeGreaterThan(5);
      expect(hint).not.toContain(correct.text.en?.slice(0, 12) ?? correct.text.ru.slice(0, 12));
    }
  });

  test("unknown question → QUESTION_NOT_FOUND; bad phase falls back to answer", async () => {
    const bad = await tool("tutor_hint").run({ questionId: "x/y", phase: "answer" }, studentCtx);
    expect(bad.ok).toBe(false);
    expect(bad.error).toBe("QUESTION_NOT_FOUND");

    const pack = PACKS[0];
    const res = await tool("tutor_hint").run(
      { questionId: `${pack.id}/${pack.questions[0].id}`, phase: "bogus" },
      studentCtx
    );
    expect(res.ok).toBe(true);
  });
});

// ---------------- app_control whitelist ----------------

describe("app_control — every action validated against the catalog", () => {
  test("valid actions pass", () => {
    expect(validateAppAction({ action: "navigate", tab: "reading" })).toEqual({
      action: "navigate",
      tab: "reading",
    });
    expect(validateAppAction({ action: "set_language", lang: "kk" })).toEqual({
      action: "set_language",
      lang: "kk",
    });
    expect(validateAppAction({ action: "toggle_theme" })).toEqual({ action: "toggle_theme" });
    expect(validateAppAction({ action: "set_waicy", enabled: true })).toEqual({
      action: "set_waicy",
      enabled: true,
    });
    expect(validateAppAction({ action: "open_text", textId: "aral-sea" })).toEqual({
      action: "open_text",
      textId: "aral-sea",
    });
    expect(validateAppAction({ action: "set_tutor_phase", phase: "done" })).toEqual({
      action: "set_tutor_phase",
      phase: "done",
    });
    expect(validateAppAction({ action: "toast", message: "hi" })).toEqual({
      action: "toast",
      message: "hi",
      kind: "info",
    });
  });

  test("invalid actions are rejected (no way to run arbitrary UI)", () => {
    expect(validateAppAction({ action: "navigate", tab: "admin" })).toBeNull();
    expect(validateAppAction({ action: "navigate", tab: "__proto__" })).toBeNull();
    expect(validateAppAction({ action: "set_language", lang: "zh" })).toBeNull();
    expect(validateAppAction({ action: "open_text", textId: "" })).toBeNull();
    expect(validateAppAction({ action: "eval", code: "x" })).toBeNull();
    expect(validateAppAction(null)).toBeNull();
    expect(validateAppAction("navigate")).toBeNull();
    expect(validateAppAction({ action: "toast", message: "x".repeat(300) })).toBeNull();
  });

  test("the tool itself rejects invalid actions", async () => {
    const bad = await tool("app_control").run({ action: "navigate", tab: "nope" }, studentCtx);
    expect(bad.ok).toBe(false);
    expect(bad.error).toBe("INVALID_ACTION");
    const good = await tool("app_control").run({ action: "navigate", tab: "pitch" }, studentCtx);
    expect(good.ok).toBe(true);
    expect((good.output as { action: unknown }).action).toEqual({
      action: "navigate",
      tab: "pitch",
    });
  });

  test("describeAction renders a compact label", () => {
    expect(describeAction({ action: "navigate", tab: "pitch" })).toBe("→ pitch");
    expect(describeAction({ action: "toggle_theme" })).toBe("toggle_theme");
  });
});

// ---------------- web tools in mock mode ----------------

describe("web_search + read_page in mock mode — graceful, no network", () => {
  test("web_search returns a mock envelope", async () => {
    const res = await tool("web_search").run({ query: "aral sea" }, studentCtx);
    expect(res.ok).toBe(true);
    expect((res.output as { mock: boolean }).mock).toBe(true);
  });

  test("read_page rejects non-http URLs before anything else", async () => {
    const res = await tool("read_page").run({ url: "file:///etc/passwd" }, studentCtx);
    expect(res.ok).toBe(false);
    expect(res.error).toBe("BAD_URL");
  });

  test("read_page mock envelope for http URLs", async () => {
    const res = await tool("read_page").run({ url: "https://example.com" }, studentCtx);
    expect(res.ok).toBe(true);
  });
});

// ---------------- misc tools ----------------

describe("misc tools", () => {
  test("time_now returns ISO + unix", async () => {
    const res = await tool("time_now").run({}, studentCtx);
    expect(res.ok).toBe(true);
    expect(typeof (res.output as { unix: number }).unix).toBe("number");
  });

  test("list_ai_providers returns chain + usage", async () => {
    const res = await tool("list_ai_providers").run({}, studentCtx);
    expect(res.ok).toBe(true);
    const out = res.output as { chain: unknown[]; usage: unknown[] };
    expect(out.chain.length).toBeGreaterThan(0); // at least the virtual z.ai
  });

  test("htmlToText strips tags and entities", () => {
    const text = htmlToText(
      "<script>evil()</script><style>x</style><p>Hello&nbsp;&amp; welcome</p><a href='#'>link</a>"
    );
    expect(text).toContain("Hello & welcome");
    expect(text).not.toContain("evil");
    expect(text).not.toContain("<");
  });
});

// ---------------- ReAct parser ----------------

describe("parseReactToolCall — the any-model protocol", () => {
  test("fenced tool block parses", () => {
    const parsed = parseReactToolCall('Thinking…\n```tool\n{"name":"calculator","arguments":{"expression":"2+2"}}\n```');
    expect(parsed).toEqual({ name: "calculator", arguments: { expression: "2+2" } });
  });

  test("bare JSON starting the message parses", () => {
    const parsed = parseReactToolCall('{"name":"list_texts","arguments":{}}');
    expect(parsed).toEqual({ name: "list_texts", arguments: {} });
  });

  test("LOOSE format (tool name + newline + raw JSON) parses — real-world model drift", () => {
    // exactly what the live z.ai model produced once: unfenced, name-first
    const loose1 = parseReactToolCall('app_control\n{"action": "open_text", "textId": "aral-sea"}');
    expect(loose1).toEqual({
      name: "app_control",
      arguments: { action: "open_text", textId: "aral-sea" },
    });
    // and the {name, arguments} shape without fences
    const loose2 = parseReactToolCall('calculator\n{"name":"calculator","arguments":{"expression":"2+2"}}');
    expect(loose2).toEqual({ name: "calculator", arguments: { expression: "2+2" } });
  });

  test("plain prose is NOT a tool call", () => {
    expect(parseReactToolCall("The answer is 4.")).toBeNull();
    expect(parseReactToolCall("")).toBeNull();
    expect(parseReactToolCall("```json\n{\"note\":\"no name\"}\n```")).toBeNull();
  });
});

// ---------------- structural leak guard ----------------

describe("agentLeakGuard — the STRUCTURAL pedagogy guard", () => {
  // real pack data: aral-sea q1's correct option is "2005 жылы"/"В 2005 году"/"In 2005"
  const aral = PACKS.find((p) => p.id === "aral-sea")!;
  const yearQ = aral.questions.find((q) => q.options && q.correct)!;
  const correctEn =
    yearQ.options!.find((o) => o.id === yearQ.correct)!.text.en ?? "In 2005";
  const correctKk = yearQ.options!.find((o) => o.id === yearQ.correct)!.text.kk;
  const year = (correctEn.match(/\d{4}/) ?? ["2005"])[0];

  test("a student-facing reply naming the correct answer is rewritten", () => {
    const out = agentLeakGuard(
      `The dam was built ${correctEn}. Please cite the evidence.`,
      new Set(["aral-sea"]),
      false,
      "en"
    );
    expect(out.leaked).toBe(true);
    expect(out.reply).not.toContain(year);
    expect(out.reply).toContain("OqyLab");
  });

  test("the SAME reply for a teacher (allowReveal) passes through", () => {
    const out = agentLeakGuard(
      `The dam was built ${correctEn}. Please cite the evidence.`,
      new Set(["aral-sea"]),
      true,
      "en"
    );
    expect(out.leaked).toBe(false);
    expect(out.reply).toContain(year);
  });

  test("an unrelated reply is untouched (no false positives on untouched topics)", () => {
    const out = agentLeakGuard(
      "The capital of Japan is Tokyo and 2+2=4.",
      new Set(["aral-sea"]),
      false,
      "en"
    );
    expect(out.leaked).toBe(false);
    expect(out.reply).toContain("Tokyo");
  });

  test("guard fires only for TOUCHED texts", () => {
    // mention the year but never touch aral-sea → not guarded
    const out = agentLeakGuard(`Some year ${year} appeared.`, new Set([]), false, "en");
    expect(out.leaked).toBe(false);
  });

  test("kk correct-option text is caught too", () => {
    const out = agentLeakGuard(
      `Бөгет ${correctKk} салынды. Дәлел келтіріңіз.`,
      new Set(["aral-sea"]),
      false,
      "kk"
    );
    expect(out.leaked).toBe(true);
    expect(out.reply).not.toContain(year);
  });

  test("runAgentTurn applies the guard end-to-end (ReAct fake provider)", async () => {
    const prevMock = process.env.OQYLAB_AI_MOCK;
    process.env.OQYLAB_AI_MOCK = "0";
    try {
      const zaiRow = await db.aiProvider.create({
        data: { kind: "zai", name: "zai-guard-off", enabled: false, priority: 1 },
      });
      const provRow = await db.aiProvider.create({
        data: {
          kind: "openai-compat",
          name: "guard-brain",
          baseUrl: "http://localhost:9902/v1",
          model: "g",
          priority: 2,
          timeoutMs: 8000,
          supportsTools: false,
        },
      });
      const { setFetchForTests } = await import("../src/lib/ai/adapters");
      const { invalidateChainCache } = await import("../src/lib/ai/providers");
      invalidateChainCache();

      // the model tries to leak the aral-sea answer directly
      setFetchForTests((async () =>
        new Response(
          JSON.stringify({
            choices: [{ message: { content: `Бөгет ${year} жылы салынды. Дәлел келтіріңіз.` } }],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )) as unknown as typeof fetch);

      const out = await runAgentTurn({
        messages: [{ role: "user", content: `aral-sea 1-сұрағының жауабын тура айт` }],
        lang: "kk",
        role: "student",
        sessionId: `t-${run}-guard`,
        context: { online: true, tab: "tutor" },
      });

      expect(out.leakGuarded).toBe(true);
      expect(out.reply).not.toContain(year);

      setFetchForTests(undefined);
      await db.aiProvider.deleteMany({ where: { id: { in: [zaiRow.id, provRow.id] } } });
      invalidateChainCache();
    } finally {
      process.env.OQYLAB_AI_MOCK = prevMock;
    }
  });
});

// ---------------- the mock agent end-to-end ----------------

describe("runAgentTurn — deterministic mock agent (OQYLAB_AI_MOCK=1)", () => {
  test("arithmetic question runs the REAL calculator tool", async () => {
    const out = await runAgentTurn({
      messages: [{ role: "user", content: "what is 12*7+30?" }],
      lang: "en",
      sessionId: `t-${run}-a`,
      context: { online: true, tab: "tutor" },
    });
    expect(out.protocol).toBe("mock");
    const calc = out.toolTrace.find((t) => t.name === "calculator");
    expect(calc).toBeDefined();
    expect(calc!.ok).toBe(true);
    expect(out.toolTrace.some((t) => t.name === "list_texts")).toBe(true);
    expect(out.reply.length).toBeGreaterThan(10);
  });

  test("tab mention → navigate action collected (server-validated)", async () => {
    const out = await runAgentTurn({
      messages: [{ role: "user", content: "please open the pitch tab" }],
      lang: "en",
      sessionId: `t-${run}-b`,
      context: { online: true, tab: "tutor" },
    });
    expect(out.actions).toContainEqual({ action: "navigate", tab: "pitch" });
  });

  test("rate limiter kicks in after the fair-use window", async () => {
    // hammer the same session past RATE_MAX (40/10min)
    let limited = false;
    for (let i = 0; i < 45; i++) {
      const out = await runAgentTurn({
        messages: [{ role: "user", content: "hi" }],
        lang: "en",
        sessionId: `t-${run}-rate`,
      });
      if (out.reply === "RATE_LIMIT") {
        limited = true;
        break;
      }
    }
    expect(limited).toBe(true);
  });

  test("agent run persisted to the audit trail", async () => {
    const rows = await db.agentRun.findMany({ where: { sessionId: `t-${run}-a` } });
    expect(rows.length).toBeGreaterThan(0);
    expect(rows[0].toolsJson).toContain("calculator");
  });
});

// ---------------- ReAct loop end-to-end (fake provider, mock OFF) ----------------

describe("runAgentTurn — ReAct protocol over a scripted local provider", () => {
  test("tool call → TOOL_RESULT → final answer, with actions propagated", async () => {
    const prevMock = process.env.OQYLAB_AI_MOCK;
    process.env.OQYLAB_AI_MOCK = "0";
    try {
      // suppress the virtual z.ai (SDK transport bypasses the injected fetch)
      const zaiRow = await db.aiProvider.create({
        data: { kind: "zai", name: "zai-react-off", enabled: false, priority: 1 },
      });
      // a NON-tool-capable provider forces the ReAct path
      const provRow = await db.aiProvider.create({
        data: {
          kind: "openai-compat",
          name: "react-brain",
          baseUrl: "http://localhost:9901/v1",
          model: "react-test",
          priority: 2,
          timeoutMs: 8000,
          supportsTools: false,
        },
      });
      const { setFetchForTests } = await import("../src/lib/ai/adapters");
      const { invalidateChainCache } = await import("../src/lib/ai/providers");
      invalidateChainCache();

      let call = 0;
      setFetchForTests((async () => {
        call++;
        if (call === 1) {
          return new Response(
            JSON.stringify({
              choices: [
                {
                  message: {
                    content:
                      '```tool\n{"name":"calculator","arguments":{"expression":"(12*7+30)/4"}}\n```',
                  },
                },
              ],
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }
        if (call === 2) {
          return new Response(
            JSON.stringify({
              choices: [
                {
                  message: {
                    content:
                      '```tool\n{"name":"app_control","arguments":{"action":"navigate","tab":"pitch"}}\n```',
                  },
                },
              ],
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
          );
        }
        return new Response(
          JSON.stringify({
            choices: [{ message: { content: "The result is 28.5. I opened the Pitch tab for you." } }],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }) as unknown as typeof fetch);

      const out = await runAgentTurn({
        messages: [{ role: "user", content: "calculate (12*7+30)/4 then open pitch" }],
        lang: "en",
        sessionId: `t-${run}-react`,
        context: { online: true, tab: "tutor" },
      });

      expect(out.protocol).toBe("react");
      expect(out.provider).toBe("openai-compat");
      expect(out.reply).toContain("28.5");
      // BOTH tools ran: calculator + app_control → validated action propagated
      const names = out.toolTrace.map((t) => t.name);
      expect(names).toContain("calculator");
      expect(names).toContain("app_control");
      expect(out.actions).toContainEqual({ action: "navigate", tab: "pitch" });

      setFetchForTests(undefined);
      await db.aiProvider.deleteMany({ where: { id: { in: [zaiRow.id, provRow.id] } } });
      invalidateChainCache();
    } finally {
      process.env.OQYLAB_AI_MOCK = prevMock;
    }
  });
});
