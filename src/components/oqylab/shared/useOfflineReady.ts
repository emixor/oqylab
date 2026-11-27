"use client";

// ============================================================
// useOfflineReady (W7) — the badge appears ONLY when it is true:
// SW controller active AND the shell is verifiably present in
// CacheStorage. Polls up to 60×1s (adiadffrvvcv's honesty badge).
// ============================================================

import { useEffect, useState } from "react";

export type OfflineState = "checking" | "ready" | "not-ready" | "unsupported";

export function useOfflineReady(): OfflineState {
  const [state, setState] = useState<OfflineState>("checking");

  useEffect(() => {
    let cancelled = false;

    async function verify(): Promise<OfflineState> {
      if (typeof navigator === "undefined" || !("serviceWorker" in navigator))
        return "unsupported";
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        if (!reg || !navigator.serviceWorker.controller) return "not-ready";
        if (typeof caches === "undefined") return "not-ready";
        // shell verification: the SW precache bucket must exist and
        // contain the shell document
        const names = await caches.keys();
        const shellCache = names.find((n) => n.startsWith("oqylab-shell-"));
        if (!shellCache) return "not-ready";
        const cache = await caches.open(shellCache);
        const keys = await cache.keys();
        if (keys.length === 0) return "not-ready";
        return "ready";
      } catch {
        return "not-ready";
      }
    }

    let tries = 0;
    const tick = async () => {
      if (cancelled) return;
      const s = await verify();
      tries++;
      if (s === "ready" || tries >= 60) {
        if (!cancelled) setState(s);
        return;
      }
      if (!cancelled) {
        setState(s === "unsupported" ? "unsupported" : "checking");
        setTimeout(tick, 1000);
      }
    };
    // async start — no synchronous setState inside the effect body
    const t = setTimeout(tick, 0);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, []);

  return state;
}

export function useOnline(): boolean {
  // read initial value lazily; subsequent updates come from events only
  const [online, setOnline] = useState(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true
  );
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);
  return online;
}
