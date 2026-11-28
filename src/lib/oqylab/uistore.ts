"use client";

// ============================================================
// UI store (v2.2, ADDITIVE) — shell state the AGENT can drive.
// The tab bar, judge tour, text-opening, offline demo, tutor
// phase and theme cycle live here so the AI Tutor's validated
// app_control actions can reach every corner of the app.
// Core reading state (θ, attempts, profile) stays untouched in
// the main store — this store holds only navigation/UI intent.
// ============================================================

import { create } from "zustand";

export type UiTabId =
  | "reading"
  | "clubs"
  | "quizzes"
  | "tutor"
  | "teacher"
  | "namelab"
  | "install"
  | "pitch"
  | "hall"
  | "family"
  | "games"
  | "district"
  | "jury"
  | "underhood"
  | "ethics";

export type UiTutorPhase = "retry" | "prove" | "done";
export type UiTutorMode = "coach" | "agent";
export type UiAgentRole = "student" | "teacher" | "judge";

/** One agent chat bubble (kept here so the conversation survives
 *  tab switches — the agent itself navigates between tabs). */
export interface UiAgentMsg {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  tools?: Array<{ name: string; ok: boolean; ms: number; summary?: string }>;
  actions?: Array<Record<string, unknown>>;
  provider?: string;
  fromBank?: boolean;
}

interface UiState {
  tab: UiTabId;
  setTab: (tab: UiTabId) => void;
  judgeTourOpen: boolean;
  setJudgeTourOpen: (v: boolean) => void;
  /** Agent → Reading: open this text next (consume-on-read). */
  openTextRequest: { textId: string; tick: number } | null;
  requestOpenText: (textId: string) => void;
  consumeOpenText: () => void;
  /** Agent → Reading: replay the offline demo. */
  offlineDemoTick: number;
  triggerOfflineDemo: () => void;
  /** Agent → Tutor: set the leak-rule phase. */
  tutorPhase: UiTutorPhase;
  setTutorPhase: (p: UiTutorPhase) => void;
  /** Agent → shell: cycle light/dark/system. */
  themeCycleTick: number;
  cycleTheme: () => void;
  /** Agent → shell: scroll to top. */
  scrollTopTick: number;
  scrollTop: () => void;
  /** Tutor mode + agent conversation (survive tab switches). */
  tutorMode: UiTutorMode;
  setTutorMode: (m: UiTutorMode) => void;
  agentMsgs: UiAgentMsg[];
  setAgentMsgs: (msgs: UiAgentMsg[] | ((prev: UiAgentMsg[]) => UiAgentMsg[])) => void;
  agentRole: UiAgentRole;
  setAgentRole: (r: UiAgentRole) => void;
  agentSkill: string | null;
  setAgentSkill: (s: string | null) => void;
}

export const useUiStore = create<UiState>()((set) => ({
  tab: "reading",
  setTab: (tab) => set({ tab }),
  judgeTourOpen: false,
  setJudgeTourOpen: (v) => set({ judgeTourOpen: v }),
  openTextRequest: null,
  requestOpenText: (textId) =>
    set({ openTextRequest: { textId, tick: Date.now() }, tab: "reading" }),
  consumeOpenText: () => set({ openTextRequest: null }),
  offlineDemoTick: 0,
  triggerOfflineDemo: () =>
    set((s) => ({ offlineDemoTick: s.offlineDemoTick + 1, tab: "reading" })),
  tutorPhase: "retry",
  setTutorPhase: (p) => set({ tutorPhase: p }),
  themeCycleTick: 0,
  cycleTheme: () => set((s) => ({ themeCycleTick: s.themeCycleTick + 1 })),
  scrollTopTick: 0,
  scrollTop: () => set((s) => ({ scrollTopTick: s.scrollTopTick + 1 })),
  tutorMode: "coach",
  setTutorMode: (m) => set({ tutorMode: m }),
  agentMsgs: [],
  setAgentMsgs: (msgs) =>
    set((s) => ({
      agentMsgs: typeof msgs === "function" ? msgs(s.agentMsgs) : msgs,
    })),
  agentRole: "student",
  setAgentRole: (r) => set({ agentRole: r }),
  agentSkill: null,
  setAgentSkill: (s) => set({ agentSkill: s }),
}));
