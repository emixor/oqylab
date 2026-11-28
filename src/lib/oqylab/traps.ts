import type { Lang } from "./schema";

// ============================================================
// Trap taxonomy (W3) — 6 traps, bilingual cards with a timed
// 10-minute lesson plan (1+3+3+3 min) and a one-line student tip.
// Loaded from data/trap-cards.json; this module adds typed helpers.
// ============================================================

import trapCardsData from "../../data/trap-cards.json";

export interface TrapPlan {
  intro: string;
  steps: string[];
  close: string;
}

export interface TrapCard {
  trap: string;
  title: { kk: string; ru: string; en?: string };
  why: { kk: string; ru: string; en?: string };
  lessonPlan: {
    kk: TrapPlan;
    ru: TrapPlan;
    en?: TrapPlan;
  };
  tip: { kk: string; ru: string; en?: string };
}

export const TRAP_CARDS: TrapCard[] = trapCardsData as TrapCard[];

export function trapCard(trap: string): TrapCard | undefined {
  return TRAP_CARDS.find((c) => c.trap === trap);
}

export function trapTitle(trap: string, lang: Lang): string {
  const c = trapCard(trap);
  return c ? c.title[lang] ?? c.title.ru : trap;
}

export function trapTip(trap: string, lang: Lang): string {
  const c = trapCard(trap);
  return c ? c.tip[lang] ?? c.tip.ru : "";
}

/** Safe lesson-plan accessor: en falls back to ru. */
export function trapPlan(trap: string, lang: Lang): TrapPlan {
  const c = trapCard(trap);
  if (!c) return { intro: "", steps: [], close: "" };
  return c.lessonPlan[lang] ?? c.lessonPlan.ru;
}
