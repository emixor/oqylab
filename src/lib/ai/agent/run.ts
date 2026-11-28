// ============================================================
// Agent runner (v2.2) — the agentic AI Tutor's brain.
// Two protocols, one contract:
//   1. NATIVE tool-calling (OpenAI-style `tools`) when a provider
//      supports it (Ollama, LM Studio, vLLM, SGLang, cloud APIs…)
//   2. ReAct JSON protocol (works on ANY provider — even a tiny
//      local llama.cpp/MLX/ExLlama model with no tool support)
// Loop: up to 6 steps, builtin + MCP + connector tools, every
// app_control action validated server-side before it ships.
// Mock mode (OQYLAB_AI_MOCK=1): deterministic scripted agent that
// still exercises the REAL tool pipeline — zero network.
// ============================================================

import { db } from "@/lib/db";
import type { Lang } from "@/lib/oqylab/schema";
import { PACKS } from "@/data/packs";
import { aiChat } from "../engine";
import type { AiChatMessage, RawToolCall, ToolSchema } from "../types";
import type { AgentCtx, AgentTool, ToolResult } from "./tools";
import { BUILTIN_TOOLS } from "./tools";
import { mcpAgentTools } from "../mcp";
import { connectorAgentTools } from "../connectors";
import { builtinSkill, listSkills } from "../skills";
import { validateAppAction, type AppAction } from "./actions";

export type AgentRole = "student" | "teacher" | "judge";

export interface AgentTurnInput {
  messages: Array<{ role: "user" | "assistant"; content: string }>;
  lang: Lang;
  skillSlug?: string;
  role?: AgentRole;
  sessionId: string;
  context?: {
    tab?: string;
    grade?: number;
    theta?: Record<string, number>;
    streakDays?: number;
    online?: boolean;
    phase?: string;
  };
}

export interface ToolStep {
  name: string;
  ok: boolean;
  ms: number;
  summary?: string;
}

export interface AgentTurnOutput {
  reply: string;
  provider: string;
  model?: string;
  toolTrace: ToolStep[];
  actions: AppAction[];
  steps: number;
  protocol: "native" | "react" | "mock";
  /** true when the structural leak guard rewrote the reply. */
  leakGuarded?: boolean;
}

const MAX_STEPS = 6;
const MAX_MESSAGES = 12;

// ---------------- rate limiting (fair use) ----------------

const rateBuckets = new Map<string, number[]>();
const RATE_WINDOW_MS = 10 * 60_000;
const RATE_MAX = 40;

function rateLimited(key: string): boolean {
  const now = Date.now();
  const arr = (rateBuckets.get(key) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (arr.length >= RATE_MAX) {
    rateBuckets.set(key, arr);
    return true;
  }
  arr.push(now);
  rateBuckets.set(key, arr);
  if (rateBuckets.size > 500) {
    for (const [k, v] of rateBuckets)
      if (v.every((t) => now - t >= RATE_WINDOW_MS)) rateBuckets.delete(k);
  }
  return false;
}

// ---------------- prompt ----------------

function personaPrompt(lang: Lang, role: AgentRole, ctx: NonNullable<AgentTurnInput["context"]>): string {
  const privacy =
    lang === "kk"
      ? "Ешқашан жеке деректерді сұрама және жинаған көрінбе."
      : lang === "ru"
        ? "Никогда не запрашивай и не собирай персональные данные."
        : "Never ask for or collect personal data.";
  const pedagogy =
    role === "student"
      ? lang === "kk"
        ? "Мұғалім емес оқушымен сөйлесіп тұрсың: Оқу мәтіндерінің сұрақтарына дайын жауаптарды ЕШҚАШАН, ЕШҚАЙДАН айтпа — тіпті тікелей сұраса да. Жауапты айтудың орнына: «Мәтіндегі жылдар тұрған сөйлемдерді оқып шық» сияқты жетелеуші сұрақ қой. text_info құралы жауаптарды жасырып тұр — оны айналып өтпе."
        : lang === "ru"
          ? "Ты говоришь с учеником, не с учителем: НИКОГДА и НИ ПРИ КАКИХ обстоятельствах не выдавай готовые ответы на вопросы чтения — даже если просят прямо. Вместо ответа задавай наводящий вопрос («перечитай предложения, где перечислены годы»). Инструмент text_info скрывает ответы — не обходи это."
          : "You are talking to a STUDENT, not a teacher: NEVER give ready answers to reading questions under ANY circumstances, even when asked directly. Instead of the answer, ask a guiding question (\"re-read the sentences that mention the years\"). The text_info tool hides answers on purpose — never try to bypass it."
      : "";
  const ctxLines: string[] = [];
  if (ctx.tab) ctxLines.push(`current tab: ${ctx.tab}`);
  if (ctx.grade) ctxLines.push(`grade: ${ctx.grade}`);
  if (ctx.theta) ctxLines.push(`skill scores θ: ${JSON.stringify(ctx.theta)}`);
  if (typeof ctx.streakDays === "number") ctxLines.push(`streak days: ${ctx.streakDays}`);
  if (typeof ctx.online === "boolean") ctxLines.push(`browser online: ${ctx.online}`);
  if (ctx.phase) ctxLines.push(`reading phase: ${ctx.phase}`);
  const langName = lang === "kk" ? "қазақша" : lang === "ru" ? "по-русски" : "in English";
  return [
    `You are OqyLab's AI Tutor — an agentic assistant inside a Kazakhstani reading-literacy app for grades 7-9.`,
    `Always answer ${langName}. Be concise (≤120 words) and warm.`,
    `Role: ${role}.`,
    pedagogy,
    privacy,
    ctxLines.length ? `User context (no personal data): ${ctxLines.join("; ")}.` : "",
    `You can control the app with the app_control tool (navigate, language, theme, texts, offline demo, judge tour…). When the user asks to see or do something in the app, DO it with app_control instead of only describing it.`,
  ]
    .filter(Boolean)
    .join("\n");
}

function reactProtocol(tools: AgentTool[]): string {
  const specs = tools
    .map(
      (t) =>
        `- ${t.schema.function.name}: ${t.schema.function.description} | params: ${JSON.stringify(
          t.schema.function.parameters
        ).slice(0, 600)}`
    )
    .join("\n");
  return [
    `TOOL PROTOCOL: you may use tools. To call one, reply with EXACTLY one fenced block and nothing else:`,
    "```tool",
    `{"name": "tool_name", "arguments": { … }}`,
    "```",
    `Rules:`,
    `- A tool call MUST be inside the \`\`\`tool fenced block above. Never write a tool call as plain text.`,
    `- After you receive TOOL_RESULT, continue: either the next tool block or your FINAL answer.`,
    `- The FINAL answer for the user is plain text ONLY (no fences, no JSON, no tool names) — warm, concise, for a 13-year-old.`,
    `Available tools:`,
    specs,
  ].join("\n");
}

// ---------------- tool execution ----------------

async function loadTools(): Promise<AgentTool[]> {
  const tools: AgentTool[] = [...BUILTIN_TOOLS];
  try {
    tools.push(...(await mcpAgentTools()));
  } catch {
    /* MCP unavailable → builtins only */
  }
  try {
    tools.push(...(await connectorAgentTools()));
  } catch {
    /* connectors unavailable → builtins only */
  }
  return tools;
}

function summarizeOutput(output: unknown): string {
  const s = typeof output === "string" ? output : JSON.stringify(output);
  return (s ?? "").slice(0, 80);
}

async function executeTool(
  tool: AgentTool,
  args: Record<string, unknown>,
  ctx: AgentCtx
): Promise<ToolResult & { action?: AppAction; ms?: number }> {
  const started = Date.now();
  try {
    const res = await tool.run(args, ctx);
    const out: ToolResult & { action?: AppAction; ms?: number } = { ...res };
    if (tool.collectsActions && res.ok) {
      const action = validateAppAction((res.output as { action?: unknown })?.action);
      if (action) out.action = action;
    }
    out.ms = Date.now() - started;
    return out;
  } catch (e) {
    return {
      ok: false,
      output: null,
      error: e instanceof Error ? e.message.slice(0, 160) : "TOOL_CRASH",
      ms: Date.now() - started,
    };
  }
}

function parseArgs(raw: string): Record<string, unknown> {
  try {
    const parsed = JSON.parse(raw || "{}");
    return typeof parsed === "object" && parsed !== null
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

// ---------------- structural leak guard ----------------

function norm(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Track which reading texts this turn touched (tool args + user message). */
function trackTouchedTexts(
  userMessage: string,
  toolCalls: Array<{ name: string; args: Record<string, unknown> }>,
  already: Set<string>
): Set<string> {
  const touched = new Set(already);
  for (const p of PACKS) {
    if (userMessage.toLowerCase().includes(p.id.toLowerCase())) touched.add(p.id);
  }
  for (const c of toolCalls) {
    const id = typeof c.args.textId === "string" ? c.args.textId : null;
    if (id) {
      for (const p of PACKS) {
        if (id === p.id || p.id.toLowerCase() === id.toLowerCase()) touched.add(p.id);
      }
    }
  }
  return touched;
}

/**
 * The STRUCTURAL pedagogy guard — same standard as the hint route.
 * For students (allowReveal=false), if the reply contains a correct
 * option text or a numeric answer of any TOUCHED text, the direct
 * answer is replaced with a Socratic redirect. The guard is
 * conservative: it only fires on texts the conversation actually
 * touched, and never for teacher/judge roles.
 */
export function agentLeakGuard(
  reply: string,
  touchedTextIds: Set<string>,
  allowReveal: boolean,
  lang: Lang
): { reply: string; leaked: boolean } {
  if (allowReveal || !reply) return { reply, leaked: false };
  const r = norm(reply);
  for (const textId of touchedTextIds) {
    const pack = PACKS.find((p) => p.id === textId);
    if (!pack) continue;
    for (const q of pack.questions) {
      if (q.options && q.correct) {
        const correctOpt = q.options.find((o) => o.id === q.correct);
        if (correctOpt) {
          for (const l of ["kk", "ru", "en"] as const) {
            const t = correctOpt.text[l];
            if (!t) continue;
            const n = norm(t);
            // short numeric options: require the digit sequence as a token
            if (/^\d+([.,]\d+)?$/.test(n)) {
              if (new RegExp(`(^|\\s)${escapeRe(n.replace(",", "."))}($|\\s)`).test(r)) {
                return { reply: redirect(lang), leaked: true };
              }
            } else if (n.length >= 3 && r.includes(n)) {
              return { reply: redirect(lang), leaked: true };
            }
          }
        }
      }
      if (q.numeric != null) {
        const v = String(q.numeric.value).replace(".", "[.,]");
        if (new RegExp(`(^|\\D)${v}($|\\D)`).test(r)) {
          return { reply: redirect(lang), leaked: true };
        }
      }
    }
  }
  return { reply, leaked: false };
}

function redirect(lang: Lang): string {
  if (lang === "kk")
    return "Бұл сұраққа дайын жауап айта алмаймын — ОқуЛаб ережесі. Мәтінді өзіңіз іздеуіңіз керек: жылдар тұрған сөйлемдерді бір-бірден оқып шығыңыз. Қай сөйлемде бөгет туралы айтылады?";
  if (lang === "ru")
    return "Готовый ответ на этот вопрос я назвать не могу — правило OqyLab. Ищи сам: перечитай предложения, где перечислены годы. В каком предложении говорится о плотине?";
  return "I can't give the ready answer to this reading question — that is OqyLab's rule. Find it yourself: re-read the sentences that mention the years. Which sentence is about the dam?";
}

// ---------------- mock agent (deterministic, offline-safe) ----------------

async function runMockAgent(
  input: AgentTurnInput,
  ctx: AgentCtx,
  tools: AgentTool[]
): Promise<AgentTurnOutput> {
  const last = [...input.messages].reverse().find((m) => m.role === "user")?.content ?? "";
  const toolTrace: ToolStep[] = [];
  const actions: AppAction[] = [];

  // exercise REAL local tools: calculator on arithmetic, list_texts always
  const arith = last.match(/[-+*/^().\d\s]{3,60}/)?.[0];
  if (arith && /[-+*/^]/.test(arith)) {
    const calc = tools.find((t) => t.schema.function.name === "calculator");
    if (calc) {
      const r = await executeTool(calc, { expression: arith.trim() }, ctx);
      toolTrace.push({ name: "calculator", ok: r.ok, ms: r.ms ?? 0, summary: summarizeOutput(r.output) });
    }
  }
  const lister = tools.find((t) => t.schema.function.name === "list_texts");
  if (lister) {
    const r = await executeTool(lister, {}, ctx);
    toolTrace.push({ name: "list_texts", ok: r.ok, ms: r.ms ?? 0, summary: summarizeOutput(r.output) });
  }
  // navigate action when a tab name is mentioned
  const tabHit = [
    "reading", "quizzes", "tutor", "teacher", "pitch", "hall", "games",
    "family", "district", "clubs", "namelab", "install", "jury", "underhood", "ethics",
  ].find((x) => new RegExp(`\\b${x}\\b`, "i").test(last));
  if (tabHit) {
    const a = validateAppAction({ action: "navigate", tab: tabHit });
    if (a) actions.push(a);
  }
  const reply =
    input.lang === "kk"
      ? "Офлайн-режим: жергілікті құралдармен жұмыс істеп тұрмын (ессептеуіш, мәтіндер тізімі). Толық ЖИ жауаптары үшін интернет немесе жергілікті модель қосылуы керек."
      : input.lang === "ru"
        ? "Офлайн-режим: работаю локальными инструментами (калькулятор, список текстов). Для полных ответов ИИ нужен интернет или подключённая локальная модель."
        : "Offline mode: running with local tools (calculator, text list). Full AI replies need internet or a connected local model.";
  return { reply, provider: "mock", toolTrace, actions, steps: toolTrace.length, protocol: "mock" };
}

// ---------------- ReAct parsing ----------------

export function parseReactToolCall(text: string): { name: string; arguments: Record<string, unknown> } | null {
  const fenced = text.match(/```(?:tool|json)?\s*([\s\S]*?)```/);
  const candidate = fenced?.[1] ?? (text.trim().startsWith("{") ? text : null);
  if (candidate) {
    try {
      const parsed = JSON.parse(candidate.trim()) as {
        name?: string;
        arguments?: Record<string, unknown>;
      };
      if (typeof parsed.name === "string" && parsed.name) {
        return { name: parsed.name, arguments: parsed.arguments ?? {} };
      }
    } catch {
      /* not a JSON tool call */
    }
  }
  // loose format some models produce: "tool_name\n{...}" or "tool_name {...}"
  const loose = text
    .trim()
    .match(/^([a-z_][a-z0-9_]*)\s*[\n\r]+(\{[\s\S]*\})\s*$/i);
  if (loose) {
    try {
      const args = JSON.parse(loose[2]) as Record<string, unknown>;
      // the loose JSON may itself be {name, arguments} or the raw arguments
      if (typeof args.name === "string" && args.arguments) {
        return { name: args.name as string, arguments: args.arguments as Record<string, unknown> };
      }
      return { name: loose[1], arguments: args };
    } catch {
      /* ignore */
    }
  }
  return null;
}

// ---------------- main runner ----------------

export async function runAgentTurn(input: AgentTurnInput): Promise<AgentTurnOutput> {
  if (rateLimited(input.sessionId)) {
    return {
      reply: "RATE_LIMIT",
      provider: "none",
      toolTrace: [],
      actions: [],
      steps: 0,
      protocol: "react",
    };
  }

  const lang = input.lang;
  const role: AgentRole = input.role ?? "student";
  const ctx: AgentCtx = {
    lang,
    allowReveal: role === "teacher" || role === "judge" || input.context?.phase === "done",
    sessionId: input.sessionId,
    online: input.context?.online ?? true,
  };

  const tools = await loadTools();

  // texts this conversation touches (user message + tool calls) —
  // the structural leak guard only fires on these
  const lastUser = [...input.messages].reverse().find((m) => m.role === "user")?.content ?? "";
  const touchedTextIds = trackTouchedTexts(lastUser, [], new Set());

  // mock mode: scripted agent over real tools (tests + offline demos)
  if (process.env.OQYLAB_AI_MOCK === "1") {
    const out = await runMockAgent(input, ctx, tools);
    await persistRun(input, out, "mock").catch(() => {});
    return out;
  }

  // skill prompt
  let skillPrompt = "";
  if (input.skillSlug) {
    const builtin = builtinSkill(input.skillSlug);
    if (builtin) {
      skillPrompt = builtin.systemPrompt(lang);
    } else {
      const skills = await listSkills(lang);
      const found = skills.find((s) => s.slug === input.skillSlug);
      if (found) skillPrompt = found.systemPrompt;
    }
  }

  const system = [
    personaPrompt(lang, role, input.context ?? {}),
    skillPrompt,
  ]
    .filter(Boolean)
    .join("\n\n");

  const history: AiChatMessage[] = [
    { role: "system", content: system },
    ...input.messages
      .slice(-MAX_MESSAGES)
      .map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }) as AiChatMessage),
  ];

  const toolTrace: ToolStep[] = [];
  const actions: AppAction[] = [];
  const seenActions = new Set<string>();
  const collectAction = (a: AppAction) => {
    const key = JSON.stringify(a);
    if (!seenActions.has(key) && actions.length < 5) {
      seenActions.add(key);
      actions.push(a);
    }
  };

  // ---------- pass 1: native tool calling ----------
  const nativeAttempt = await nativeLoop(history, tools, ctx, toolTrace, collectAction, actions, touchedTextIds);
  if (nativeAttempt) {
    const guarded = agentLeakGuard(nativeAttempt.reply, touchedTextIds, ctx.allowReveal, lang);
    nativeAttempt.reply = guarded.reply;
    nativeAttempt.leakGuarded = guarded.leaked;
    await persistRun(input, nativeAttempt, nativeAttempt.protocol).catch(() => {});
    return nativeAttempt;
  }

  // ---------- pass 2: ReAct (any provider) ----------
  const reactOut = await reactLoop(history, tools, ctx, toolTrace, collectAction, actions, touchedTextIds);
  const guardedReact = agentLeakGuard(reactOut.reply, touchedTextIds, ctx.allowReveal, lang);
  reactOut.reply = guardedReact.reply;
  reactOut.leakGuarded = guardedReact.leaked;
  await persistRun(input, reactOut, reactOut.protocol).catch(() => {});
  return reactOut;
}

async function nativeLoop(
  baseHistory: AiChatMessage[],
  tools: AgentTool[],
  ctx: AgentCtx,
  toolTrace: ToolStep[],
  collectAction: (a: AppAction) => void,
  actions: AppAction[],
  touchedTextIds: Set<string>
): Promise<AgentTurnOutput | null> {
  const schemas: ToolSchema[] = tools.map((t) => t.schema);
  const history = [...baseHistory];
  for (let step = 0; step < MAX_STEPS; step++) {
    const out = await aiChat(
      { messages: history, tools: schemas, maxTokens: 1400 },
      { feature: "agent", requireTools: true, totalTimeoutMs: 55000 }
    );
    if (!out.ok) return null; // no native provider or all failed → ReAct
    const { result } = out;
    const calls: RawToolCall[] = result.toolCalls ?? [];
    if (!calls.length) {
      return {
        reply: result.text.trim(),
        provider: result.providerKind,
        model: result.model,
        toolTrace,
        actions,
        steps: step + 1,
        protocol: "native",
      };
    }
    // execute each call, append messages
    history.push({
      role: "assistant",
      content: result.text ?? "",
      toolCalls: calls,
    });
    for (const call of calls) {
      const tool = tools.find((t) => t.schema.function.name === call.function.name);
      const args = parseArgs(call.function.arguments);
      trackTouchedTexts("", [{ name: call.function.name, args }], touchedTextIds);
      if (!tool) {
        toolTrace.push({ name: call.function.name, ok: false, ms: 0, summary: "unknown tool" });
        history.push({
          role: "tool",
          toolCallId: call.id,
          content: JSON.stringify({ error: "UNKNOWN_TOOL" }).slice(0, 2000),
        });
        continue;
      }
      const res = await executeTool(tool, args, ctx);
      toolTrace.push({
        name: tool.schema.function.name,
        ok: res.ok,
        ms: res.ms ?? 0,
        summary: res.ok
          ? summarizeOutput(res.output)
          : (res.error ?? "").slice(0, 80),
      });
      if ("action" in res && res.action) collectAction(res.action);
      history.push({
        role: "tool",
        toolCallId: call.id,
        content: JSON.stringify(res.output ?? { error: res.error }).slice(0, 4000),
      });
    }
    // after tool results the model produces either more calls or the answer — loop
  }
  return {
    reply: "",
    provider: "native",
    toolTrace,
    actions,
    steps: MAX_STEPS,
    protocol: "native",
  };
}

async function reactLoop(
  baseHistory: AiChatMessage[],
  tools: AgentTool[],
  ctx: AgentCtx,
  toolTrace: ToolStep[],
  collectAction: (a: AppAction) => void,
  actions: AppAction[],
  touchedTextIds: Set<string>
): Promise<AgentTurnOutput> {
  const history = [...baseHistory];
  history.push({ role: "system", content: reactProtocol(tools) });
  let provider = "none";
  let model: string | undefined;
  let reply = "";
  for (let step = 0; step < MAX_STEPS; step++) {
    const out = await aiChat(
      { messages: history, maxTokens: 1200, temperature: 0.3 },
      { feature: "agent-react", totalTimeoutMs: 55000 }
    );
    if (!out.ok) {
      return {
        reply: "",
        provider: out.error,
        toolTrace,
        actions,
        steps: step,
        protocol: "react",
      };
    }
    provider = out.result.providerKind;
    model = out.result.model;
    const text = out.result.text.trim();
    const call = parseReactToolCall(text);
    if (!call) {
      // strip any stray fence markers from the final answer
      reply = text.replace(/```(?:tool|json)?/g, "").trim();
      return { reply, provider, model, toolTrace, actions, steps: step + 1, protocol: "react" };
    }
    const tool = tools.find((t) => t.schema.function.name === call.name);
    trackTouchedTexts("", [{ name: call.name, args: call.arguments }], touchedTextIds);
    if (!tool) {
      toolTrace.push({ name: call.name, ok: false, ms: 0, summary: "unknown tool" });
      history.push({
        role: "user",
        content: `TOOL_RESULT ${call.name}: ${JSON.stringify({ error: "UNKNOWN_TOOL" })}`.slice(0, 2000),
      });
      continue;
    }
    const res = await executeTool(tool, call.arguments, ctx);
    toolTrace.push({
      name: tool.schema.function.name,
      ok: res.ok,
      ms: res.ms ?? 0,
      summary: res.ok ? summarizeOutput(res.output) : (res.error ?? "").slice(0, 80),
    });
    if ("action" in res && res.action) collectAction(res.action);
    history.push({ role: "assistant", content: text.slice(0, 2000) });
    history.push({
      role: "user",
      content: `TOOL_RESULT ${call.name}: ${JSON.stringify(res.output ?? { error: res.error }).slice(0, 3500)}\nContinue. Reply with the next tool block or the final answer for the user.`.slice(
        0,
        4000
      ),
    });
  }
  return { reply, provider, model, toolTrace, actions, steps: MAX_STEPS, protocol: "react" };
}

async function persistRun(
  input: AgentTurnInput,
  out: AgentTurnOutput,
  protocol: string
): Promise<void> {
  await db.agentRun.create({
    data: {
      sessionId: input.sessionId.slice(0, 64),
      providerKind: out.provider.slice(0, 40),
      userMessage:
        [...input.messages].reverse().find((m) => m.role === "user")?.content.slice(0, 500) ?? "",
      reply: out.reply.slice(0, 2000),
      toolsJson: JSON.stringify(out.toolTrace.slice(0, 12)),
      actionsJson: JSON.stringify(out.actions),
      skillSlug: input.skillSlug ?? null,
    },
  });
  void protocol;
}
