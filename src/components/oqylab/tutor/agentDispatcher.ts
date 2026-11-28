"use client";

// ============================================================
// Agent action dispatcher (v2.2) — executes the server-validated
// app_control actions in the browser. Every action was checked
// against the whitelist on the server (agent/actions.ts); this
// module only maps whitelisted shapes onto UI stores — it can
// never run anything the catalog does not contain.
// ============================================================

import { useOqyLab } from "@/lib/oqylab/store";
import { useUiStore } from "@/lib/oqylab/uistore";
import { toast } from "@/hooks/use-toast";

// Type-only import from the server catalog — erased at compile time.
import type { AppAction } from "@/lib/ai/agent/actions";

export function runAgentAction(a: AppAction): void {
  switch (a.action) {
    case "navigate":
      useUiStore.getState().setTab(a.tab);
      break;
    case "set_language":
      useOqyLab.getState().setLang(a.lang);
      break;
    case "toggle_theme":
      useUiStore.getState().cycleTheme();
      break;
    case "set_waicy":
      useOqyLab.getState().setWaicy(a.enabled);
      break;
    case "open_judge_tour":
      useUiStore.getState().setJudgeTourOpen(true);
      break;
    case "open_text":
      useUiStore.getState().requestOpenText(a.textId);
      break;
    case "start_offline_demo":
      useUiStore.getState().triggerOfflineDemo();
      break;
    case "set_tutor_phase":
      useUiStore.getState().setTutorPhase(a.phase);
      break;
    case "scroll_top":
      useUiStore.getState().scrollTop();
      break;
    case "toast":
      toast({
        title: "AI Tutor",
        description: a.message,
      });
      break;
  }
}

export function runAgentActions(actions: AppAction[]): void {
  for (const a of actions) {
    try {
      runAgentAction(a);
    } catch {
      /* a UI action must never crash the chat */
    }
  }
}
