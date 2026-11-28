// ============================================================
// App-control action catalog (v2.2) — the agent CAN drive the
// whole website through a whitelist of validated actions. The
// server validates every action before it ever reaches the
// client; the client dispatcher executes them against the UI
// stores. Nothing outside this catalog can be triggered.
// ============================================================

import type { Lang } from "@/lib/oqylab/schema";

export type AppTab =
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

export const APP_TABS: AppTab[] = [
  "reading",
  "clubs",
  "quizzes",
  "tutor",
  "teacher",
  "namelab",
  "install",
  "pitch",
  "hall",
  "family",
  "games",
  "district",
  "jury",
  "underhood",
  "ethics",
];

export type AppAction =
  | { action: "navigate"; tab: AppTab }
  | { action: "set_language"; lang: Lang }
  | { action: "toggle_theme" }
  | { action: "set_waicy"; enabled: boolean }
  | { action: "open_judge_tour" }
  | { action: "open_text"; textId: string }
  | { action: "start_offline_demo" }
  | { action: "set_tutor_phase"; phase: "retry" | "prove" | "done" }
  | { action: "scroll_top" }
  | { action: "toast"; message: string; kind?: "info" | "success" | "error" };

/** Whitelist + shape validation. Returns null when invalid. */
export function validateAppAction(raw: unknown): AppAction | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;
  switch (r.action) {
    case "navigate":
      return APP_TABS.includes(r.tab as AppTab)
        ? { action: "navigate", tab: r.tab as AppTab }
        : null;
    case "set_language":
      return r.lang === "kk" || r.lang === "ru" || r.lang === "en"
        ? { action: "set_language", lang: r.lang }
        : null;
    case "toggle_theme":
      return { action: "toggle_theme" };
    case "set_waicy":
      return { action: "set_waicy", enabled: Boolean(r.enabled) };
    case "open_judge_tour":
      return { action: "open_judge_tour" };
    case "open_text":
      return typeof r.textId === "string" && r.textId.length > 0 && r.textId.length <= 64
        ? { action: "open_text", textId: r.textId }
        : null;
    case "start_offline_demo":
      return { action: "start_offline_demo" };
    case "set_tutor_phase":
      return r.phase === "retry" || r.phase === "prove" || r.phase === "done"
        ? { action: "set_tutor_phase", phase: r.phase }
        : null;
    case "scroll_top":
      return { action: "scroll_top" };
    case "toast":
      return typeof r.message === "string" && r.message.length <= 200
        ? {
            action: "toast",
            message: r.message,
            kind: r.kind === "success" || r.kind === "error" ? r.kind : "info",
          }
        : null;
    default:
      return null;
  }
}

/** Human description of an action for the tool trace UI. */
export function describeAction(a: AppAction): string {
  switch (a.action) {
    case "navigate":
      return `→ ${a.tab}`;
    case "set_language":
      return `lang: ${a.lang}`;
    case "set_waicy":
      return `WAICY ${a.enabled ? "on" : "off"}`;
    case "open_text":
      return `text: ${a.textId}`;
    case "set_tutor_phase":
      return `phase: ${a.phase}`;
    case "toast":
      return a.message.slice(0, 40);
    default:
      return a.action;
  }
}
