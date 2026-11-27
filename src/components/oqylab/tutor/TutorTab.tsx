"use client";

// ============================================================
// TutorTab — Socratic AI reading coach (grades 7-9).
// POST /api/oqylab/tutor {messages (last 6), lang} — 5s timeout,
// zod shape check. The tutor NEVER reveals answers (enforced
// server-side); here we add an offline bank of guiding questions.
// 6-turn cap → capMsg + disabled input. Offline → offlineMsg as a
// system bubble + a deterministic bank reply tagged bankReply.
// NO names are sent: only the message contents.
// ============================================================

import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { useOqyLab } from "@/lib/oqylab/store";
import { t } from "@/lib/oqylab/i18n";
import type { Lang } from "@/lib/oqylab/schema";
import { Card, CardContent } from "@/components/ui/card";
import { useOnline } from "../shared/useOfflineReady";
import { Brain, Loader2, RotateCcw, Send } from "lucide-react";

type TutorPhase = "retry" | "prove" | "done";

const MAX_TURNS = 6;

interface ChatMsg {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  fromBank?: boolean;
}

function uid(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

// ---------- offline bank of guiding questions ----------

const LOCAL_BANK: Record<Lang, string[]> = {
  kk: [
    "Мәтінді баяу оқып шық: сұраққа жауап беретін сөйлем қай жерде тұр? Нөмірін ата.",
    "Жақсы ой! Енді «сондықтан…» деп өз дәлеліңді айтып көр.",
    "Дерек пен пікірді айыра аласың ба? Мәтіндегі қай сөйлем — дерек?",
    "Өз жауабыңа қай сөйлем арқылы келдің? Сол сөйлемді тауып оқы.",
    "Бір сөйлемді екі рет оқы: біріншіде не байқадың, екіншісінде не өзгерді?",
    "Егер осы сөйлемді алып тастасақ, мәтінден не жоғалады?",
  ],
  ru: [
    "Перечитай текст не спеша: в каком предложении спрятан ответ? Назови его номер.",
    "Хорошая мысль! А теперь продолжи «поэтому…» и выскажи своё доказательство.",
    "Можешь отличить факт от мнения? Какое предложение в тексте — факт?",
    "Через какое предложение ты пришёл к своему ответу? Найди и прочитай его.",
    "Прочитай одно предложение дважды: что заметил в первый раз, а что во второй?",
    "Если убрать это предложение — что пропадёт из текста?",
  ],
};

// ---------- client-side shape validation ----------

const tutorReplySchema = z.object({
  reply: z.string().nullable(),
  fallback: z.boolean(),
});

type TutorReply = z.infer<typeof tutorReplySchema>;

async function apiPost<T>(
  url: string,
  body: unknown,
  timeoutMs = 5000
): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    const json = (await res.json()) as { ok?: boolean; data?: T; error?: string };
    if (json && json.ok === true && json.data !== undefined)
      return { ok: true, data: json.data };
    return { ok: false, error: json?.error ?? "BAD_RESPONSE" };
  } catch {
    return { ok: false, error: "NETWORK" };
  } finally {
    clearTimeout(timer);
  }
}

// ---------- component ----------

export function TutorTab() {
  const profile = useOqyLab((s) => s.profile);
  const lang: Lang = profile?.lang ?? "kk";
  const d = t(lang);
  const online = useOnline();

  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState<TutorPhase>("retry");
  const bottom = useRef<HTMLDivElement | null>(null);

  // The intro bubble is DERIVED (always in the current language),
  // never stored — so a language switch re-renders it for free.
  const intro: ChatMsg = {
    id: "intro",
    role: "assistant",
    content: d.tutor.intro,
  };
  const display: ChatMsg[] = [intro, ...messages];

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  const userTurns = messages.filter((m) => m.role === "user").length;
  const capped = userTurns >= MAX_TURNS;

  const push = (m: Omit<ChatMsg, "id">) =>
    setMessages((prev) => [...prev, { ...m, id: uid() }]);

  const bankReply = (turn: number, l: Lang) =>
    LOCAL_BANK[l][(turn - 1 + LOCAL_BANK[l].length) % LOCAL_BANK[l].length];

  const send = async (text?: string) => {
    const content = (text ?? draft).trim();
    if (!content || busy || capped) return;
    setDraft("");
    push({ role: "user", content });
    setBusy(true);

    const nextTurn = userTurns + 1; // this user bubble is turn N
    let gotReply = false;

    if (online) {
      // only role+content pairs, last 6 — never any personal data
      const convo = [
        ...display,
        { id: "tmp", role: "user" as const, content },
      ]
        .filter((m) => m.role === "user" || m.role === "assistant")
        .slice(-6)
        .map((m) => ({ role: m.role, content: m.content }));
      const res = await apiPost<TutorReply>(
        "/api/oqylab/tutor",
        { messages: convo, lang, phase },
        5000
      );
      if (res.ok) {
        const parsed = tutorReplySchema.safeParse(res.data);
        if (parsed.success && parsed.data.reply && !parsed.data.fallback) {
          push({ role: "assistant", content: parsed.data.reply });
          gotReply = true;
        }
      }
    }

    if (!gotReply) {
      if (!online) {
        push({ role: "system", content: d.tutor.offlineMsg });
      }
      push({ role: "assistant", content: bankReply(nextTurn, lang), fromBank: true });
    }

    setBusy(false);

    if (nextTurn >= MAX_TURNS) {
      push({ role: "system", content: d.tutor.capMsg });
    }
  };

  const reset = () => {
    setMessages([]);
    setDraft("");
    setBusy(false);
  };

  return (
    <div className="space-y-4 pb-8">
      <div className="pt-2 flex items-center gap-3">
        <h2 className="font-bold text-2xl flex items-center gap-2 flex-1">
          <Brain className="h-6 w-6 text-primary" aria-hidden /> {d.tutor.title}
        </h2>
        <span className="font-code text-sm text-ink-soft" aria-live="polite">
          {Math.min(userTurns, MAX_TURNS)}/{MAX_TURNS}
        </span>
        <button
          onClick={reset}
          className="h-11 w-11 rounded-lg border-2 border-ink bg-card btn-hard flex items-center justify-center"
          aria-label={d.common.retry}
          title={d.common.retry}
        >
          <RotateCcw className="h-4 w-4" aria-hidden />
        </button>
      </div>

      {/* phase selector (W6): per-phase leak rules on the server */}
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={d.tutor.phase}>
        {([
          ["retry", d.tutor.phaseRetry],
          ["prove", d.tutor.phaseProve],
          ["done", d.tutor.phaseDone],
        ] as Array<[TutorPhase, string]>).map(([ph, label]) => (
          <button
            key={ph}
            role="radio"
            aria-checked={phase === ph}
            onClick={() => setPhase(ph)}
            className={`btn-hard rounded-lg px-3 py-2 min-h-11 text-xs font-semibold ${
              phase === ph
                ? "bg-secondary text-secondary-foreground"
                : "bg-card text-ink-soft"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <Card className="border-2 border-ink">
        <CardContent className="py-4">
          <div
            className="max-h-[60vh] overflow-y-auto oqy-scroll space-y-2.5 pr-1"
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
                    <p className="text-sm text-read whitespace-pre-wrap break-words">
                      {m.content}
                    </p>
                  </div>
                );
              }
              return (
                <div
                  key={m.id}
                  className="max-w-[90%] rounded-lg bg-card border-2 border-ink px-3 py-2"
                >
                  {m.fromBank && (
                    <span className="inline-block text-[10px] font-bold uppercase rounded px-1.5 py-0.5 border border-amber-ink/50 text-amber-ink mb-1">
                      {d.tutor.bankReply}
                    </span>
                  )}
                  <p className="text-sm text-read whitespace-pre-wrap break-words">
                    {m.content}
                  </p>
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

          {/* canned chips */}
          {!capped && (
            <div className="flex flex-wrap gap-2 mt-3">
              {[d.tutor.chip1, d.tutor.chip2, d.tutor.chip3].map((chip) => (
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
          )}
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
          maxLength={500}
          disabled={capped}
          className="w-full rounded-md border-2 border-ink bg-card px-3 py-2.5 text-base min-h-11 disabled:opacity-55"
          placeholder={capped ? d.tutor.capMsg : d.tutor.placeholder}
          aria-label={d.tutor.placeholder}
        />
        <button
          onClick={() => send()}
          disabled={!draft.trim() || busy || capped}
          className="btn-hard rounded-lg px-4 min-h-11 font-semibold bg-secondary text-secondary-foreground flex items-center gap-1.5 shrink-0"
        >
          <Send className="h-4 w-4" aria-hidden />
          <span className="hidden sm:inline">{d.tutor.send}</span>
        </button>
      </div>
    </div>
  );
}
