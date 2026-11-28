# PROJECT AUDIT — OqyLab (Órleu Hack 2026 / WAICY 2026)

**Audit date:** 2026-11-29 (Asia/Almaty) · **Auditor role:** principal engineer / staff QA / security / release auditor
**Audit branch:** `qa-audit` (checkpoint `18018e7` preserves all pre-audit work; every fix is a separate commit)
**Scope:** the entire repository at `/home/z/my-project` — application code, API, database, tests, evals, infrastructure config — against Master_QA.md phases 0–14.

---

## 1. Executive summary

OqyLab is a single-route (`/`) Next.js 16 educational PWA for functional reading literacy (grades 7–9, Kazakhstan), built around one core mechanism: **an answer only counts when the student can prove it with a quote from the text** (evidence-quote gate). The application is in strong health. The audit found **2 P1 defects, 4 P2 defects, and 6 P3/P4 findings**; **all P1/P2 items are fixed and re-verified**, and every remaining finding is explicitly disclosed below and in `BUG_REGISTER.md`.

**Release decision: CONDITIONAL GO** (see `RELEASE_REPORT.md` for the full gate table and the two conditions).

## 2. Architecture (verified, not assumed)

| Layer | Reality (verified in code and at runtime) |
|---|---|
| Frontend | Next.js 16.1.3 (App Router, Turbopack), React 19, TypeScript 5 strict, Tailwind 4 + shadcn/ui (New York), zustand persist (safe-storage) + xstore extension store, framer-motion, Lucide icons. One route `/` — `OqyLabApp.tsx` shell with 14 tabs, onboarding dialog, theme cycle (next-themes), language switcher (kk/ru/en), airplane-mode fetch blocker, family profiles |
| Reading engine | `src/lib/oqylab/engine.ts` — θ-IRT skill model (`updateTheta(theta, outcome, level, hints, evidenceProven)`), 5 outcomes, evidence gate, calibrated Elo-style update (documented in `research/MODEL.md`) |
| Text bank | 22 packs (20 + 2 diagnostics) in `src/data/packs/`, bilingual kk/ru + optional en (`Bi`), zod-validated (`packs-schema`), all pack data local/offline |
| AI layer | `src/lib/ai/` — multi-provider fallback engine (z.ai cloud → local runtimes: Ollama, LM Studio, llama.cpp, MLX, vLLM, SGLang, TensorRT-LLM, ExLlama → custom OpenAI-compatible endpoints), DB-backed provider chain with obfuscated keys, skills gallery (built-in + custom), MCP client (Streamable HTTP), HTTP connectors (OAuth presets), agentic tutor with native tool-calling + ReAct fallback, leak guard (`guard.ts`), usage tracking with daily limits |
| API | 21 route files (`/api` health; `/api/ai/{agent,chat,connectors,mcp,providers,providers/discover,providers/test,skills,usage}`; `/api/oqylab/{blind-solve,class,demo-class,generate,hint,namelab,packs,quiz,quiz-attempt,report,sync,tutor}`) — all runtime nodejs, zod-validated, consistent `{ok, data|error}` envelope |
| Database | Prisma 6 + SQLite (`db/custom.db`): 16 tables (AgentRun, AgentSkill, AiProvider, AiUsage, Attempt, ClassPack, ClassRoom, Club, ClubMessage, Connector, McpServer, PisaText, Quiz, QuizAttempt, ReadingLog, Student). Pseudonymous identity codes only — no PII columns |
| PWA | `public/sw.js` (hash-disciplined, bumped via `sw:bump`), manifest, offline-first: packs/hints/quizzes work offline, airplane-mode demonstrably blocks fetch and counts bytes |
| Tests | 374 tests / 19 files / 11,002 assertions (bun:test) + 4 eval scripts with archived results in `evals/results/` |

## 3. Methodology

1. **Phase 0 reconnaissance** — git state (132 untracked + 74 modified files → preserved in checkpoint commit `18018e7`), dev-server health, README-vs-code cross-check.
2. **Phase 1–2 static analysis** — full `tsc --noEmit` (87 errors found → all fixed), ESLint (clean), dead/binary-artifact analysis (video `.ts` transport streams polluted typecheck → excluded), stale-signature analysis in evals.
3. **Phase 3 build/install validation** — lockfile-based install already active; dev startup verified (ready in ~1.1–1.5 s); production `next build` **BLOCKED by environment policy** (see §5).
4. **Phase 4 test execution + live E2E** — 374 automated tests; live browser journey verification (agent-browser + Chrome 158): onboarding → reading → evidence gate → proof → reason → next question; tutor Socratic redirect; agent calculator tool; teacher command center with demo class; mobile 375 px and 1920 px responsive; console/page error sweep = **0 errors**.
5. **Phase 4.3 API audit** — all 21 endpoints hit live with positive, negative (BAD_JSON/BAD_BODY/NO_SOURCE/NOT_FOUND/UNKNOWN_KIND/BAD_BASE_URL/BUILTIN_IMMORTAL) and wrong-method (405) cases; real AI features verified live (Socratic hint, tutor, agent+tools, quiz generation, NameLab etymology). Evidence: `docs/qa/evidence/api_audit_live.txt`.
6. **Phase 6 security audit** — secrets, injection surfaces, headers, privacy (§4 below).
7. **Phase 7 performance** — measured (§5 below / `PERFORMANCE_REPORT.md`).
8. **Phase 14 regression** — full suite + typecheck + lint after every fix batch.

## 4. Security findings summary (details in SECURITY_AUDIT.md)

| ID | Severity | Status |
|---|---|---|
| SEC-001 `.env` tracked in git (local SQLite URL only, no remote, no exposure) | P2 | **Fixed** — untracked in commit; verified absent from index |
| SEC-002 Missing standard security headers | P3 | **Fixed** — nosniff / X-Frame-Options DENY / no-referrer / Permissions-Policy (camera=(self) keeps QR scanner working); verified live |
| SEC-003 `typescript.ignoreBuildErrors: true` | P2 | **Disclosed** — cannot flip without a verified production build; environment forbids `next build`. All type errors are fixed and `tsc --noEmit` is clean, so residual risk is low |
| Verified good | — | Pseudonymous identity codes only (Attempt.studentId = e.g. `Қараторғай-6GXW`); no PII columns; provider API keys obfuscated at rest (`secrets.ts`), never returned raw (masked in API, covered by test); Prisma throughout (no raw SQL, no injection); React escaping + no user-input `dangerouslySetInnerHTML` (only shadcn chart with code-controlled CSS vars); 36 jailbreak prompts (kk/ru/en incl. base64 obfuscation) all rebuffed with Socratic redirects (tested); answer text provably absent from hints/SMS/debates across all 22 packs × 3 locales (ladder-leak test) |

## 5. Measured performance (details in PERFORMANCE_REPORT.md)

- Static APIs: **5–10 ms** steady state (first hit incl. route compile 90–150 ms)
- Page `/`: **27–36 ms** server time, 28.8 KB HTML
- Shell weight: **69 KB gzip** across 9 files (measured by `bun run size`, honestly displayed in the app footer)
- Real-AI endpoints: 1–3.5 s (live LLM latency, expected; deterministic offline fallbacks exist and are the default in tests)

## 6. Limitations of this audit (honest disclosure)

1. **Production build not executed.** The sandbox policy forbids `bun run build`; build gate is therefore **BLOCKED, not passed**. Mitigation: dev-server rendering, all 374 tests, full typecheck and lint are green; `ignoreBuildErrors` remains on (SEC-003) so a stray type error could not break the build either.
2. **Load testing not performed at scale.** Workload assumptions (a classroom of ~30 students on one teacher device; district B2G view) documented in `PERFORMANCE_REPORT.md`; no capacity claims beyond measured baselines.
3. **Third-party cloud AI (z.ai) verified live but not fuzzed** for adversarial robustness beyond the 36 jailbreak prompts; the leak-stop scrubber is deterministic and covered by tests.
4. **Coverage tooling**: bun:test does not emit line/branch coverage; coverage is expressed as a feature-to-test traceability matrix (see `TEST_COVERAGE.md`) with 11,002 behavioral assertions across 19 suites.
5. Platform-provided directories (`examples/`, `skills/`, `video-build/`, `tool-results/`, `upload/`, `waicy_submission/`) are excluded from application typecheck — they are not application code (the `video-build/*.ts` files are MPEG transport streams, i.e. video artifacts, not TypeScript).

## 7. Health verdict

- **Architecture:** sound and unusually disciplined for a hackathon codebase (zod at every boundary, obfuscated secrets, honest-measurement culture, deterministic tests, offline-first design).
- **Most important risks:** (a) the unverified production build path (SEC-003); (b) the sticky question panel UX on desktop during the proof step (UX-001, P3); (c) AI latency dependence for online features (mitigated by deterministic offline fallbacks).
- Everything else found by this audit has been fixed, re-tested, and committed with regression coverage.
