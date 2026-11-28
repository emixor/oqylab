"use client";

// ============================================================
// AgentPanel (v2.2) — the AGENTIC AI Tutor chat.
// Coach mode (the classic leak-free Socratic coach) lives in
// TutorTab; this panel is the agent: tool calls are rendered as
// badges, app_control actions execute immediately (validated
// server-side first), skills/role shape the persona, and the
// Connections sheet manages providers/MCP/connectors/skills.
// No personal data leaves the browser: context = tab + θ + streak.
// ============================================================

import { useEffect, useMemo, useRef, useState } from "react";
import { useOqyLab } from "@/lib/oqylab/store";
import { useUiStore, type UiAgentMsg, type UiAgentRole } from "@/lib/oqylab/uistore";
import { t } from "@/lib/oqylab/i18n";
import type { Lang } from "@/lib/oqylab/schema";
import { Card, CardContent } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useOnline } from "../shared/useOfflineReady";
import { apiPost, apiGet, type AgentTurnResult } from "./agentApi";
import { runAgentActions } from "./agentDispatcher";
import { ConnectionsSheet } from "./ConnectionsSheet";
import {
  Bot,
  ChevronDown,
  Loader2,
  Plug,
  RotateCcw,
  Send,
  Sparkles,
  Wrench,
} from "lucide-react";

type AgentRoleUi = UiAgentRole;

type AgentMsg = UiAgentMsg;

type AgentMsgInput = Omit<UiAgentMsg, "id">;

interface SkillView {
  slug: string;
  title: string;
  description: string;
  starters: string[];
  icon: string;
  builtin: boolean;
}

const MAX_TURNS = 24;

function uid(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function AgentPanel({ lang }: { lang: Lang }) {
  const profile = useOqyLab((s) => s.profile);
  const theta = useOqyLab((s) => s.theta);
  const streakDays = useOqyLab((s) => s.streakDays);
  const tab = useUiStore((s) => s.tab);
  const tutorPhase = useUiStore((s) => s.tutorPhase);
  // persistent agent state (survives tab switches — the agent navigates!)
  const messages = useUiStore((s) => s.agentMsgs);
  const setMessages = useUiStore((s) => s.setAgentMsgs);
  const skillSlug = useUiStore((s) => s.agentSkill);
  const setSkillSlug = useUiStore((s) => s.setAgentSkill);
  const role = useUiStore((s) => s.agentRole);
  const setRole = useUiStore((s) => s.setAgentRole);
  const online = useOnline();
  const d = t(lang);
  const a = d.agent;

  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [skills, setSkills] = useState<SkillView[]>([]);
  const [connOpen, setConnOpen] = useState(false);
  const bottom = useRef<HTMLDivElement | null>(null);
  const sessionId = useMemo(() => uid(), []);
  const oauthHandled = useRef(false);

  // load skills (builtins + custom)
  useEffect(() => {
    let alive = true;
    apiGet<{ skills: SkillView[] }>(`/api/ai/skills?lang=${lang}`).then((res) => {
      if (alive && res.ok) setSkills(res.data.skills);
    });
    return () => {
      alive = false;
    };
  }, [lang, connOpen]);

  // OAuth landing: ?code&state on the single / route → exchange
  useEffect(() => {
    if (oauthHandled.current) return;
    try {
      const url = new URL(window.location.href);
      const code = url.searchParams.get("code");
      const state = url.searchParams.get("state");
      if (code && state) {
        oauthHandled.current = true;
        url.searchParams.delete("code");
        url.searchParams.delete("state");
        window.history.replaceState({}, "", url.pathname + (url.search || ""));
        apiPost("/api/ai/connectors", { action: "oauth-exchange", state, code }).then(() => {
          /* the Connections sheet re-fetches on open */
        });
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  const userTurns = messages.filter((m) => m.role === "user").length;
  const capped = userTurns >= MAX_TURNS;
  const activeSkill = skills.find((s) => s.slug === skillSlug) ?? null;

  const push = (m: AgentMsgInput) =>
    setMessages((prev) => [...prev, { ...m, id: uid() }]);

  const send = async (text?: string) => {
    const content = (text ?? draft).trim();
    if (!content || busy || capped) return;
    setDraft("");
    push({ role: "user", content });
    setBusy(true);

    const convo = [...messages, { id: "tmp", role: "user" as const, content }]
      .filter((m) => m.role === "user" || m.role === "assistant")
      .slice(-10)
      .map((m) => ({ role: m.role as "user" | "assistant", content: m.content }));

    const res = await apiPost<AgentTurnResult>("/api/ai/agent", {
      messages: convo,
      lang,
      skillSlug: skillSlug ?? undefined,
      role,
      sessionId,
      context: {
        tab,
        grade: profile?.grade,
        theta: {
          locate: Math.round(theta.locate * 100) / 100,
          interpret: Math.round(theta.interpret * 100) / 100,
          evaluate: Math.round(theta.evaluate * 100) / 100,
        },
        streakDays,
        online,
        phase: tutorPhase,
      },
    });

    if (res.ok && res.data.reply) {
      push({
        role: "assistant",
        content: res.data.reply,
        tools: res.data.toolTrace,
        actions: res.data.actions,
        provider: res.data.provider,
      });
      if (res.data.actions?.length) {
        runAgentActions(res.data.actions as never);
      }
    } else if (res.ok && !res.data.reply && res.data.toolTrace?.length) {
      // tools ran but no text (offline/mock path) — still show the trace
      push({
        role: "assistant",
        content: a.offlineMsg,
        tools: res.data.toolTrace,
        actions: res.data.actions,
        provider: res.data.provider,
        fromBank: true,
      });
      if (res.data.actions?.length) {
        runAgentActions(res.data.actions as never);
      }
    } else if (!online) {
      push({ role: "system", content: a.offlineMsg });
      push({
        role: "assistant",
        content:
          lang === "kk"
            ? "Желісіз де жұмыс істей аламын: есептеу, мәтіндер тізімі, сайтты басқару. Не істейік?"
            : lang === "ru"
              ? "Могу работать и без сети: вычисления, список текстов, управление сайтом. Что сделать?"
              : "I can work offline too: math, the text list, site control. What shall I do?",
        fromBank: true,
      });
    } else {
      push({
        role: "system",
        content: lang === "kk" ? "ЖИ қолжетімсіз — кейінірек қайталаңыз." : lang === "ru" ? "ИИ недоступен — попробуйте позже." : "AI unavailable — try again later.",
      });
    }

    setBusy(false);
  };

  const reset = () => {
    setMessages([]);
    setDraft("");
    setBusy(false);
  };
  const intro: AgentMsg = { id: "intro", role: "assistant", content: a.agentIntro };
  const display = [intro, ...messages];

  return (
    <div className="space-y-3">
      {/* toolbar: mode-independent controls */}
      <div className="flex flex-wrap items-center gap-2">
        {/* role selector — teacher/judge can see answers in text_info */}
        <span className="text-xs font-semibold text-ink-soft">{a.role}:</span>
        <div className="flex gap-1.5" role="radiogroup" aria-label={a.role}>
          {(
            [
              ["student", a.roleStudent],
              ["teacher", a.roleTeacher],
              ["judge", a.roleJudge],
            ] as Array<[AgentRoleUi, string]>
          ).map(([r, label]) => (
            <button
              key={r}
              role="radio"
              aria-checked={role === r}
              onClick={() => setRole(r)}
              className={`btn-hard rounded-lg px-2.5 py-1.5 min-h-9 text-xs font-semibold ${
                role === r ? "bg-secondary text-secondary-foreground" : "bg-card text-ink-soft"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="ml-auto flex items-center gap-2">
          <button
            onClick={() => setConnOpen(true)}
            className="inline-flex items-center gap-1.5 h-10 px-3 rounded-lg border-2 border-ink bg-card btn-hard text-sm font-semibold"
            aria-label={a.connections}
          >
            <Plug className="h-4 w-4" aria-hidden />
            <span className="hidden sm:inline">{a.connections}</span>
          </button>
          <button
            onClick={reset}
            className="h-10 w-10 rounded-lg border-2 border-ink bg-card btn-hard flex items-center justify-center"
            aria-label={d.common.retry}
            title={d.common.retry}
          >
            <RotateCcw className="h-4 w-4" aria-hidden />
          </button>
        </span>
      </div>

      {/* skills */}
      {skills.length > 0 && (
        <div className="flex gap-2 overflow-x-auto oqy-scroll pb-1" aria-label={a.skills}>
          <button
            onClick={() => setSkillSlug(null)}
            className={`shrink-0 rounded-full border-2 px-3 min-h-9 text-xs font-semibold btn-hard ${
              skillSlug === null ? "bg-primary text-primary-foreground border-ink" : "bg-card border-ink text-ink-soft"
            }`}
          >
            <Sparkles className="inline h-3.5 w-3.5 mr-1 -mt-0.5" aria-hidden />
            {d.appName}
          </button>
          {skills.map((s) => (
            <button
              key={s.slug}
              onClick={() => setSkillSlug(s.slug === skillSlug ? null : s.slug)}
              title={s.description}
              aria-pressed={s.slug === skillSlug}
              className={`shrink-0 rounded-full border-2 px-3 min-h-9 text-xs font-semibold btn-hard ${
                s.slug === skillSlug
                  ? "bg-primary text-primary-foreground border-ink"
                  : "bg-card border-ink text-ink-soft"
              }`}
            >
              {s.title}
            </button>
          ))}
        </div>
      )}

      <Card className="border-2 border-ink">
        <CardContent className="py-4">
          <div
            className="max-h-[56vh] overflow-y-auto oqy-scroll space-y-2.5 pr-1"
            aria-label={d.tutor.title}
          >
            {display.map((m) => {
              if (m.role === "system") {
                return (
                  <p
                    key={m.id}
                    className="mx-auto max-w-[92%] rounded-lg border border-dashed border-ink-faint px-3 py-2 text-xs text-muted-foreground text-center"
                  >
                    {m.content}
                  </p>
                );
              }
              if (m.role === "user") {
                return (
                  <div
                    key={m.id}
                    className="max-w-[85%] ml-auto rounded-lg bg-marker-soft border-2 border-ink px-3 py-2"
                  >
                    <p className="text-sm text-read whitespace-pre-wrap break-words">{m.content}</p>
                  </div>
                );
              }
              return (
                <div key={m.id} className="max-w-[92%] rounded-lg bg-card border-2 border-ink px-3 py-2">
                  {m.fromBank && (
                    <span className="inline-block text-[10px] font-bold uppercase rounded px-1.5 py-0.5 border border-amber-ink/50 text-amber-ink mb-1">
                      {d.tutor.bankReply}
                    </span>
                  )}
                  {m.provider && m.provider !== "mock" && m.provider !== "none" && (
                    <span className="ml-1 inline-block text-[10px] font-bold uppercase rounded px-1.5 py-0.5 bg-secondary text-secondary-foreground">
                      {m.provider}
                    </span>
                  )}
                  <p className="text-sm text-read whitespace-pre-wrap break-words">{m.content}</p>
                  {/* tool trace */}
                  {m.tools && m.tools.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {m.tools.map((tool, i) => (
                        <Collapsible key={i}>
                          <CollapsibleTrigger className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground w-full text-left">
                            <Wrench className="h-3 w-3 shrink-0" aria-hidden />
                            <span
                              className={`font-code ${tool.ok ? "" : "text-coral"}`}
                            >
                              {tool.name}
                            </span>
                            <span className="font-code text-ink-faint">{tool.ms}ms</span>
                            {!tool.ok && (
                              <span className="text-coral font-bold uppercase text-[9px]">
                                {a.toolFail}
                              </span>
                            )}
                            <ChevronDown className="h-3 w-3 ml-auto shrink-0" aria-hidden />
                          </CollapsibleTrigger>
                          <CollapsibleContent>
                            <pre className="mt-1 rounded bg-paper-deep border border-border p-2 text-[10px] font-code whitespace-pre-wrap break-all max-h-40 overflow-y-auto oqy-scroll">
                              {tool.summary || (tool.ok ? "ok" : "—")}
                            </pre>
                          </CollapsibleContent>
                        </Collapsible>
                      ))}
                    </div>
                  )}
                  {m.actions && m.actions.length > 0 && (
                    <p className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-bold uppercase text-success">
                      <Bot className="h-3 w-3" aria-hidden /> {a.actionsBadge} × {m.actions.length}
                    </p>
                  )}
                </div>
              );
            })}
            {busy && (
              <div className="max-w-[60%] rounded-lg bg-paper-deep border-2 border-border px-3 py-2 flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-ink-faint" aria-hidden />
                <span className="text-xs text-muted-foreground">{d.common.loading}</span>
              </div>
            )}
            <div ref={bottom} />
          </div>

          {/* starter chips from the active skill */}
          {!capped && activeSkill?.starters?.length ? (
            <div className="flex flex-wrap gap-2 mt-3">
              {activeSkill.starters.slice(0, 3).map((chip) => (
                <button
                  key={chip}
                  onClick={() => send(chip)}
                  disabled={busy}
                  className="rounded-full border-2 border-ink bg-paper-deep px-3.5 min-h-11 text-sm font-medium hover:bg-accent disabled:opacity-55 transition-colors"
                >
                  {chip}
                </button>
              ))}
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* input */}
      <div className="flex gap-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          maxLength={800}
          disabled={capped}
          className="w-full rounded-md border-2 border-ink bg-card px-3 py-2.5 text-base min-h-11 disabled:opacity-55"
          placeholder={capped ? a.capMsg : a.placeholder}
          aria-label={a.placeholder}
        />
        <button
          onClick={() => send()}
          disabled={!draft.trim() || busy || capped}
          className="btn-hard rounded-lg px-4 min-h-11 font-semibold bg-secondary text-secondary-foreground flex items-center gap-1.5 shrink-0"
        >
          <Send className="h-4 w-4" aria-hidden />
          <span className="hidden sm:inline">{a.send}</span>
        </button>
      </div>

      <ConnectionsSheet open={connOpen} onOpenChange={setConnOpen} lang={lang} />
    </div>
  );
}
