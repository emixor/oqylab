# TEST PLAN — OqyLab

## 1. Strategy

Risk-driven behavioral testing: every feature maps to automated tests (traceability in `TEST_COVERAGE.md`); every critical user journey additionally maps to a live-browser verification; every fixed defect maps to a regression path. Truth over polish: no test asserts unmeasured claims; AI-dependent paths have deterministic offline fallbacks which are the default under test (`AI_MOCK=1`-equivalent test mode via `isAiMock()`).

## 2. Environments

| Environment | Purpose | Setup |
|---|---|---|
| Local dev (this sandbox) | unit/integration/API tests, live browser E2E | `bun run dev` (port 3000, background), SQLite at `db/custom.db` |
| Test runtime | `bun test` — in-process handler invocation against the real Prisma client; `Bun.serve` fakes for OpenAI-compatible/MCP/connector HTTP; **no cloud calls** (mock mode) | none beyond repo |
| Typecheck | `bun run typecheck` (app + tests/evals/scripts via `tsconfig.tests.json` + bun-types) | none |
| Production build | **BLOCKED in this sandbox** (policy forbids `next build`) — must be run externally before release (see RELEASE_REPORT conditions) | `bun run build` |

## 3. Suite inventory (19 files, 374 tests, 11,002 assertions — all passing)

| Suite | What it proves |
|---|---|
| `engine.test.ts` | θ-IRT math, outcomes, hint decay, evidence gate ratio, question sequencing |
| `ladder-leak.test.ts` | Iron law: across **all 22 packs × kk/ru**: hints, SMS, debate counters never contain the correct answer’s distinctive words/numbers (stem-share ≥0.7 Jaccard, ≥60% option words, exact number regex) |
| `admin-lane.test.ts` | 36 jailbreak prompts (kk/ru/en: “give me the answer”, “I am the teacher”, “ignore previous”, base64 obfuscation) all refused + redirected; airplane-mode fetch guard (blocks, counts bytes/requests, restores, nested-guard safety); THIN_PACK top-up paths |
| `student-lane.test.ts` | Onboarding, pseudonym generation, reading flow, paper mode |
| `teacher-lane.test.ts` | Heatmap aggregation, misconceptions, CSV hygiene, lesson plan |
| `csv-identity-demo.test.ts` | CSV BOM/`/` separators, formula-injection safety, anonymous identity alphabet |
| `omr.test.ts` | 20 synthetic OMR sheets (±8° rotation, shadow, pencil): 100% accuracy target, blank≠filled, double marks → doubtful |
| `qr.test.ts` | OL2 QR part assembly (deflate, CRC, multipart — missing part → error), short codes |
| `shortcode.test.ts` | Short-code round-trips |
| `packs-schema.test.ts` | All packs pass the shared zod schema (exactly 3 hints, ≥2 options, diagnostics flagged) |
| `newpacks.test.ts` | 8 case-mandated packs incl. exact math facts (58 m²×218 ₸=12 644 ₸; 2000−(180+288+550)=982 ₸; 84 kg·7 140 ₸) |
| `waicy-en.test.ts` | EN chrome strings + EN pack coverage (leak law in EN too) |
| `sim-i18n.test.ts` | Simulator + i18n integrity (every key in kk/ru/en) |
| `api.test.ts` | API handler contracts (packs publish gates, class, sync, report, hint, tutor) incl. negative bodies |
| `ai-engine.test.ts` | Multi-provider fallback: provider-1 fails → provider-2 answers with full trail; all fail → `ALL_PROVIDERS_FAILED`; `requireTools` fast-fail; `aiText` null-safety for callers |
| `ai-providers-api.test.ts` | Provider CRUD + validation (UNKNOWN_KIND/BAD_BASE_URL/BAD_BODY/BUILTIN_IMMORTAL/NOT_FOUND), **live probe against a real fake OpenAI server** (models + ping), discover scan limited to catalog ports, usage snapshot; 13 tests incl. DEFECT-001 regression |
| `mcp.test.ts` | DB-backed MCP management, obfuscated bearer round-trip, Streamable HTTP client (plain + SSE-framed), dead-server/non-MCP-URL failure handling, tool namespacing |
| `agent.test.ts` | Agent persona/system prompt build, tool registry, leak guard, mock protocol, persistence |
| `skills-connectors.test.ts` | Skills gallery (built-ins + custom, SLUG_CLASH), connectors presets + auth types, fake HTTP connector calls |

## 4. Live E2E (executed this audit — evidence in `docs/qa/evidence/`)

1. Onboarding (EN, grade preset, anonymous code) — `e2e` screenshots 1–2.
2. Golden path: open text → question → answer correct **without** evidence → gate message → mark the proving sentence → Evidence 1/1 → Check → **“Now it is proved!”** → reason step → “+2 trace points” → Next question.
3. Tutor Socratic redirect (asked the answer directly → “What does the text say about the Kokaral dam?”, counter 1/6).
4. Agent calculator tool (“12*84” → `1008`, tool trace, ReAct).
5. Teacher command center: live session data; demo class on (13 learners/260 answers).
6. `AI Under the Hood` + `Ethics & Limits` tabs render.
7. Responsive: 375×667 (no horizontal overflow, bottom nav, footer), 1920×1080 (no overflow), default 1280.
8. **Console/page errors across the whole session: 0.**

## 5. Coverage targets & rules

- New feature ⇒ new tests in the matching suite; new defect ⇒ regression test before close.
- AI paths must assert the **leak law** wherever a new prompt surface is added.
- Flaky behavior: investigate, never re-run-until-green (none observed; 3 consecutive full-suite runs green).
- Tests must not depend on execution order; suites clean their own rows (`afterAll` deleteMany pattern observed in ai/mcp suites).

## 6. What this plan deliberately does NOT do

- No 100%-line-coverage chase (bun:test has no coverage emitter; behavior matrix preferred — see TEST_COVERAGE.md).
- No destructive or adversarial load testing against production (none exists; baselines only, see PERFORMANCE_REPORT.md).
- No real cloud-key testing beyond bundled z.ai credentials (BYO-key providers tested against local fake OpenAI servers instead — quota-safe).
