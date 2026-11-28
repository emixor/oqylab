"use client";

// ============================================================
// QuizzesTab — AI quiz generator (grades 7-9) + runner.
// Online: POST /api/oqylab/quiz (bounded AbortController timeout, zod
// shape check). Offline/failure: deterministic built-in bank about
// Kazakhstan (6 bilingual questions, rotated by topic hash) + bankBadge.
// Finished runs are stored locally AND POSTed fire-and-forget
// to /api/oqylab/quiz-attempt (errors ignored by design).
// ============================================================

import { useState } from "react";
import { z } from "zod";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { useOqyLab } from "@/lib/oqylab/store";
import { t } from "@/lib/oqylab/i18n";
import { tri, type Lang } from "@/lib/oqylab/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ArrowRight,
  Check,
  Layers,
  ListChecks,
  Loader2,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
} from "lucide-react";

// ---------- local history store ----------

function safeStorage(): Storage {
  const mem = new Map<string, string>();
  const memStorage: Storage = {
    get length() {
      return mem.size;
    },
    clear: () => mem.clear(),
    getItem: (k) => mem.get(k) ?? null,
    key: (i) => Array.from(mem.keys())[i] ?? null,
    removeItem: (k) => mem.delete(k),
    setItem: (k, v) => mem.set(k, String(v)),
  };
  try {
    const probe = "__oqylab_quiz_probe__";
    window.localStorage.setItem(probe, "1");
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch {
    return memStorage;
  }
}

export interface QuizHistoryItem {
  id: string;
  topic: string;
  score: number;
  total: number;
  source: "ai" | "bank";
  ts: number;
}

interface QuizHistoryState {
  history: QuizHistoryItem[];
  addHistory: (item: Omit<QuizHistoryItem, "id">) => void;
}

function uid(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export const useQuizHistory = create<QuizHistoryState>()(
  persist(
    (set, get) => ({
      history: [],
      addHistory: (item) =>
        set({
          history: [{ ...item, id: uid() }, ...get().history].slice(0, 100),
        }),
    }),
    {
      name: "oqylab-quizzes",
      storage: createJSONStorage(() =>
        typeof window !== "undefined"
          ? safeStorage()
          : (undefined as unknown as Storage)
      ),
      partialize: (s) => ({ history: s.history }),
    }
  )
);

// ---------- offline bank (Kazakhstan general knowledge) ----------

interface BankQ {
  q: { kk: string; ru: string };
  options: Array<{ kk: string; ru: string }>;
  correct: 0 | 1 | 2 | 3;
}

const BANK: BankQ[] = [
  {
    q: { kk: "Қазақстанның астанасы қай қала?", ru: "Столица Казахстана — какой город?" },
    options: [
      { kk: "Алматы", ru: "Алматы" },
      { kk: "Астана", ru: "Астана" },
      { kk: "Шымкент", ru: "Шымкент" },
      { kk: "Қарағанды", ru: "Караганда" },
    ],
    correct: 1,
  },
  {
    q: { kk: "Абай Құнанбайұлы кім болған?", ru: "Кем был Абай Кунанбаев?" },
    options: [
      { kk: "Суретші", ru: "Художник" },
      { kk: "Ақын және ойшыл", ru: "Поэт и мыслитель" },
      { kk: "Ғарышкер", ru: "Космонавт" },
      { kk: "Композитор", ru: "Композитор" },
    ],
    correct: 1,
  },
  {
    q: { kk: "Қазақтың ұлттық музыка аспабы — қайсысы?", ru: "Национальный музыкальный инструмент казахов — какой?" },
    options: [
      { kk: "Домбыра", ru: "Домбра" },
      { kk: "Скрипка", ru: "Скрипка" },
      { kk: "Пианино", ru: "Пианино" },
      { kk: "Гитара", ru: "Гитара" },
    ],
    correct: 0,
  },
  {
    q: { kk: "Қазақстанның мемлекеттік тілі — қай тіл?", ru: "Государственный язык Казахстана — какой?" },
    options: [
      { kk: "Ағылшын тілі", ru: "Английский язык" },
      { kk: "Орыс тілі", ru: "Русский язык" },
      { kk: "Қазақ тілі", ru: "Казахский язык" },
      { kk: "Өзбек тілі", ru: "Узбекский язык" },
    ],
    correct: 2,
  },
  {
    q: { kk: "Байқоңыр ғарыш айлағы қай облыстың жерінде орналасқан?", ru: "На территории какой области находится космодром Байконур?" },
    options: [
      { kk: "Қызылорда облысы", ru: "Кызылординская область" },
      { kk: "Алматы облысы", ru: "Алматинская область" },
      { kk: "Ақмола облысы", ru: "Акмолинская область" },
      { kk: "Маңғыстау облысы", ru: "Мангистауская область" },
    ],
    correct: 0,
  },
  {
    q: { kk: "«Менің атым Қожа» повесінің авторы кім?", ru: "Кто автор повести «Меня зовут Кожа»?" },
    options: [
      { kk: "Мұхтар Әуезов", ru: "Мухтар Ауэзов" },
      { kk: "Ілияс Есенберлин", ru: "Ильяс Есенберлин" },
      { kk: "Бердібек Соқпақбаев", ru: "Бердбек Сокпакбаев" },
      { kk: "Сәкен Сейфуллин", ru: "Сакен Сейфуллин" },
    ],
    correct: 2,
  },
];

interface RunQ {
  q: string;
  options: string[];
  correct: number;
}

/** Deterministic bank slice: rotated by topic hash, always the same for a topic. */
function bankQuestions(topic: string, count: number, lang: Lang): RunQ[] {
  const n = Math.min(count, BANK.length);
  const offset =
    Array.from(topic).reduce((a, c) => a + c.charCodeAt(0), 0) % BANK.length;
  const out: RunQ[] = [];
  for (let i = 0; i < n; i++) {
    const b = BANK[(offset + i) % BANK.length];
    out.push({
      q: b.q[lang],
      options: b.options.map((o) => o[lang]),
      correct: b.correct,
    });
  }
  return out;
}

// ---------- client-side shape validation of the AI reply ----------

const aiQuizSchema = z.object({
  questions: z
    .array(
      z.object({
        q: z.string().min(1),
        options: z.array(z.string().min(1)).length(4),
        correct: z.number().int().min(0).max(3),
      })
    )
    .min(1)
    .max(10),
});

type AiQuiz = z.infer<typeof aiQuizSchema>;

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

const inputCls =
  "w-full rounded-md border-2 border-ink bg-card px-3 py-2.5 text-base min-h-11";

export function QuizzesTab() {
  const profile = useOqyLab((s) => s.profile);
  const identity = profile?.identity;
  const lang: Lang = profile?.lang ?? "kk";
  const d = t(lang);

  const history = useQuizHistory((s) => s.history);
  const addHistory = useQuizHistory((s) => s.addHistory);

  const [topic, setTopic] = useState("");
  const [count, setCount] = useState(5);
  const [generating, setGenerating] = useState(false);
  const [phase, setPhase] = useState<"form" | "run" | "done">("form");
  const [questions, setQuestions] = useState<RunQ[]>([]);
  const [source, setSource] = useState<"ai" | "bank">("bank");
  const [current, setCurrent] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [runTopic, setRunTopic] = useState("");

  const startQuiz = (qs: RunQ[], src: "ai" | "bank", label: string) => {
    setQuestions(qs);
    setSource(src);
    setRunTopic(label);
    setCurrent(0);
    setPicked(null);
    setScore(0);
    setPhase("run");
  };

  const generate = async () => {
    const cleanTopic = topic.trim();
    if (!cleanTopic || generating) return;
    setGenerating(true);
    // The quiz route holds an 8s deadline server-side; the client waits up
    // to 9s so the AI path can actually land (measured: z-ai ≈5-6s), then
    // falls back to the bank — bounded either way, never hangs.
    const res = await apiPost<AiQuiz>("/api/oqylab/quiz", { topic: cleanTopic, count, lang }, 9000);
    let qs: RunQ[] | null = null;
    if (res.ok) {
      const parsed = aiQuizSchema.safeParse(res.data);
      if (parsed.success) qs = parsed.data.questions;
    }
    if (qs && qs.length > 0) {
      startQuiz(qs.slice(0, count), "ai", cleanTopic);
    } else {
      startQuiz(bankQuestions(cleanTopic, count, lang), "bank", cleanTopic);
    }
    setGenerating(false);
  };

  const pick = (idx: number) => {
    if (picked !== null) return;
    setPicked(idx);
    if (idx === questions[current].correct) setScore((s) => s + 1);
  };

  const next = () => {
    if (current + 1 >= questions.length) {
      finish();
    } else {
      setCurrent((c) => c + 1);
      setPicked(null);
    }
  };

  const finish = () => {
    const total = questions.length;
    const finalScore = score;
    setPhase("done");
    // local history
    addHistory({ topic: runTopic, score: finalScore, total, source, ts: Date.now() });
    // fire-and-forget server sync (errors ignored by design)
    fetch("/api/oqylab/quiz-attempt", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        topic: runTopic,
        lang,
        score: finalScore,
        total,
        studentId: identity,
        questions: questions.map((q) => ({ q: q.q, options: q.options, correct: q.correct })),
      }),
    }).catch(() => {});
  };

  // ---------- done screen ----------
  if (phase === "done") {
    const total = questions.length;
    const pct = Math.round((score / Math.max(1, total)) * 100);
    return (
      <div className="space-y-4 pb-8">
        <div className="text-center space-y-2 pt-2">
          <Trophy className="h-10 w-10 mx-auto text-amber-ink" aria-hidden />
          <h2 className="font-bold text-2xl">{d.quizzes.yourScore}</h2>
          <p className="font-code font-bold text-4xl">
            <span className={score / Math.max(1, total) >= 0.7 ? "text-success" : "text-ink"}>
              {score}
            </span>
            <span className="text-ink-faint">/{total}</span>
          </p>
          <p className="text-sm text-muted-foreground">
            {runTopic} ·{" "}
            <span className={source === "ai" ? "text-teal-ink" : "text-amber-ink"}>
              {source === "ai" ? d.quizzes.aiBadge : d.quizzes.bankBadge}
            </span>
          </p>
        </div>
        <Card>
          <CardContent className="flex flex-col sm:flex-row gap-3 py-2">
            <button
              onClick={() => startQuiz(questions, source, runTopic)}
              className="btn-hard rounded-lg px-5 py-2.5 min-h-11 font-semibold bg-primary text-primary-foreground flex items-center justify-center gap-2 flex-1"
            >
              <RotateCcw className="h-4 w-4" aria-hidden /> {d.quizzes.retry}
            </button>
            <button
              onClick={() => setPhase("form")}
              className="btn-hard rounded-lg px-5 py-2.5 min-h-11 font-semibold bg-card flex items-center justify-center gap-2 flex-1"
            >
              <Sparkles className="h-4 w-4" aria-hidden /> {d.quizzes.generate}
            </button>
          </CardContent>
        </Card>
        <HistoryList lang={lang} history={history} />
      </div>
    );
  }

  // ---------- runner ----------
  if (phase === "run") {
    const q = questions[current];
    return (
      <div className="space-y-4 pb-8">
        <div className="flex items-center justify-between gap-2 pt-2">
          <h2 className="font-bold text-xl flex items-center gap-2">
            <Layers className="h-5 w-5 text-primary" aria-hidden /> {d.quizzes.title}
          </h2>
          <span className="font-code text-sm font-bold text-ink-soft">
            {d.quizzes.question} {current + 1}{d.quizzes.of}{questions.length}
          </span>
        </div>

        <div className="h-3 rounded-full bg-paper-deep overflow-hidden" aria-hidden>
          <div
            className="h-full bg-primary rounded-full transition-all"
            style={{ width: `${((current + (picked !== null ? 1 : 0)) / questions.length) * 100}%` }}
          />
        </div>

        <Card className="border-2 border-ink">
          <CardContent className="space-y-4 py-2">
            <p className="font-bold text-lg text-read">{q.q}</p>
            <div className="grid gap-3">
              {q.options.map((opt, idx) => {
                const isCorrect = idx === q.correct;
                const isPicked = idx === picked;
                let cls = "bg-card";
                if (picked !== null) {
                  if (isCorrect) cls = "bg-success text-primary-foreground";
                  else if (isPicked) cls = "bg-coral text-destructive-foreground";
                  else cls = "bg-card opacity-60";
                }
                return (
                  <button
                    key={idx}
                    onClick={() => pick(idx)}
                    disabled={picked !== null}
                    className={`btn-hard rounded-lg px-4 py-3 min-h-11 text-left font-semibold text-base flex items-start gap-2.5 ${cls}`}
                  >
                    <span className="font-code text-sm mt-0.5 shrink-0" aria-hidden>
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="flex-1">{opt}</span>
                    {picked !== null && isCorrect && (
                      <Check className="h-5 w-5 shrink-0 mt-0.5" aria-hidden />
                    )}
                    {picked !== null && isPicked && !isCorrect && (
                      <X className="h-5 w-5 shrink-0 mt-0.5" aria-hidden />
                    )}
                  </button>
                );
              })}
            </div>
            {picked !== null && (
              <button
                onClick={next}
                className="btn-hard rounded-lg px-5 py-2.5 min-h-11 font-semibold bg-secondary text-secondary-foreground flex items-center gap-2 w-full sm:w-auto"
              >
                {current + 1 >= questions.length ? d.quizzes.finish : d.common.next}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
            )}
          </CardContent>
        </Card>

        <p className="text-xs text-muted-foreground text-center">
          {source === "ai" ? d.quizzes.aiBadge : d.quizzes.bankBadge} · {runTopic}
        </p>
      </div>
    );
  }

  // ---------- form ----------
  return (
    <div className="space-y-4 pb-8">
      <div className="pt-2">
        <h2 className="font-bold text-2xl flex items-center gap-2">
          <Layers className="h-6 w-6 text-primary" aria-hidden /> {d.quizzes.title}
        </h2>
        <p className="hand-note text-base mt-1">
          {tri(lang, "Тақырыпты жаз — квиз дайын болады", "Напиши тему — квиз будет готов", "Type a topic — the quiz will be ready")}
        </p>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-teal-ink" aria-hidden /> {d.quizzes.generate}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <label htmlFor="quiz-topic" className="text-sm font-medium">
              {d.quizzes.topic}
            </label>
            <input
              id="quiz-topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") generate();
              }}
              maxLength={120}
              className={`mt-1 ${inputCls}`}
              placeholder={d.quizzes.topicPh}
            />
          </div>
          <div>
            <label htmlFor="quiz-count" className="text-sm font-medium">
              {d.quizzes.count}
            </label>
            <select
              id="quiz-count"
              value={count}
              onChange={(e) => setCount(parseInt(e.target.value, 10))}
              className={`mt-1 ${inputCls}`}
            >
              {[3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
          <button
            onClick={generate}
            disabled={!topic.trim() || generating}
            className="btn-hard rounded-lg px-5 py-2.5 min-h-11 font-bold text-base bg-primary text-primary-foreground w-full flex items-center justify-center gap-2"
          >
            {generating ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> {d.common.loading}
              </>
            ) : (
              <>
                <Sparkles className="h-5 w-5" aria-hidden /> {d.quizzes.start}
              </>
            )}
          </button>
          <p className="text-xs text-muted-foreground">
            {tri(
              lang,
              "Желі болмаса — Қазақстан туралы банк сұрақтары жұмыс істейді.",
              "Если сети нет — сработает банк вопросов о Казахстане.",
              "No network — the Kazakhstan question bank still works."
            )}
          </p>
        </CardContent>
      </Card>

      <HistoryList lang={lang} history={history} />
    </div>
  );
}

// ---------- shared history list ----------

function HistoryList({ lang, history }: { lang: Lang; history: QuizHistoryItem[] }) {
  const d = t(lang);
  if (history.length === 0) return null;
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <ListChecks className="h-4 w-4" aria-hidden /> {d.quizzes.myQuizzes}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="max-h-96 overflow-y-auto oqy-scroll space-y-2 pr-1">
          {history.map((h) => (
            <div
              key={h.id}
              className="rounded-lg border-2 border-border bg-paper-deep p-3 flex items-center gap-3"
            >
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sm truncate">{h.topic}</p>
                <p className="text-xs text-muted-foreground font-code">
                  {(() => {
                    try {
                      return new Date(h.ts).toLocaleDateString(
                        tri(lang, "kk-KZ", "ru-RU", "en-US"),
                        { day: "numeric", month: "short" }
                      );
                    } catch {
                      return new Date(h.ts).toISOString().slice(0, 10);
                    }
                  })()}
                </p>
              </div>
              <span
                className={`text-[10px] font-bold uppercase rounded px-1.5 py-0.5 border ${
                  h.source === "ai"
                    ? "text-teal-ink border-teal-ink/50"
                    : "text-amber-ink border-amber-ink/50"
                }`}
              >
                {h.source === "ai" ? d.quizzes.aiBadge : d.quizzes.bankBadge}
              </span>
              <span className="font-code font-bold text-sm shrink-0">
                {h.score}/{h.total}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
