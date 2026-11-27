import type { Lang } from "./schema";

// ============================================================
// Trap taxonomy (W3) — 6 traps, bilingual cards with a timed
// 10-minute lesson plan (1+3+3+3 min) and a one-line student tip.
// Loaded from data/trap-cards.json; this module adds typed helpers.
// ============================================================

import trapCardsData from "../../data/trap-cards.json";

export interface TrapCard {
  trap: string;
  title: { kk: string; ru: string };
  why: { kk: string; ru: string };
  lessonPlan: {
    kk: { intro: string; steps: string[]; close: string };
    ru: { intro: string; steps: string[]; close: string };
  };
  tip: { kk: string; ru: string };
}

export const TRAP_CARDS: TrapCard[] = trapCardsData as TrapCard[];

export function trapCard(trap: string): TrapCard | undefined {
  return TRAP_CARDS.find((c) => c.trap === trap);
}

export function trapTitle(trap: string, lang: Lang): string {
  const c = trapCard(trap);
  return c ? c.title[lang] : trap;
}

export function trapTip(trap: string, lang: Lang): string {
  const c = trapCard(trap);
  return c ? c.tip[lang] : "";
}
