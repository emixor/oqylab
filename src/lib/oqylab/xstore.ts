"use client";

// ============================================================
// OqyLab extension store (v2.1 additions) — NEW features state,
// kept in a SEPARATE zustand store so the core v2 store stays
// untouched (append-only discipline). Holds:
//   quietMode, smartLevel, dictionary taps, badges, trap museum,
//   maze progress, debate stats, retell history, family profile
//   slots (siblings on one device), methodist queue, SMS history,
//   airplane guard state + bytes monitor, proof cards, jury runs.
// ============================================================

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Lang } from "./schema";

// ---------- safe storage (same pattern as store.ts) ----------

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
    const probe = "__oqylab_x_probe__";
    window.localStorage.setItem(probe, "1");
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch {
    return memStorage;
  }
}

// ---------- types ----------

export type SmartLevel = 1 | 2 | 3; // basic / standard / advanced

export interface FamilySlot {
  id: string;
  label: string; // e.g. "Аidana 8A"
  savedAt: number;
  /** snapshot of the core store's persisted payload (oqylab-v2) */
  snapshot: Record<string, unknown>;
}

export interface BadgeRec {
  id: string;
  earnedAt: number;
}

export interface RetellRec {
  packId: string;
  score: 0 | 1 | 2;
  anchors: string[]; // evidence sids whose key terms were found
  ts: number;
  mode: "mic" | "typed";
}

export interface SmsExchange {
  packId: string;
  questionId: string;
  sent: string[]; // outbound SMS chunks
  replies: string[]; // student replies as typed
  ts: number;
}

export interface ProofCardRec {
  packId: string;
  questionId: string;
  evidenceSids: string[];
  createdTs: number;
}

export interface MethodistEntry {
  packId: string;
  title: string;
  status: "pending" | "approved";
  note: string;
}

export interface JuryRun {
  ts: number;
  mode: "as-if" | "challenge";
  headline: string; // e.g. «find 5/5 · evaluate 2/5»
  scores: Record<string, number>;
}

export interface MazeProgress {
  scenarioId: string;
  node: string;
  deadEnds: string[]; // choice ids that led to dead ends
  finished: boolean;
}

export interface XState {
  quietMode: boolean;
  smartLevel: SmartLevel;
  dictTaps: Array<{ word: string; lang: Lang; ts: number }>;
  badges: BadgeRec[];
  museumTraps: string[]; // trap ids caught (picked wrong → corrected later)
  maze: MazeProgress[];
  debateStats: { defended: number; won: number };
  retells: RetellRec[];
  smsHistory: SmsExchange[];
  proofCards: ProofCardRec[];
  familySlots: FamilySlot[];
  methodistQueue: MethodistEntry[];
  juryRuns: JuryRun[];
  airplaneArmed: boolean;
  bytesUsed: number;
  wordTrainBest: number;
  // actions
  setQuiet: (v: boolean) => void;
  setSmart: (v: SmartLevel) => void;
  tapWord: (word: string, lang: Lang) => void;
  earnBadge: (id: string) => boolean;
  catchTrap: (trapId: string) => void;
  setMaze: (p: MazeProgress) => void;
  addDebate: (won: boolean) => void;
  addRetell: (r: RetellRec) => void;
  addSms: (e: SmsExchange) => void;
  addProofCard: (c: ProofCardRec) => void;
  saveFamilySlot: (label: string) => FamilySlot | null;
  deleteFamilySlot: (id: string) => void;
  loadFamilySlot: (id: string) => boolean;
  setMethodist: (packId: string, status: "pending" | "approved") => void;
  seedMethodist: (entries: MethodistEntry[]) => void;
  addJuryRun: (r: JuryRun) => void;
  setAirplane: (v: boolean) => void;
  addBytes: (n: number) => void;
  setWordTrainBest: (score: number) => void;
  resetExtras: () => void;
}

function uid(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `x-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Read the CORE store's persisted payload straight from localStorage
 *  (family-profile snapshots work without touching store.ts). */
export function readCorePersisted(): Record<string, unknown> | null {
  try {
    const raw = window.localStorage.getItem("oqylab-v2");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { state?: Record<string, unknown> };
    return parsed?.state ?? null;
  } catch {
    return null;
  }
}

function writeCorePersisted(snapshot: Record<string, unknown>): boolean {
  try {
    window.localStorage.setItem(
      "oqylab-v2",
      JSON.stringify({ state: snapshot, version: 0 })
    );
    return true;
  } catch {
    return false;
  }
}

export const useOqyX = create<XState>()(
  persist(
    (set, get) => ({
      quietMode: false,
      smartLevel: 2,
      dictTaps: [],
      badges: [],
      museumTraps: [],
      maze: [],
      debateStats: { defended: 0, won: 0 },
      retells: [],
      smsHistory: [],
      proofCards: [],
      familySlots: [],
      methodistQueue: [],
      juryRuns: [],
      airplaneArmed: false,
      bytesUsed: 0,
      wordTrainBest: 0,

      setQuiet: (v) => set({ quietMode: v }),
      setSmart: (v) => set({ smartLevel: v }),

      tapWord: (word, lang) =>
        set({
          dictTaps: [
            { word: word.toLowerCase(), lang, ts: Date.now() },
            ...get().dictTaps,
          ].slice(0, 500),
        }),

      earnBadge: (id) => {
        if (get().badges.some((b) => b.id === id)) return false;
        set({
          badges: [...get().badges, { id, earnedAt: Date.now() }],
        });
        return true;
      },

      catchTrap: (trapId) => {
        if (get().museumTraps.includes(trapId)) return;
        set({ museumTraps: [...get().museumTraps, trapId] });
      },

      setMaze: (p) => {
        const rest = get().maze.filter((m) => m.scenarioId !== p.scenarioId);
        set({ maze: [...rest, p] });
      },

      addDebate: (won) =>
        set({
          debateStats: {
            defended: get().debateStats.defended + 1,
            won: get().debateStats.won + (won ? 1 : 0),
          },
        }),

      addRetell: (r) => set({ retells: [r, ...get().retells].slice(0, 100) }),
      addSms: (e) => set({ smsHistory: [e, ...get().smsHistory].slice(0, 100) }),
      addProofCard: (c) =>
        set({ proofCards: [c, ...get().proofCards].slice(0, 100) }),

      saveFamilySlot: (label) => {
        const snap = readCorePersisted();
        if (!snap) return null;
        const slot: FamilySlot = {
          id: uid(),
          label: label.trim() || "Профиль",
          savedAt: Date.now(),
          snapshot: snap,
        };
        set({ familySlots: [...get().familySlots, slot].slice(0, 8) });
        return slot;
      },

      deleteFamilySlot: (id) =>
        set({ familySlots: get().familySlots.filter((s) => s.id !== id) }),

      loadFamilySlot: (id) => {
        const slot = get().familySlots.find((s) => s.id === id);
        if (!slot) return false;
        return writeCorePersisted(slot.snapshot);
      },

      setMethodist: (packId, status) =>
        set({
          methodistQueue: get().methodistQueue.map((e) =>
            e.packId === packId ? { ...e, status } : e
          ),
        }),

      seedMethodist: (entries) => {
        const have = new Set(get().methodistQueue.map((e) => e.packId));
        const add = entries.filter((e) => !have.has(e.packId));
        if (add.length === 0) return;
        set({ methodistQueue: [...add, ...get().methodistQueue] });
      },

      addJuryRun: (r) => set({ juryRuns: [r, ...get().juryRuns].slice(0, 50) }),

      setAirplane: (v) => set({ airplaneArmed: v }),
      addBytes: (n) => set({ bytesUsed: get().bytesUsed + n }),
      setWordTrainBest: (score) =>
        set({ wordTrainBest: Math.max(get().wordTrainBest, score) }),

      resetExtras: () =>
        set({
          quietMode: false,
          smartLevel: 2,
          dictTaps: [],
          badges: [],
          museumTraps: [],
          maze: [],
          debateStats: { defended: 0, won: 0 },
          retells: [],
          smsHistory: [],
          proofCards: [],
          methodistQueue: [],
          juryRuns: [],
          airplaneArmed: false,
          bytesUsed: 0,
          wordTrainBest: 0,
        }),
    }),
    {
      name: "oqylab-x-v1",
      storage: createJSONStorage(() =>
        typeof window !== "undefined"
          ? safeStorage()
          : (undefined as unknown as Storage)
      ),
      partialize: (s) => ({
        quietMode: s.quietMode,
        smartLevel: s.smartLevel,
        dictTaps: s.dictTaps,
        badges: s.badges,
        museumTraps: s.museumTraps,
        maze: s.maze,
        debateStats: s.debateStats,
        retells: s.retells,
        smsHistory: s.smsHistory,
        proofCards: s.proofCards,
        familySlots: s.familySlots,
        methodistQueue: s.methodistQueue,
        juryRuns: s.juryRuns,
        wordTrainBest: s.wordTrainBest,
      }),
    }
  )
);
