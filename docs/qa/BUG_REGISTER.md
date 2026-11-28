# BUG REGISTER — OqyLab qa-audit

Severity scale per Master_QA: P0 critical → P4 informational. Every fixed defect has a regression path (automated test and/or live re-verification). IDs are stable and referenced from other QA docs.

| ID | Title | Sev | Status |
|---|---|---|---|
| DEFECT-001 | `/api/ai/providers/test` route missing — “Test connection” button 404 | P1 | **Fixed + regression tests** |
| DEFECT-002 | `nativeLoop` used out-of-scope `actions` shorthand → runtime ReferenceError on native tool-calling path | P1 | **Fixed** |
| DEFECT-003 | 87 TypeScript errors incl. crash paths and undefined-rendering risks | P2 | **Fixed** |
| DEFECT-004 | Typecheck polluted by binary artifacts; no test typecheck at all | P2 | **Fixed** |
| DEFECT-005 | `.env` tracked in git | P2 | **Fixed** |
| SEC-003 | `typescript.ignoreBuildErrors: true` | P2 | **Disclosed (blocked)** |
| DEFECT-006 | Eval scripts called removed API signatures (stale results risk) | P3 | **Fixed** |
| DEFECT-007 | Theme toggle label hardcoded Kazakh in all locales | P3 | **Fixed** |
| DEFECT-008 | Hint route: `Bi[lang]` could inject literal “undefined” into EN prompts | P3 | **Fixed** |
| UX-001 | Sticky question panel covers reading text during desktop proof step (narrow click window) | P3 | **Disclosed** |
| SEC-002 | Missing baseline security headers | P3 | **Fixed** |
| FIND-011 | blind-solve coerces `lang:"en"` → kk | P4 | **Disclosed** |
| FIND-012 | Platform dirs excluded from typecheck | P4 | **Disclosed (by design)** |

---

## P1

### DEFECT-001 — missing `/api/ai/providers/test` route
- **Component:** `src/app/api/ai/providers/test/route.ts` (absent), frontend caller `ConnectionsSheet.tsx:194` (`apiPost("/api/ai/providers/test", { id })`).
- **Reproduce:** open Tutor → Agent → Connections → add a provider → press “Test connection” → 404; `tests/ai-providers-api.test.ts` failed to even load (`Cannot find module …providers/test/route`), blocking **13 tests**.
- **Root cause:** the route was specified by the frontend and the test file but never implemented.
- **Fix:** implemented POST handler — `{id}` (saved provider, builtin-zai special-cased, status persisted) or `{kind, baseUrl, model?, apiKey?, ping?, timeoutMs?}` (ad-hoc probe, nothing persisted); uses `probeProvider` (model list, no chat quota) + optional 1-round-trip ping via `callProvider`; unreachable is a normal `ok:true, reachable:false` outcome — never throws.
- **Regression:** the 3 pre-written tests in `ai-providers-api.test.ts` (live fake OpenAI server via `Bun.serve`: reachable+models+ping / dead port / builtin-zai) — all pass; live-audited (dead port → `reachable:false`; builtin → `bundled credentials`).
- **Commit:** `fix(P1): implement missing /api/ai/providers/test route…`.

### DEFECT-002 — `nativeLoop` ReferenceError (`actions` not in scope)
- **Component:** `src/lib/ai/agent/run.ts` (lines 497/543 pre-fix).
- **Reproduce:** configure any tool-capable native provider (Ollama/LM Studio/vLLM…) and ask the agent something that finishes without tool calls → `ReferenceError: actions is not defined` inside `nativeLoop`’s return object. The mock-mode tests never exercised the native path, so 374 passing tests did not catch it — `tsc` did (`TS18004`).
- **Root cause:** `nativeLoop` returned `{ …, actions, … }` but the `actions` array lives in the caller; `reactLoop` receives it as a parameter, `nativeLoop` did not.
- **Fix:** added `actions: AppAction[]` parameter (mirroring `reactLoop`) and passed the caller’s array; also typed `executeTool`’s wrapper with `ms?: number` (5 `TS2339` sites).
- **Regression:** `agent.test.ts` green; live agent turn verified (“12*84” → `1008` via calculator, tool trace + protocol shown). **Note:** a dedicated native-loop integration test would need a tool-capable fake provider — recorded as a P4 test-architecture improvement in `TEST_COVERAGE.md`.

## P2

### DEFECT-003 — 87 TypeScript errors across app/tests/evals (sample of crash paths)
- `createCustomSkill` called `input.description.trim()` with optional description → TypeError on any custom skill without a description (route caught it as misleading `DB_ERROR`). **Fixed** (optional + `?? ""`).
- `ConnectionsSheet` used nonexistent `d.common.name` (×5) → label/placeholder fallback to English “name” in every locale. **Fixed** (`name` added to i18n kk/ru/en + interface).
- Reading/Games/Jury/Family/District components passed `Bi[lang]` (optional `en`) into `string` positions (×20) → blank/undefined UI text in EN locale. **Fixed** via the established `pickBi` accessor (en→ru→kk fallback) per the codebase’s own convention.
- `debate.ts` leak-guard annotation `string[]` vs actual `Bi[]` (runtime worked; type lie). **Fixed** annotation.
- Remaining ~50 errors were test-side strictness (Bun globals, tuple widening, optional access) — all fixed.
- **Regression:** `bun run typecheck` (new script) = **0 errors** for app **and** tests/evals/scripts; full suite **374/374** after fixes; EN locale live-verified.

### DEFECT-004 — typecheck integrity
- `video-build/**/*.ts` are MPEG-2 transport streams (video artifacts) that `tsc` tried to parse (137 file-level errors); `examples/`, `skills/` are platform infra (uninstalled `socket.io` demo); tests/evals/scripts had no typecheck home at all.
- **Fix:** main `tsconfig.json` excludes non-app dirs; new `tsconfig.tests.json` (extends, `types: ["bun-types"]`) covers tests+evals+scripts; `bun run typecheck` runs both. **Verified:** 0 errors.

### DEFECT-005 — `.env` tracked in git
- Found by `git ls-files` despite `.gitignore` cover (tracked since initial commit). Contents: `DATABASE_URL` only (local SQLite path) — **no cloud credentials, no git remote, no exposure occurred**. **Fixed:** `git rm --cached .env` + commit; verified absent from index and still ignored.

### SEC-003 — `typescript.ignoreBuildErrors: true` (`next.config.ts`)
- **Disclosed, blocked:** flipping it off requires a verified production build; this environment’s policy forbids `bun run build`. All known type errors are fixed (`tsc --noEmit` clean), so residual risk is minimal, but the flag remains a P2 config debt for the first party who can run a real build. **Required action:** run `bun run build` once in an unrestricted environment, then remove the flag and commit.

## P3

### DEFECT-006 — stale eval API calls
- `evals/run-ablation-gate.ts` called the removed 5-arg `scrubAnswer(reply, correctText, …)` and compared object≠string; `evals/run-omr-latency-offline.ts` called 6-arg `updateTheta(thetaObj, …)`. Re-running would silently produce **misleading results** (JS drops extra args; wrong scrub semantics). **Fixed** to current APIs (`scrubAnswer(reply, q) → {clean,text}`; `updateTheta(2.5,"wrong",3,2,false)`). Archived results in `evals/results/` predate the signature change (noted in `TEST_COVERAGE.md` §limitations).

### DEFECT-007 — theme toggle hardcoded `t("kk")`
- `OqyLabApp.tsx` `ThemeCycle` showed “Ашық/Жабық” in every locale. **Fixed:** takes `lang` prop; label now localized. **Verified:** tsc + tests green.

### DEFECT-008 — hint route “undefined” injection risk
- 7 prompt-building sites used `Bi[lang]` inside template literals (typechecks fine, renders literal `undefined` for packs lacking EN translations → degrades AI hints). **Fixed** with `pickBi` (incl. fallback hint + table/list/chart branches). **Verified live:** EN hint on `aral-sea/q1` returned a clean Socratic hint.

### UX-001 — sticky question panel vs. reading text (desktop ≥ md)
- **Observed (live, 1280×577):** after answering, the question panel (`md:sticky md:bottom-4 z-10`, grew to ~396 px) pins over the viewport bottom; with sticky header+tabs, the exposed window for clicking evidence sentences is ~35–60 px of scroll. Flow **remains functional** (empirically found clickable scroll range; sentence toggle works; evidence 0→1; “Now it is proved!”), and mobile is unaffected (`md:` only). Screenshots: `docs/qa/evidence/e2e_sticky_layout.png`, `e2e_proof_result.png`.
- **Recommended (not applied — visual design decision):** auto-scroll text into the gap on entering the proof phase, or collapse the panel to a compact bar with “open panel”.

### SEC-002 — missing baseline security headers
- **Fixed:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer` (children’s privacy), `Permissions-Policy: camera=(self), microphone=(), geolocation=()` (camera kept for the QR scanner). **Verified live** via `curl -D -`.

## P4 / informational

- **FIND-011:** `blind-solve/route.ts` maps `lang:"en"` → kk (kk/ru only teacher studio feature); EN coerces silently. Acceptable; noted for future EN teacher UX.
- **FIND-012:** platform dirs (`examples/`, `skills/`, `video-build/`, `tool-results/`, `upload/`, `waicy_submission/`) excluded from typecheck — infrastructure, not application code (`video-build/*.ts` are binary transport streams).
- **FIND-013:** `dev.log` growth (dev-only `tee`); no log rotation. Dev-environment only.
- **FIND-014:** dev server died once during the audit after heavy recompile churn; restarted cleanly (`Ready in 1512ms`); root cause not reproduced. Flagged for the deployment environment (production runs `bun start` on the standalone build, not `next dev`).
