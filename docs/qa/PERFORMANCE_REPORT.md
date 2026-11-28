# PERFORMANCE REPORT — OqyLab qa-audit

**Method:** direct measurement in the audited environment (dev server, warm route cache), 3 samples per endpoint via `curl -w`, page-load via server timing, shell weight via the project's own `bun run size` (honest-measurement script). No invented capacity numbers; workload assumptions stated below.

## 1. Measured baselines (this audit, 2026-11-29)

| Surface | Cold (incl. route compile) | Warm | Notes |
|---|---|---|---|
| `GET /` (SSR HTML) | 0.031 s / 28.8 KB | 0.027–0.036 s | dev mode; production expected faster |
| `GET /api` (health) | 0.092 s | 0.006–0.007 s | |
| `GET /api/ai/usage` | 0.105 s | 0.006 s | Prisma aggregate |
| `GET /api/oqylab/packs?class=…` | 0.153 s | 0.007–0.008 s | |
| `GET /api/oqylab/demo-class` | 0.031 s | 0.005–0.010 s | deterministic roster generation |
| `POST /api/oqylab/hint` (real AI) | 1–3 s | — | live LLM round-trip (z.ai); deterministic offline fallback exists |
| `POST /api/ai/agent` (real AI + tools) | 3.2–3.5 s | — | 2-step ReAct turn incl. calculator tool execution (0 ms tool) |
| `POST /api/oqylab/quiz` (real AI, 3 Q) | ~2–5 s | — | generation of 3 MCQs |
| **Shell weight** | — | — | **69 KB gzip** (raw 315 KB, 9 files) — measured by `scripts/measure-size.ts`, honestly shown in the app footer |

## 2. Workload assumptions (documented, not invented)

- Classroom scale: 1 teacher device + up to ~30 student devices (or one shared projector), per lesson bursts of question submissions and hint requests; the offline-first design means most student interactions never touch the server.
- District view aggregates demo/simulated data (deterministic, LCG-seeded).
- AI-online features (hint, tutor, agent, quiz, namelab, generate) are bounded by z.ai cloud latency (1–3.5 s observed) and are **optional**: every one of them has a deterministic fallback (bank hints, mock coach, mock chat, offline quizzes) that keeps the lesson working when the network is down — this is the core design guarantee (airplane-mode demo proves fetch blocking live).

## 3. Bottlenecks & observations

1. **AI latency dominates online features.** Expected for live LLM calls; mitigated by UI loading states and offline fallbacks. No retry storm (single-shot with timeout).
2. **Provider chain adds one DB query per AI call** (chain resolution, cached 5 s in-process; usage ledger write per call) — negligible at classroom scale.
3. **SQLite + Prisma** is single-writer; classroom write volume (attempts) is low and bursty — no contention observed in tests; acceptable for the deployment context.
4. **No large-list rendering risks found:** reading texts are ≤ ~1 KB sentences; the teacher center aggregates demo-class (260 attempts) instantly (< 15 ms).
5. **Sticky question panel (UX-001)** — layout note, not performance.

## 4. What was NOT done (honest limits)

- No k6/Artillery load test (no production endpoint to protect; workload unknown at scale) — capacity claims therefore **not made**.
- No production-mode measurements (`next build` forbidden in this sandbox — see RELEASE_REPORT conditions).
- No Lighthouse run (dev-mode numbers would mislead; production build unavailable here).
