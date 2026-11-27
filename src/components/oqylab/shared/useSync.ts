"use client";

// ============================================================
// useSync (W8/W10) — honest outbox sync: chunked (≤200) idempotent
// POST /api/oqylab/sync after each graded answer when online;
// manual «Отправить сейчас»; status «синхронизировано HH:MM» /
// «не отправлено». Offline toasts stay honest (no fake success).
// ============================================================

import { useCallback, useEffect, useRef, useState } from "react";
import { useOqyLab } from "@/lib/oqylab/store";

export type SyncStatus =
  | { state: "idle" }
  | { state: "sending"; n: number }
  | { state: "synced"; at: number; n: number }
  | { state: "error"; n: number };

export function useSync() {
  const outbox = useOqyLab((s) => s.outbox);
  const classCode = useOqyLab((s) => s.classCode);
  const profile = useOqyLab((s) => s.profile);
  const markSynced = useOqyLab((s) => s.markSynced);
  const [status, setStatus] = useState<SyncStatus>({ state: "idle" });
  const inflight = useRef(false);
  const lastCount = useRef(-1);

  const push = useCallback(
    async (chunk: typeof outbox) => {
      if (chunk.length === 0 || !profile) return true;
      try {
        const res = await fetch("/api/oqylab/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            classCode,
            attempts: chunk.map((a) => ({
              id: a.id,
              studentId: profile.identity,
              textId: a.textId,
              questionId: a.questionId,
              skill: a.skill,
              level: a.level,
              score: a.score,
              hints: a.hints,
              answer: a.answer,
              ts: a.ts,
              outcome: a.outcome,
              evidenceOk: a.evidenceOk,
              reasonOk: a.reasonOk,
              confidence: a.confidence,
              firstTry: a.firstTry,
              withHelp: a.withHelp,
              diagnostic: a.diagnostic,
              trap: a.trap,
            })),
          }),
        });
        const json = await res.json();
        if (json.ok) {
          markSynced(chunk.map((a) => a.id));
          return true;
        }
        return false;
      } catch {
        return false;
      }
    },
    [classCode, profile, markSynced]
  );

  const syncNow = useCallback(async () => {
    if (inflight.current) return;
    inflight.current = true;
    const current = useOqyLab.getState().outbox;
    if (current.length === 0) {
      setStatus({ state: "synced", at: Date.now(), n: 0 });
      inflight.current = false;
      return;
    }
    setStatus({ state: "sending", n: current.length });
    // chunks of ≤200, idempotent
    let allOk = true;
    for (let i = 0; i < current.length; i += 200) {
      const ok = await push(current.slice(i, i + 200));
      if (!ok) allOk = false;
    }
    setStatus(
      allOk
        ? { state: "synced", at: Date.now(), n: current.length }
        : { state: "error", n: useOqyLab.getState().outbox.length }
    );
    inflight.current = false;
  }, [push]);

  // auto-sync after each graded answer when online
  useEffect(() => {
    if (!profile || !navigator.onLine) return;
    if (outbox.length === 0 || outbox.length === lastCount.current) return;
    lastCount.current = outbox.length;
    const t = setTimeout(() => void syncNow(), 600);
    return () => clearTimeout(t);
  }, [outbox.length, profile, syncNow]);

  return { status, syncNow };
}
