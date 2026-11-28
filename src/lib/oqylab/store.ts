"use client";

// ============================================================
// OqyLab store — zustand persist with a SAFE storage wrapper
// (localStorage with in-memory fallback when storage is blocked —
// Izden's pattern). Holds:
//   profile (+anonymous identity), θ per skill, attempts history,
//   the RESUMABLE in-progress question session, sync outbox,
//   class join state, diagnostics PRE/POST, streak, reading log.
// Profile change wipes progress (shared-phone safety, W9).
//
// Model discipline (W1/W2): only the FIRST graded attempt per
// question feeds θ. `outcomeTheta` is the first-check-derived
// outcome used by the model; `outcome` is the final end-state
// outcome used for the 5-outcome profile and trap analytics.
// ============================================================

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Lang, Outcome, Skill, Trap } from "./schema";
import { generateIdentity } from "./identity";
import { updateTheta, TRACE_POINTS, OUTCOME_BASE, hintDecay } from "./engine";

// ---------- safe storage ----------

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
    const probe = "__oqylab_probe__";
    window.localStorage.setItem(probe, "1");
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch {
    return memStorage;
  }
}

// ---------- types ----------

export type Phase = "trace" | "answer" | "reason" | "prove" | "done";

export interface QSession {
  textId: string;
  questionId: string;
  phase: Phase;
  selected: string[]; // evidence unit ids
  answer: string | null;
  confidence: 1 | 2 | 3 | null;
  reason: string | null;
  reasonDeferred: boolean;
  wrongOptions: string[];
  hintsUsed: number;
  evidenceRevealed: boolean;
  withHelp: boolean;
  firstCheck: {
    answerCorrect: boolean;
    evidenceOk: 0 | 1 | 2;
    diagnosis: string;
  } | null;
  outcome: Outcome | null;
  evidenceProvenFinal: boolean;
  thetaStart?: Record<Skill, number>;
  diagnostic?: string;
  startedTs: number;
  updatedTs: number;
}

export interface AttemptRec {
  id: string;
  textId: string;
  questionId: string;
  skill: Skill;
  level: number;
  /** effScore that fed θ (first graded attempt): base(outcomeTheta) × hintDecay */
  score: number;
  hints: number;
  answer?: string;
  ts: number;
  /** final end-state outcome — 5-outcome profile, trap analytics */
  outcome?: Outcome;
  /** outcome derived from the FIRST check — feeds θ (null for non-first tries) */
  outcomeTheta?: Outcome;
  evidenceOk?: number;
  reasonOk?: boolean;
  confidence?: number;
  firstTry: boolean;
  withHelp: boolean;
  diagnostic?: string;
  trap?: Trap;
}

export interface DiagnosticResult {
  ts: number;
  scores: Record<Skill, number>;
  total: number;
}

export interface Profile {
  name: string;
  grade: number;
  lang: Lang;
  identity: string;
  createdAt: number;
}

interface OqyLabState {
  profile: Profile | null;
  theta: Record<Skill, number>;
  traceTotal: number;
  attempts: AttemptRec[];
  session: QSession | null;
  sessionTextDone: string[];
  outbox: AttemptRec[];
  classCode: string | null;
  syncedAt: number | null;
  diagnosticBefore: DiagnosticResult | null;
  diagnosticAfter: DiagnosticResult | null;
  streakDays: number;
  lastActiveDay: string | null;
  readingLog: Array<{ title: string; minutes: number; ts: number }>;
  // WAICY 2026 judge mode (?event=waicy): shows WAICY footer, judge tour and
  // the Under-the-Hood / Ethics tabs. Órleu behaviour is untouched when false.
  waicy: boolean;
  setProfile: (p: { name: string; grade: number; lang: Lang; identity?: string }) => void;
  setWaicy: (v: boolean) => void;
  wipeProgress: () => void;
  resetProfile: () => void;
  setLang: (lang: Lang) => void;
  setHydrated: () => void;
  startSession: (
    textId: string,
    questionId: string,
    opts?: { diagnostic?: string }
  ) => QSession;
  patchSession: (patch: Partial<QSession>) => void;
  clearSession: () => void;
  recordAttempt: (a: {
    textId: string;
    questionId: string;
    skill: Skill;
    level: number;
    hints: number;
    answer?: string;
    outcome: Outcome;
    outcomeTheta: Outcome;
    evidenceOk: number;
    reasonOk?: boolean;
    confidence?: number;
    withHelp: boolean;
    diagnostic?: string;
    trap?: Trap;
  }) => AttemptRec;
  setClass: (code: string | null) => void;
  markSynced: (ids: string[]) => void;
  setDiagnostic: (kind: "before" | "after", r: DiagnosticResult) => void;
  logReading: (title: string, minutes: number) => void;
}

function uid(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function todayKey(d = new Date()): string {
  return d.toISOString().slice(0, 10);
}

const INITIAL_THETA: Record<Skill, number> = {
  locate: 2.5,
  interpret: 2.5,
  evaluate: 2.5,
};

export const useOqyLab = create<OqyLabState>()(
  persist(
    (set, get) => ({
      profile: null,
      waicy: false,
      theta: { ...INITIAL_THETA },
      traceTotal: 0,
      attempts: [],
      session: null,
      sessionTextDone: [],
      outbox: [],
      classCode: null,
      syncedAt: null,
      diagnosticBefore: null,
      diagnosticAfter: null,
      streakDays: 0,
      lastActiveDay: null,
      readingLog: [],

      setProfile: ({ name, grade, lang, identity }) =>
        set({
          profile: {
            name: name.trim() || "Оқушы",
            grade,
            lang,
            identity: identity ?? generateIdentity(),
            createdAt: Date.now(),
          },
          theta: { ...INITIAL_THETA },
          traceTotal: 0,
          attempts: [],
          session: null,
          sessionTextDone: [],
          outbox: [],
          classCode: null,
          syncedAt: null,
          diagnosticBefore: null,
          diagnosticAfter: null,
          streakDays: 0,
          lastActiveDay: todayKey(),
          readingLog: [],
        }),

      wipeProgress: () =>
        set({
          theta: { ...INITIAL_THETA },
          traceTotal: 0,
          attempts: [],
          session: null,
          sessionTextDone: [],
          outbox: [],
          diagnosticBefore: null,
          diagnosticAfter: null,
        }),

      // shared-phone safety (W9): profile change wipes ALL progress —
      // the next student never inherits or leaks the previous data
      resetProfile: () =>
        set({
          profile: null,
          theta: { ...INITIAL_THETA },
          traceTotal: 0,
          attempts: [],
          session: null,
          sessionTextDone: [],
          outbox: [],
          classCode: null,
          syncedAt: null,
          diagnosticBefore: null,
          diagnosticAfter: null,
          streakDays: 0,
          lastActiveDay: null,
          readingLog: [],
        }),

      setLang: (lang) => {
        const p = get().profile;
        if (p) set({ profile: { ...p, lang } });
      },

      setWaicy: (v) => set({ waicy: v }),

      setHydrated: () => set({} as Partial<OqyLabState>),

      startSession: (textId, questionId, opts) => {
        const s: QSession = {
          textId,
          questionId,
          phase: "trace",
          selected: [],
          answer: null,
          confidence: null,
          reason: null,
          reasonDeferred: false,
          wrongOptions: [],
          hintsUsed: 0,
          evidenceRevealed: false,
          withHelp: false,
          firstCheck: null,
          outcome: null,
          evidenceProvenFinal: false,
          thetaStart: { ...get().theta },
          diagnostic: opts?.diagnostic,
          startedTs: Date.now(),
          updatedTs: Date.now(),
        };
        set({ session: s });
        return s;
      },

      patchSession: (patch) => {
        const s = get().session;
        if (!s) return;
        set({ session: { ...s, ...patch, updatedTs: Date.now() } });
      },

      clearSession: () => set({ session: null }),

      recordAttempt: (a) => {
        const already = get().attempts.find(
          (x) => x.textId === a.textId && x.questionId === a.questionId
        );
        const firstTry = !already;
        const firstTryRec = get().attempts.find(
          (x) =>
            x.textId === a.textId &&
            x.questionId === a.questionId &&
            x.outcomeTheta !== undefined
        );
        const isFirstGraded = firstTry && !firstTryRec;

        // effScore for θ: base(outcomeTheta) × hint decay (engine constants)
        const base = OUTCOME_BASE[a.outcomeTheta];
        const decay = hintDecay(a.hints);
        const effScore = Math.round(base * decay * 1000) / 1000;

        if (isFirstGraded) {
          const evidenceProven = a.evidenceOk === 2 || a.outcomeTheta === "evidence_only";
          const newTheta = updateTheta(
            get().theta[a.skill],
            a.outcomeTheta,
            a.level,
            a.hints,
            evidenceProven
          );
          set({
            theta: { ...get().theta, [a.skill]: newTheta },
            traceTotal: get().traceTotal + Math.max(0, TRACE_POINTS[a.outcome] - a.hints),
          });
        }

        const rec: AttemptRec = {
          id: uid(),
          textId: a.textId,
          questionId: a.questionId,
          skill: a.skill,
          level: a.level,
          score: isFirstGraded ? effScore : 0,
          hints: a.hints,
          answer: a.answer,
          ts: Date.now(),
          outcome: a.outcome,
          outcomeTheta: isFirstGraded ? a.outcomeTheta : undefined,
          evidenceOk: a.evidenceOk,
          reasonOk: a.reasonOk,
          confidence: a.confidence,
          firstTry,
          withHelp: a.withHelp,
          diagnostic: a.diagnostic,
          trap: a.trap,
        };

        // streak over distinct calendar days
        const today = todayKey();
        if (get().lastActiveDay !== today) {
          const yesterday = todayKey(new Date(Date.now() - 24 * 3600 * 1000));
          set({
            streakDays:
              get().lastActiveDay === yesterday ? get().streakDays + 1 : 1,
            lastActiveDay: today,
          });
        }

        set({
          attempts: [...get().attempts, rec],
          outbox: [...get().outbox, rec],
        });
        return rec;
      },

      setClass: (code) => set({ classCode: code }),

      markSynced: (ids) => {
        const idSet = new Set(ids);
        set({
          outbox: get().outbox.filter((o) => !idSet.has(o.id)),
          syncedAt: Date.now(),
        });
      },

      setDiagnostic: (kind, r) =>
        set(kind === "before" ? { diagnosticBefore: r } : { diagnosticAfter: r }),

      logReading: (title, minutes) =>
        set({
          readingLog: [{ title, minutes, ts: Date.now() }, ...get().readingLog].slice(0, 200),
        }),
    }),
    {
      name: "oqylab-v2",
      storage: createJSONStorage(() =>
        typeof window !== "undefined"
          ? safeStorage()
          : (undefined as unknown as Storage)
      ),
      partialize: (s) => ({
        profile: s.profile,
        theta: s.theta,
        traceTotal: s.traceTotal,
        attempts: s.attempts,
        session: s.session,
        sessionTextDone: s.sessionTextDone,
        outbox: s.outbox,
        classCode: s.classCode,
        syncedAt: s.syncedAt,
        diagnosticBefore: s.diagnosticBefore,
        diagnosticAfter: s.diagnosticAfter,
        streakDays: s.streakDays,
        lastActiveDay: s.lastActiveDay,
        readingLog: s.readingLog,
      }),
    }
  )
);
