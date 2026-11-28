// ============================================================
// Agent tool registry (v2.2) — the agentic AI Tutor's hands.
// Builtin tools: web search, page reader, calculator, full app
// control, leak-guarded content bank access, provider status.
// MCP-server tools and connector tools are merged in at runtime
// (namespaced mcp_<server>__<tool> / conn_<connector>).
//
// PEDAGOGY GUARD: text_info strips correct answers, evidence
// sets, trap tags and rubric answers for students — the agent
// physically cannot leak an answer before the student has proven
// it (allowReveal only for phase=done / teacher mode).
// ============================================================

import type { Lang } from "@/lib/oqylab/schema";
import type { ToolSchema } from "../types";
import { PACKS } from "@/data/packs";
import { validateAppAction, type AppAction } from "./actions";
import { resolveChain } from "../providers";
import { isAiMock } from "@/lib/oqylab/aimock";

export interface AgentCtx {
  lang: Lang;
  /** true for teacher/judge context or a finished question (phase=done). */
  allowReveal: boolean;
  sessionId: string;
  online: boolean;
}

export interface ToolResult {
  ok: boolean;
  output: unknown;
  error?: string;
}

export interface AgentTool {
  schema: ToolSchema;
  run: (args: Record<string, unknown>, ctx: AgentCtx) => Promise<ToolResult>;
  source: "builtin" | "mcp" | "connector";
  /** App-control tools also collect client actions. */
  collectsActions?: boolean;
}

// ---------------- safe calculator (no eval) ----------------

function calculate(expr: string): number {
  let i = 0;
  const s = expr.replace(/\s+/g, "");
  if (!s || s.length > 200) throw new Error("BAD_EXPRESSION");

  function parseExpr(): number {
    let v = parseTerm();
    for (;;) {
      if (s[i] === "+") { i++; v += parseTerm(); }
      else if (s[i] === "-") { i++; v -= parseTerm(); }
      else return v;
    }
  }
  function parseTerm(): number {
    let v = parsePower();
    for (;;) {
      if (s[i] === "*") { i++; v *= parsePower(); }
      else if (s[i] === "/") { i++; const d = parsePower(); if (d === 0) throw new Error("DIV_BY_ZERO"); v /= d; }
      else if (s[i] === "%") { i++; const d = parsePower(); if (d === 0) throw new Error("DIV_BY_ZERO"); v %= d; }
      else return v;
    }
  }
  function parsePower(): number {
    const base = parseUnary();
    if (s[i] === "^" || s[i] === "**") {
      if (s[i] === "*") i++;
      i++;
      return Math.pow(base, parsePower());
    }
    return base;
  }
  function parseUnary(): number {
    if (s[i] === "-") { i++; return -parseUnary(); }
    if (s[i] === "+") { i++; return parseUnary(); }
    return parseAtom();
  }
  function parseAtom(): number {
    if (s[i] === "(") {
      i++;
      const v = parseExpr();
      if (s[i] !== ")") throw new Error("BAD_EXPRESSION");
      i++;
      return v;
    }
    const start = i;
    while (i < s.length && /[0-9.]/.test(s[i])) i++;
    if (start === i) throw new Error("BAD_EXPRESSION");
    const n = Number(s.slice(start, i));
    if (Number.isNaN(n)) throw new Error("BAD_EXPRESSION");
    return n;
  }
  const result = parseExpr();
  if (i !== s.length) throw new Error("BAD_EXPRESSION");
  if (!Number.isFinite(result)) throw new Error("NON_FINITE");
  return Math.round(result * 1e10) / 1e10;
}

// ---------------- HTML → text ----------------

export function htmlToText(html: string, limit = 6000): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<nav[\s\S]*?<\/nav>/gi, " ")
    .replace(/<footer[\s\S]*?<\/footer>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, limit);
}

// ---------------- leak guard for pack data ----------------

function studentPackView(packId: string, allowReveal: boolean) {
  const pack = PACKS.find((p) => p.id === packId);
  if (!pack) return null;
  if (allowReveal) {
    return {
      id: pack.id,
      title: pack.title,
      questions: pack.questions.map((q) => ({
        id: q.id,
        skill: q.skill,
        kind: q.kind,
        level: q.level,
        prompt: q.prompt,
        options: q.options,
        correct: q.correct,
        acceptedEvidenceSets: q.acceptedEvidenceSets,
        hints: q.hints,
      })),
    };
  }
  // student view: prompt + options only — answers, evidence sets,
  // trap tags, reasons and rubric answers are physically removed
  return {
    id: pack.id,
    title: pack.title,
    questions: pack.questions.map((q) => ({
      id: q.id,
      skill: q.skill,
      kind: q.kind,
      level: q.level,
      prompt: q.prompt,
      options: q.options?.map((o) => ({ id: o.id, text: o.text })),
    })),
    note: "answers/evidence hidden until the student proves the answer (phase=done)",
  };
}

// ---------------- builtin tools ----------------

export const BUILTIN_TOOLS: AgentTool[] = [
  {
    source: "builtin",
    schema: {
      type: "function",
      function: {
        name: "web_search",
        description:
          "Search the live web (needs internet). Returns ranked results with title, url, snippet and date. Use for current facts, news, or anything outside the reading texts.",
        parameters: {
          type: "object",
          properties: {
            query: { type: "string", description: "search query" },
            num: { type: "number", description: "number of results (1-8, default 5)" },
          },
          required: ["query"],
        },
      },
    },
    run: async (args) => {
      const query = String(args.query ?? "").slice(0, 300);
      if (!query) return { ok: false, output: null, error: "NO_QUERY" };
      const num = Math.min(Math.max(Number(args.num) || 5, 1), 8);
      if (isAiMock()) {
        return { ok: true, output: { query, mock: true, results: [] } };
      }
      try {
        const { default: ZAI } = await import("z-ai-web-dev-sdk");
        const zai = await ZAI.create();
        const results = await zai.functions.invoke("web_search", { query, num });
        return { ok: true, output: results };
      } catch (e) {
        return {
          ok: false,
          output: null,
          error: `SEARCH_FAILED: ${e instanceof Error ? e.message.slice(0, 120) : "unknown"}`,
        };
      }
    },
  },
  {
    source: "builtin",
    schema: {
      type: "function",
      function: {
        name: "read_page",
        description:
          "Fetch a web page and return its readable text (needs internet). Use together with web_search to study a source.",
        parameters: {
          type: "object",
          properties: {
            url: { type: "string", description: "http(s) url to read" },
          },
          required: ["url"],
        },
      },
    },
    run: async (args) => {
      const url = String(args.url ?? "");
      if (!/^https?:\/\//i.test(url)) return { ok: false, output: null, error: "BAD_URL" };
      if (isAiMock()) return { ok: true, output: { url, mock: true, text: "" } };
      try {
        const { default: ZAI } = await import("z-ai-web-dev-sdk");
        const zai = await ZAI.create();
        const page = await zai.functions.invoke("page_reader", { url });
        const text = htmlToText(page?.data?.html ?? "");
        return {
          ok: true,
          output: { url, title: page?.data?.title ?? "", text },
        };
      } catch (e) {
        return {
          ok: false,
          output: null,
          error: `READ_FAILED: ${e instanceof Error ? e.message.slice(0, 120) : "unknown"}`,
        };
      }
    },
  },
  {
    source: "builtin",
    schema: {
      type: "function",
      function: {
        name: "calculator",
        description: "Evaluate an arithmetic expression exactly (no eval, safe parser). Supports + - * / % ^ and parentheses.",
        parameters: {
          type: "object",
          properties: {
            expression: { type: "string", description: 'e.g. "(12*7+30)/4"' },
          },
          required: ["expression"],
        },
      },
    },
    run: async (args) => {
      try {
        const value = calculate(String(args.expression ?? ""));
        return { ok: true, output: { value } };
      } catch (e) {
        return { ok: false, output: null, error: e instanceof Error ? e.message : "BAD_EXPRESSION" };
      }
    },
  },
  {
    source: "builtin",
    collectsActions: true,
    schema: {
      type: "function",
      function: {
        name: "app_control",
        description:
          "Control the OqyLab website. Actions: navigate (tab: reading|quizzes|tutor|teacher|pitch|hall|games|family|district|clubs|namelab|install|jury|underhood|ethics), set_language (kk|ru|en), toggle_theme, set_waicy (bool), open_judge_tour, open_text (textId from list_texts), start_offline_demo, set_tutor_phase (retry|prove|done), scroll_top, toast (message). The action runs in the user's browser after your reply.",
        parameters: {
          type: "object",
          properties: {
            action: {
              type: "string",
              enum: [
                "navigate",
                "set_language",
                "toggle_theme",
                "set_waicy",
                "open_judge_tour",
                "open_text",
                "start_offline_demo",
                "set_tutor_phase",
                "scroll_top",
                "toast",
              ],
            },
            tab: { type: "string", description: "target tab for navigate" },
            lang: { type: "string", enum: ["kk", "ru", "en"] },
            enabled: { type: "boolean" },
            textId: { type: "string" },
            phase: { type: "string", enum: ["retry", "prove", "done"] },
            message: { type: "string" },
          },
          required: ["action"],
        },
      },
    },
    run: async (args) => {
      const action: AppAction | null = validateAppAction(args);
      if (!action) return { ok: false, output: null, error: "INVALID_ACTION" };
      return { ok: true, output: { executedByClient: true, action } };
    },
  },
  {
    source: "builtin",
    schema: {
      type: "function",
      function: {
        name: "list_texts",
        description: "List OqyLab's reading texts (id, title, skills, question count). No answers included.",
        parameters: { type: "object", properties: {} },
      },
    },
    run: async () => {
      return {
        ok: true,
        output: PACKS.map((p) => ({
          id: p.id,
          title: p.title,
          questions: p.questions.length,
          skills: [...new Set(p.questions.map((q) => q.skill))],
        })),
      };
    },
  },
  {
    source: "builtin",
    schema: {
      type: "function",
      function: {
        name: "text_info",
        description:
          "Full info about one reading text (sentences + questions). STUDENT-SAFE: correct answers, evidence sets, traps and hints are stripped unless the question was already proven. Use list_texts for ids.",
        parameters: {
          type: "object",
          properties: {
            textId: { type: "string" },
          },
          required: ["textId"],
        },
      },
    },
    run: async (args, ctx) => {
      const pack = PACKS.find((p) => p.id === String(args.textId ?? ""));
      if (!pack) return { ok: false, output: null, error: "TEXT_NOT_FOUND" };
      const view = studentPackView(pack.id, ctx.allowReveal);
      const sentences = pack.blocks
        .filter((b) => b.type === "prose")
        .flatMap((b) =>
          (b.type === "prose" ? b.sentences : []).map((sn) => ({ sid: sn.sid, text: sn.text }))
        );
      return { ok: true, output: { sentences, ...view } };
    },
  },
  {
    source: "builtin",
    schema: {
      type: "function",
      function: {
        name: "tutor_hint",
        description:
          "Get a leak-free Socratic ladder hint for a question (same hint engine the students see). Phases: trace | answer | reason | prove | done.",
        parameters: {
          type: "object",
          properties: {
            questionId: { type: "string", description: "format: <textId>/<qId>" },
            phase: { type: "string", enum: ["trace", "answer", "reason", "prove", "done"] },
          },
          required: ["questionId", "phase"],
        },
      },
    },
    run: async (args, ctx) => {
      const { mockHint } = await import("@/lib/oqylab/aimock");
      const [textId, qId] = String(args.questionId ?? "").split("/");
      const pack = PACKS.find((p) => p.id === textId);
      const q = pack?.questions.find((x) => x.id === qId);
      if (!pack || !q) return { ok: false, output: null, error: "QUESTION_NOT_FOUND" };
      const phase = ["trace", "answer", "reason", "prove", "done"].includes(String(args.phase))
        ? String(args.phase)
        : "answer";
      return { ok: true, output: { hint: mockHint(phase, ctx.lang) } };
    },
  },
  {
    source: "builtin",
    schema: {
      type: "function",
      function: {
        name: "list_ai_providers",
        description:
          "Health snapshot of the AI provider chain (cloud + local runtimes + custom endpoints) with today's usage.",
        parameters: { type: "object", properties: {} },
      },
    },
    run: async () => {
      const chain = await resolveChain();
      const { usageSummary } = await import("../usage");
      const usage = await usageSummary();
      return {
        ok: true,
        output: {
          chain: chain.map((p) => ({
            id: p.id,
            kind: p.kind,
            name: p.name,
            enabled: p.enabled,
            priority: p.priority,
            supportsTools: p.supportsTools,
            state: p.status?.state ?? "unverified",
          })),
          usage,
        },
      };
    },
  },
  {
    source: "builtin",
    schema: {
      type: "function",
      function: {
        name: "time_now",
        description: "Current date and time (ISO + unix).",
        parameters: { type: "object", properties: {} },
      },
    },
    run: async () => ({
      ok: true,
      output: { iso: new Date().toISOString(), unix: Date.now() },
    }),
  },
];

export function builtinToolByName(name: string): AgentTool | undefined {
  return BUILTIN_TOOLS.find((t) => t.schema.function.name === name);
}
