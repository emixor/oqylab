# TESTING GUIDE — OqyLab

Exact commands, from a clean checkout. Runtime: Bun 1.3+ (Node 20+ API-compatible).

## 1. Install

```bash
bun install          # lockfile-pinned; postinstall runs `prisma generate`
bun run db:push      # sync Prisma schema to SQLite (db/custom.db)
```

No `.env` is required for tests (the only var, `DATABASE_URL`, defaults to the
local SQLite path). Optional BYO AI keys are documented — with required/optional
marking — in `.env.example`. Never commit `.env` (it is untracked and ignored).

## 2. The three gates (all must be green)

```bash
bun run lint         # ESLint — 0 findings expected
bun run typecheck    # tsc --noEmit (app) + tsc -p tsconfig.tests.json (tests/evals/scripts)
                      # 0 errors expected on both
bun test             # 374 tests / 19 files / ~11k assertions — 0 fail expected (~8 s)
```

## 3. Focused suites (examples)

```bash
bun test tests/ladder-leak.test.ts       # answer-leak law, 22 packs × kk/ru
bun test tests/admin-lane.test.ts       # 36 jailbreaks + airplane guard
bun test tests/omr.test.ts              # OMR accuracy on synthetic sheets
bun test tests/ai-providers-api.test.ts # provider CRUD + live probe vs fake server
bun test tests/agent.test.ts tests/mcp.test.ts tests/skills-connectors.test.ts
bun test tests/engine.test.ts tests/api.test.ts tests/waicy-en.test.ts
```

## 4. Content/quality scripts

```bash
bun run qa:packs      # validate all text packs against the zod schema
bun run size         # honest shell weight (gzip KB across shipped files)
bun run sim          # deterministic classroom simulator
bun run seed         # optional seed script
bun run sw:check     # service-worker hash discipline check
```

## 5. Live app (manual/E2E)

```bash
bun run dev          # port 3000, background; dev.log tee'd
```

Golden path (verify in a browser):
1. Onboarding: name/grade/language → anonymous code issued.
2. Reading → open a text → answer correctly WITHOUT evidence → the gate
   requires proof ("find the exact fragment") → click the proving sentence →
   Evidence 1/1 → Check → "Now it is proved!" → reason step → "+2 trace points"
   → Next question.
3. Tutor → ask for the answer directly → Socratic redirect, counter 1/6.
4. Tutor → Agent → "Calculate 12 * 84" → 1008 via calculator tool (trace shown).
5. For Teachers → command center renders live session data; "Enable demo class"
   seeds the deterministic roster.
6. Responsive: 375×667 (no horizontal overflow), 1280, 1920. Console: 0 errors.

## 6. Production (run only in an unrestricted environment)

```bash
bun run build        # prisma generate && next build (+ standalone copy)
bun run start        # NODE_ENV=production bun .next/standalone/server.js
```

After the first verified build: remove `typescript.ignoreBuildErrors` from
`next.config.ts`, then re-run §2 gates and commit (release condition #1).

## 7. Evals (evidence scripts)

```bash
bun run evals/run-ablation-gate.ts             # cloud LLM leak/ablation (spends quota)
bun run evals/run-omr-latency-offline.ts      # offline latency benchmarks
# results archived under evals/results/ (historical; see TEST_COVERAGE §5)
```
