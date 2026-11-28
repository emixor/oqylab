# FEATURE INVENTORY — OqyLab

Discovered from source code, routes, components, database schema and live behavior — not from the README alone. Each feature maps to tests in `TEST_COVERAGE.md`. Statuses: **verified live** (exercised in a real browser during this audit), **tested** (automated suite), or both.

## Student lane

| ID | Feature | Where | Verified by |
|---|---|---|---|
| FEAT-001 | Onboarding: name (or pseudonym), grade 7/8/9, language kk/ru/en, anonymous code generation (e.g. `Ирбис-GWJ5`) | `OqyLabApp.tsx` onboarding dialog | **live E2E** + `student-lane.test.ts`, `csv-identity-demo.test.ts` |
| FEAT-002 | Reading machine: Trace → Evidence → Answer → Reason flow; 5 outcomes; evidence-quote gate (correct option without proof does not count; “Now it is proved!” after marking the right sentence) | `QuestionRunner.tsx`, `engine.ts` | **live E2E** (full golden path incl. “+2 trace points”) + `engine.test.ts` |
| FEAT-003 | Text library: 22 packs (20 + PRE/POST diagnostics), progress chips, θ per skill (locate/interpret/evaluate) | `ReadingTab.tsx`, `src/data/packs/*` | **live E2E** + `packs-schema.test.ts` (zod), `newpacks.test.ts` (8 case-mandated packs incl. 58 m²×218 ₸, 2000−(180+288+550)=982 ₸) |
| FEAT-004 | SmartRead levels (Easy/Standard/Full sentence simplification) | `smartread.ts`, reader buttons | **live E2E** (buttons present/active) + `student-lane.test.ts` |
| FEAT-005 | Offline dictionary (tap-a-word glossary) | `glossary.ts`, `TextReader` | **live E2E** (toggle) |
| FEAT-006 | Read-aloud (TTS) per text | `TextReader.tsx` | **live E2E** (button) |
| FEAT-007 | Hint ladder (3 steps: strategy → paragraph → evidence-pointer), Socratic AI hint with leak-stop; deterministic fallback bank | `hint/route.ts`, `guard.ts` | **live E2E** (AI hint pointed into the text, no answer leak) + `ladder-leak.test.ts` (22 packs × kk/ru + EN coverage in `waicy-en.test.ts`) |
| FEAT-008 | Traps / distractor “why” feedback; confident-misconception capture | `traps.ts`, trap-cards | `teacher-lane.test.ts` |
| FEAT-009 | Paper mode (printable sheet + teacher key) | `PaperMode.tsx` | **live E2E** (Print button) + `student-lane.test.ts` |
| FEAT-010 | AI Tutor — Socratic coach: 6-turn limit, modes (re-read / proof / full-after-answer), jailbreak resistance | `tutor/route.ts`, `TutorTab.tsx` | **live E2E** (direct answer request → redirect “What does the text say about…”; 0→1/6 counter) + `admin-lane.test.ts` (36 jailbreak prompts kk/ru/en) |
| FEAT-011 | AI Tutor — Agent: skills gallery (8 built-ins + custom skills), calculator/web-search/MCP tools, role (student/teacher/judge), tool trace, leak guard | `agent/run.ts`, `tools.ts`, `AgentPanel.tsx` | **live E2E** (“Calculate 12*84” → `1008` via `calculator` tool, 0 ms, ReAct protocol) + `agent.test.ts`, `mcp.test.ts` (Streamable HTTP client + failure modes), `skills-connectors.test.ts` |
| FEAT-012 | Multi-provider AI: catalog (zai, openai, anthropic, groq, mistral, deepseek, openrouter, ollama, lmstudio, llamacpp, mlx, vllm, sglang, tensorrt-llm, exllama…), CRUD chain, daily limits, usage ledger, discovery scan of local ports, health probe with ping | `providers.ts`, `adapters.ts`, `ai-providers-api.test.ts` | **live E2E** (probe: dead port → reachable:false; builtin → “bundled credentials”) + `ai-providers-api.test.ts` (13 tests) + `ai-engine.test.ts` (fallback chain, ALL_PROVIDERS_FAILED trail) |
| FEAT-013 | MCP servers: add/remove/enable, obfuscated bearer tokens, tool namespacing into the agent | `mcp.ts`, `ConnectionsSheet.tsx` | `mcp.test.ts` (DB-backed round-trip, real Bun.serve fakes) |
| FEAT-014 | HTTP connectors (presets incl. GitHub OAuth shape), auth types | `connectors.ts` | `skills-connectors.test.ts` + **live E2E** (GET returns presets) |
| FEAT-015 | Quizzes: AI-generated (topic, 3–10 Qs), offline bank, runner, history | `quiz/route.ts`, `QuizzesTab.tsx` | **live E2E** (real 3-question quiz on “Kokaral dam”) + `api.test.ts` |
| FEAT-016 | Clubs: reading clubs, diary, day streaks (fully offline) | `ClubsTab.tsx`, `Club*` tables | `student-lane.test.ts` |
| FEAT-017 | Hall (projector mode): 15-min lesson phases, class timer, evidence highlight, row duel (skill on screen, no names) | `HallTab.tsx`, `DuelMode.tsx` | component + engine tests |
| FEAT-018 | Skills tree, 10 badges, trap museum, WordTrain, 2 reading mazes, debate arena (devil’s advocate without answer leak), TilDose 30-s retell | `GamesTab.tsx`, `skilltree.ts`, `debate.ts`, `maze.ts`, `retell.ts` | `ladder-leak.test.ts` (debate counters leak-free), engine tests |
| FEAT-019 | Family: read-aloud (voice reads question never answer), SMS-Ойлан simulator (3 SMS ≤160 chars, “1A” answers), parent report (no comparison with others), WhatsApp/Telegram buttons | `FamilyTab.tsx`, `sms.ts`, `parentReport.ts` | **live E2E** (tab renders; SMS card) + `ladder-leak.test.ts` (SMS hints leak-free) |
| FEAT-020 | District (B2G): 3 demo schools, north-star metric (<L2 → L2+), twin classes (city↔village, honest “n small” disclaimer), methodist desk (AI drafts → human approves; print gate closed by design) | `DistrictTab.tsx`, `district.ts`, `methodist.ts` | `sim-i18n.test.ts`, component tests |

## Teacher lane

| ID | Feature | Where | Verified by |
|---|---|---|---|
| FEAT-021 | Teacher command center: heatmap, confident misconceptions, groups for tomorrow, trap rating, 10-min lesson plan, CSV export (BOM/;/formula-injection-safe), QR scanner + short codes | `TeacherTab.tsx`, `InsightsPanel.tsx`, `csv.ts`, `qr.ts`, `shortcode.ts` | **live E2E** (command center with live session data: 1 learner, 1 answer, avg θ 10%; demo class → 13 learners/260 answers) + `teacher-lane.test.ts`, `csv-identity-demo.test.ts`, `qr.test.ts` (OL2 QR parts assembly, CRC), `shortcode.test.ts` |
| FEAT-022 | Classrooms: class codes (ABC-123), join, teacher key, pack publishing (≤30), custom AI packs validated with the same zod schema server-side | `class/route.ts`, `packs/route.ts` | **live E2E** (class created `UKU-949`; GET ?class= works) + `api.test.ts` |
| FEAT-023 | OMR station: deterministic answer-sheet recognition (4 corner markers, ±8° rotation, shadows, pencil), synthetic samples, “as if photographed” instant heatmap, photo-deletion log | `omr.ts`, `OmrPanel.tsx` | `omr.test.ts` (20 synthetic sheets, 100% accuracy, blank≠filled never confused, double marks → “doubtful”) |
| FEAT-024 | Көмек-pairs: complementary pairs + 5-minute card | `pairs.ts`, `PairsPanel.tsx` | `teacher-lane.test.ts` |
| FEAT-025 | AI Studio: pack drafting → schema gates → blind-solve publish gate (LLM must solve keyless sheet 100% before publish; AI-unavailable → honest draft) | `generate/route.ts`, `blind-solve/route.ts`, `StudioPanel.tsx` | **live E2E** (validation paths) + `api.test.ts`, `newpacks.test.ts` |
| FEAT-026 | Demo class (deterministic LCG roster, flagged «демо») | `demo-class/route.ts`, `demo.ts` | **live E2E** (GET returns 12 fictional learners with attempts) + `csv-identity-demo.test.ts` |

## Shell / platform

| ID | Feature | Where | Verified by |
|---|---|---|---|
| FEAT-027 | Offline-first PWA: sw.js hash discipline (no-cache header, verified), honest offline-ready badge, airplane-mode toggle that really blocks fetch and counts bytes | `public/sw.js`, `airplane.ts`, `InstallTab.tsx` | `admin-lane.test.ts` (airplane guard: blocks, counts bytes/requests, restores; nested guards safe) + **live E2E** (airplane button state, offline badge) |
| FEAT-028 | Family profiles: multiple children on one phone, isolated progress snapshots | `OqyLabApp.tsx` profiles | component tests + **live E2E** (Profiles button) |
| FEAT-029 | i18n kk/ru/en for all chrome strings; `pickBi` safe accessor; EN fallback ru→kk | `i18n.ts` | `sim-i18n.test.ts`, `waicy-en.test.ts` |
| FEAT-030 | WAICY judge surface: Pitch tab (10 in-app slides with live components), Judge tour, “AI Under the Hood” tab (architecture + components + measurements), “Ethics & Limits” tab (privacy by design, fairness, failure modes) | `pitch/`, `waicy/*.tsx` | **live E2E** (both tabs render fully; zero console errors) + `waicy-en.test.ts` |
| FEAT-031 | Version honesty: build stamp `version.json`, SW check script, measured 69 KB gzip in footer | `version.ts`, `scripts/*` | `sw:check`/`size` scripts + **live E2E** (footer shows measured weight) |

## API inventory (all live-verified; full matrix in TEST_COVERAGE.md)

`GET /api` (health) · `GET/POST/DELETE /api/ai/providers` · `POST /api/ai/providers/discover` · `POST /api/ai/providers/test` (re-added by this audit, DEFECT-001) · `POST /api/ai/chat` · `GET /api/ai/usage` · `GET/POST/DELETE /api/ai/skills` · `GET/POST /api/ai/mcp` · `GET/POST/DELETE /api/ai/connectors` · `POST /api/ai/agent` · `GET /api/oqylab/packs` (`?class=`) · `POST /api/oqylab/packs` · `POST /api/oqylab/hint` · `POST /api/oqylab/tutor` · `POST /api/oqylab/quiz` · `POST /api/oqylab/quiz-attempt` · `POST /api/oqylab/namelab` · `POST /api/oqylab/blind-solve` · `POST /api/oqylab/class` · `POST /api/oqylab/sync` · `POST /api/oqylab/report` · `GET /api/oqylab/demo-class`.

## Explicitly NOT present (investigated per Master_QA §4)

Participant registration/tournament brackets/match scheduling/score submission — **N/A**: OqyLab is a classroom literacy tool, not a tournament manager. The “tournament” in scope is the app’s own judged competition (Órleu Hack / WAICY), where submission artifacts live in `waicy_submission/` and `research/` (out of application scope, but audited for secrets — clean).
