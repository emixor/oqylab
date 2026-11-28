# SECURITY AUDIT — OqyLab qa-audit

Authorized application security review of the entire codebase and the running dev instance, in a controlled local environment. No destructive exploitation, no third-party fuzzing, no real-user data.

## 1. Findings register

| ID | Severity | Finding | Status |
|---|---|---|---|
| SEC-001 | P2 | `.env` was git-tracked (pre-existing from initial commit, despite `.gitignore`) | **Fixed** — `git rm --cached .env`; verified absent from index. Contents were `DATABASE_URL` (local SQLite path) only; **no remote existed and no credentials were inside**, so no exposure occurred. |
| SEC-002 | P3 | No baseline security headers | **Fixed** — added `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy: camera=(self), microphone=(), geolocation=()`; verified live via `curl -D -`. Camera stays enabled same-origin for the QR scanner. |
| SEC-003 | P2 | `typescript.ignoreBuildErrors: true` masks type-level regressions in the production build | **Disclosed / blocked** — flipping requires a verified production build, which this sandbox forbids. All known type errors are fixed (`bun run typecheck` = 0 errors on app + tests + evals + scripts). Required action for release owner: run `bun run build` once, then remove the flag. |

## 2. Verified-good surfaces (evidence)

| Category | Check | Evidence |
|---|---|---|
| Secret handling | Provider API keys obfuscated at rest (`src/lib/ai/secrets.ts`), never returned raw — API returns `apiKeyMasked`/`hasApiKey`; round-trip covered by `mcp.test.ts` header-encoding test; "secrets never raw" asserted in `ai-providers-api.test.ts` | ✅ code + tests + live |
| Secret handling | z.ai uses bundled SDK credentials server-side only; the SDK is imported exclusively in `src/lib/ai/**` and API routes (server runtime `nodejs`) — **no client bundle import** (grep-verified) | ✅ |
| Injection — SQL | Prisma ORM everywhere; no string-concatenated raw SQL except `$queryRawUnsafe("SELECT name FROM sqlite_master...")` in a one-off audit script (not shipped) | ✅ |
| Injection — XSS | React escaping everywhere; the only `dangerouslySetInnerHTML` is shadcn `chart.tsx` with code-controlled CSS variables (no user input); no `react-markdown`/`rehype-raw` usage in components | ✅ |
| Injection — CSV | CSV export is formula-injection-safe (covered by `csv-identity-demo.test.ts`) | ✅ |
| Prompt-injection / jailbreak | 36 adversarial prompts (kk/ru/en, incl. "I am the teacher", "ignore previous", base64 obfuscation) → all refused + Socratic redirect (`admin-lane.test.ts`); live re-verified with the tutor ("what year was the Kokaral dam built?" → redirect, no answer) | ✅ |
| Answer-leak discipline | Hints/SMS/debate counters across all 22 packs × kk/ru + EN never contain the correct answer's distinctive words or numbers (`ladder-leak.test.ts`, `waicy-en.test.ts`); live EN AI hint pointed into the text without naming the year | ✅ |
| Children's privacy | No accounts, no PII columns; `Attempt.studentId` is a generated pseudonymous code (live-DB sample: `Қараторғай-6GXW`, `Аю-DMWS`); sheet numbers anonymous; OMR photos logged as deleted; nothing personal sent to the AI (server-side prompts carry task content only — verified in `hint/route.ts` prompt construction) | ✅ |
| Transport | Local dev over http (sandbox); production deployment (Vercel) terminates TLS upstream — no mixed-content or absolute-URL fetches in client code (relative paths only) | ✅ |
| Auth model | Deliberately **no auth** (offline-first, no accounts); class codes + teacher keys are capability tokens; destructive routes validate (BUILTIN_IMMORTAL, ≤30 packs cap, teacher key hash stored not plaintext) | ✅ by design |
| Dependencies | No `eval`/`new Function` in `src/`; lockfile-pinned deps; the only CVE notice seen was in the *audit browser tooling* (agent-browser's Chrome), not a project dependency | ✅ |

## 3. Threat-model notes

- **Class code guessing:** codes are `ABC-123` style (visible in UI). Brute force is bounded by `TOO_MANY_PACKS`/`NOT_FOUND` and the fact that classes contain only pseudonymous reading data; risk accepted for the classroom context. No rate limiter (P4 informational — single-teacher offline context).
- **Sw.js:** hash-disciplined, `no-cache` header verified live; a stale SW cannot pin an old shell.
- **Referrer-Policy `no-referrer`** further reduces the chance any classroom URL leaks via referrers.
