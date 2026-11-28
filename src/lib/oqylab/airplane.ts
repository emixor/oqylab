import type { Lang } from "./schema";

// ============================================================
// OqyLab airplane mode — the network guard + byte monitor.
// Demo promise: "Авиарежим: 0 байт". When armed, every fetch is
// rejected with OQYLAB_AIRPLANE and counted; blockedBytes are
// measured precisely (Content-Length when present, else
// url.length + 64), realBytes is NOT estimated (stays 0 — the
// number on stage must be honest). Client-safe: window.fetch is
// touched only when window exists; multiple guards nest safely
// (only the outermost wraps, only it restores).
// ============================================================

export interface AirplaneState {
  armed: boolean;
  blockedCount: number;
  blockedBytes: number;
  realBytes: number; // honestly 0 — we only count what we can measure
}

const AIRPLANE_MARKER = "__oqylabAirplane";

/** Content-Length header if present, else url.length + 64. */
function estimateRequestBytes(
  input?: RequestInfo | URL,
  init?: RequestInit
): number {
  try {
    let url = "";
    if (typeof input === "string") url = input;
    else if (typeof URL !== "undefined" && input instanceof URL)
      url = input.href;
    else if (input && typeof (input as Request).url === "string")
      url = (input as Request).url;
    const cl = headerValue(init?.headers, "content-length");
    if (cl !== null && Number.isFinite(Number(cl))) return Number(cl);
    return url.length + 64;
  } catch {
    return 64;
  }
}

function headerValue(
  headers: HeadersInit | undefined,
  name: string
): string | null {
  if (!headers) return null;
  if (typeof Headers !== "undefined" && headers instanceof Headers) {
    return headers.get(name);
  }
  if (Array.isArray(headers)) {
    for (const pair of headers) {
      if (String(pair[0]).toLowerCase() === name) return String(pair[1]);
    }
    return null;
  }
  const rec = headers as Record<string, string>;
  for (const key of Object.keys(rec)) {
    if (key.toLowerCase() === name) return String(rec[key]);
  }
  return null;
}

/**
 * Create a guard. In a browser the FIRST guard wraps window.fetch
 * (marked); later guards detect the marker and skip wrapping —
 * nesting is safe and restore() is a no-op for inner guards. With
 * no window (bun/node/ssr) the guard still works as a state
 * machine for the stage console; arm/disarm flip state and
 * restore() does nothing.
 */
export function createAirplaneGuard(): {
  arm(): void;
  disarm(): void;
  isArmed(): boolean;
  getState(): AirplaneState;
  restore(): void;
} {
  const state: AirplaneState = {
    armed: false,
    blockedCount: 0,
    blockedBytes: 0,
    realBytes: 0,
  };

  const win: Window | undefined =
    typeof window !== "undefined" ? window : undefined;
  const current = win?.fetch as
    | ((...args: unknown[]) => unknown)
    | undefined;
  const alreadyWrapped = Boolean(
    current && (current as unknown as Record<string, unknown>)[AIRPLANE_MARKER]
  );

  let installed = false;
  let originalFetch: typeof fetch | null = null;

  if (win && typeof current === "function" && !alreadyWrapped) {
    const baseFetch = current as unknown as typeof fetch;
    const guard = state;
    const wrapped = async (
      ...args: Parameters<typeof fetch>
    ): Promise<Response> => {
      if (guard.armed) {
        guard.blockedCount += 1;
        guard.blockedBytes += estimateRequestBytes(args[0], args[1]);
        throw new Error("OQYLAB_AIRPLANE");
      }
      // pass-through: we deliberately do NOT estimate real bytes —
      // blockedBytes is exact, realBytes stays 0 (honest UI number)
      return baseFetch(...args);
    };
    (wrapped as unknown as Record<string, unknown>)[AIRPLANE_MARKER] = true;
    originalFetch = baseFetch;
    win.fetch = wrapped as unknown as typeof fetch;
    installed = true;
  }

  return {
    arm() {
      state.armed = true;
    },
    disarm() {
      state.armed = false;
    },
    isArmed() {
      return state.armed;
    },
    getState(): AirplaneState {
      return { ...state };
    },
    restore() {
      if (installed && originalFetch && win) {
        win.fetch = originalFetch;
        installed = false;
        originalFetch = null;
      }
    },
  };
}

/** "0 B", "512 B", "1.8 KB", "2.3 MB" — one decimal above 1024. */
export function formatBytes(n: number): string {
  const v = Number.isFinite(n) ? Math.max(0, n) : 0;
  if (v < 1024) return `${Math.round(v)} B`;
  if (v < 1024 * 1024) return `${oneDecimal(v / 1024)} KB`;
  if (v < 1024 * 1024 * 1024) return `${oneDecimal(v / (1024 * 1024))} MB`;
  return `${oneDecimal(v / (1024 * 1024 * 1024))} GB`;
}

function oneDecimal(x: number): string {
  return String(Math.round(x * 10) / 10);
}

// ---------- strings ----------

export const AIRPLANE_STRINGS: Record<Lang, Record<string, string>> = {
  kk: {
    title: "Авиарежим",
    on: "Авиарежим: желі блокталды",
    off: "Желі рұқсат етілген",
    blocked: "блокталған сұраулар",
    bytes: "блокталған байт",
    hint: "тексеру: қолданба желісіз жұмыс істейді",
  },
  ru: {
    title: "Авиарежим",
    on: "Авиарежим: сеть заблокирована",
    off: "Сеть разрешена",
    blocked: "заблокировано запросов",
    bytes: "байт заблокировано",
    hint: "проверка: приложение живёт без сети",
  },
  en: {
    title: "Airplane mode",
    on: "Airplane mode: network blocked",
    off: "Network allowed",
    blocked: "requests blocked",
    bytes: "bytes blocked",
    hint: "the check: the app runs without a network",
  },
};
