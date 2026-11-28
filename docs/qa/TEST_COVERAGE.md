# TEST COVERAGE — feature→test traceability, results, gaps

**Final suite state (after all fixes): 374 tests / 19 files / 11,002 assertions — 0 fail** (3 consecutive full runs). Typecheck: 0 errors (app + tests/evals/scripts). Lint: 0 findings.

## 1. Traceability matrix (feature → automated tests → live E2E)

| Feature (FEATURE_INVENTORY id) | Automated tests | Live E2E (this audit) |
|---|---|---|
| FEAT-001 onboarding/identity | student-lane, csv-identity-demo | ✅ EN onboarding, anonymous code issued |
| FEAT-002 evidence gate + θ-IRT | engine (outcomes, decay, gate ratio), student-lane | ✅ full golden path incl. proof + “+2 trace points” |
| FEAT-003 22-pack bank | packs-schema (zod), newpacks (case math facts) | ✅ library rendered, counter “20 texts” |
| FEAT-004 SmartRead | student-lane | ✅ buttons active in reader |
| FEAT-005 offline dictionary | (glossary via student-lane) | ✅ toggle |
| FEAT-006 read aloud | — | ✅ button (Web Speech; not assertable headless) |
| FEAT-007 hint ladder + leak-stop | ladder-leak (22 packs×kk/ru), waicy-en (EN), admin-lane (36 jailbreaks) | ✅ live AI hint pointed into text, no leak |
| FEAT-008 traps | teacher-lane, packs-schema | — (aggregations tested) |
| FEAT-009 paper mode | student-lane | ✅ Print button |
| FEAT-010 Socratic tutor | admin-lane (jailbreaks) | ✅ redirect verified live |
| FEAT-011 agent + tools + skills | agent, mcp, skills-connectors | ✅ calculator 12*84→1008 |
| FEAT-012 provider chain + probes | ai-engine (fallback/trail), ai-providers-api (13) | ✅ probe live (dead/builtin), agent turn via zai |
| FEAT-013 MCP servers | mcp (DB round-trip, obfuscated bearer, Streamable HTTP, failure paths) | — (live MCP URL would call third party; contract-tested) |
| FEAT-014 connectors | skills-connectors + live GET presets | ✅ presets returned |
| FEAT-015 quizzes | api (quiz contract) | ✅ real 3-question quiz generated |
| FEAT-016 clubs | student-lane | — |
| FEAT-017 hall/duel | (component-level engine tests) | — |
| FEAT-018 skills tree/debates/mazes/retell | ladder-leak (debate counters), engine | — |
| FEAT-019 family/SMS/parent report | ladder-leak (SMS hints leak-free) | ✅ tab renders |
| FEAT-020 district/methodist | sim-i18n, component tests | — |
| FEAT-021 teacher center + CSV + QR + shortcodes | teacher-lane, csv-identity-demo, qr, shortcode | ✅ command center live data |
| FEAT-022 classes/publishing | api (packs gates), | ✅ class UKU-949 created; GET ?class= |
| FEAT-023 OMR | omr (22 synthetic sheets) | ✅ panel entry |
| FEAT-024 pairs | teacher-lane | — |
| FEAT-025 AI studio + blind-solve | api (validation), newpacks | ✅ negative paths live |
| FEAT-026 demo class | csv-identity-demo | ✅ GET roster live |
| FEAT-027 PWA/airplane | admin-lane (airplane guard) + sw:check script | ✅ airplane button, offline badge, SW headers |
| FEAT-028 family profiles | (component) | ✅ profiles button |
| FEAT-029 i18n | sim-i18n (all keys ×3 locales), waicy-en | ✅ EN UI verified |
| FEAT-030 WAICY judge surface | waicy-en | ✅ both tabs live, 0 console errors |
| FEAT-031 version honesty | sw:check, size (69 KB gzip) | ✅ footer measured |

## 2. API endpoint coverage (all live-verified this audit)

| Endpoint | Valid | Invalid/negative | Wrong method |
|---|---|---|---|
| GET /api | ✅ | — | — |
| /api/ai/providers GET/POST/DELETE | ✅ catalog+chain+usage | ✅ BAD_JSON, UNKNOWN_KIND, BAD_BASE_URL, BAD_BODY, BUILTIN_IMMORTAL, NOT_FOUND | — |
| /api/ai/providers/discover | ✅ | — | — |
| /api/ai/providers/test (DEFECT-001 regression) | ✅ reachable+models+ping (fake live server) | ✅ NOT_FOUND, BAD_BODY; dead port → reachable:false | — |
| /api/ai/chat | ✅ real reply + trail | ✅ BAD_BODY | ✅ 405 GET |
| /api/ai/usage | ✅ snapshot | — | — |
| /api/ai/skills GET/POST | ✅ list + create (slug) | ✅ BAD_BODY | — |
| /api/ai/mcp GET/POST | ✅ | ✅ BAD_BODY | — |
| /api/ai/connectors GET | ✅ presets | — | — |
| /api/ai/agent | ✅ tool turn + trace | ✅ BAD_BODY (missing sessionId) | — |
| /api/oqylab/packs GET/POST | ✅ ?class= list; publish gate | ✅ NO_SOURCE (no class), NOT_FOUND (bad class), PACK_INVALID (schema) | — |
| /api/oqylab/hint | ✅ real Socratic EN hint | ✅ NO_SOURCE (bad pack/qid) | — |
| /api/oqylab/tutor | ✅ real reply | ✅ BAD_BODY | — |
| /api/oqylab/quiz / quiz-attempt | ✅ real 3-Q quiz | ✅ BAD_BODY both | — |
| /api/oqylab/namelab | ✅ real etymology | ✅ BAD_BODY | — |
| /api/oqylab/blind-solve | (contract tested) | ✅ NO_SOURCE | — |
| /api/oqylab/class | ✅ creates code UKU-949 | ✅ NO_SOURCE | — |
| /api/oqylab/sync/report | ✅ | ✅ NO_SOURCE (empty) | — |
| /api/oqylab/demo-class | ✅ GET roster | ✅ POST → 405 | ✅ |

## 3. Database integrity

- Prisma-level: schema enforced (16 tables), unique constraint used by `classPack` upsert (`classId_packId`), attempts carry pseudonymous student codes only.
- Negative-path DB checks: bad class codes → NOT_FOUND (no partial writes); providers delete: builtin protected, missing → NOT_FOUND; MCP suite cleans its rows (`afterAll deleteMany`) — suites are order-independent.

## 4. Deliberately untested / blocked (honest list)

1. **Production build** — forbidden in this environment (policy). **BLOCKED**, must be run externally (see RELEASE_REPORT condition #1).
2. **Native tool-calling provider loop** (DEFECT-002 fix) is exercised indirectly (typecheck + live agent used ReAct since zai lacks native tools). A fake tool-capable provider test would close the last gap — improvement backlog, P4.
3. **Camera QR scanning** in a real browser (headless has no camera) — QR/OL2 assembly logic is unit-tested; Permissions-Policy allows camera=(self).
4. **Third-party MCP/connector live calls** — contract-tested against local fake servers (no third-party spend).
5. **Line/branch coverage numbers** — bun:test does not emit coverage; matrix above is the agreed behavioral coverage measure.
6. **Load testing** — out of scope (no workload requirements); baselines in PERFORMANCE_REPORT.md.
