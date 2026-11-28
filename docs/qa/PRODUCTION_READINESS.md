# PRODUCTION READINESS — OqyLab

## 1. Deployment requirements (verified configuration)

| Requirement | Value / Status |
|---|---|
| Runtime | Node 20+ / Bun 1.3 (repo runs `bun run dev` locally; production uses standalone `output`) |
| Install | `bun install` (lockfile committed; `postinstall` runs `prisma generate`) |
| Build | `bun run build` → `prisma generate && next build` + static/public copy into `.next/standalone` (**must be run in an unrestricted environment before release — condition #1**) |
| Start | `bun run start` → `NODE_ENV=production bun .next/standalone/server.js` |
| Env vars | `DATABASE_URL` (SQLite path) — only required var. Optional BYO AI keys documented in `.env.example` (none required: z.ai bundled) |
| Database | SQLite file(s) under `db/`; `bun run db:push` syncs schema (dev tool; production ships the file or runs push once) |
| PWA | `public/sw.js` + manifest; SW served with `no-cache` + `Service-Worker-Allowed: /` (verified live); `sw:check`/`sw:bump` scripts maintain hash discipline |
| Security headers | nosniff / DENY / no-referrer / camera=(self) (added this audit, verified live) |

## 2. Operational readiness

- **Monitoring/observability:** dev server logs every request with timing; Prisma query logging on dev; errors return structured `{ok:false,error:CODE}` envelopes — operator can trace a failed registration/attempt from status codes alone. No external APM (none needed for the offline-first classroom context; P4 improvement: request IDs).
- **Backups:** SQLite files are plain files — copy `db/*.db` (documented here); no other state on the server (progress lives on student devices by design).
- **Recovery:** app is stateless apart from SQLite; worst case = fresh DB + students re-onboard with new codes (progress is device-local; QR/sync re-uploads).
- **Rollback:** every change is a separate commit on `qa-audit`; release can revert to checkpoint `18018e7` (pre-audit state) or cherry-pick forward.

## 3. Go-live checklist

- [x] All 374 automated tests green (3 consecutive runs)
- [x] Typecheck 0 errors (app + tests + evals + scripts)
- [x] Lint 0 findings
- [x] Live E2E golden path + tutor + agent + teacher verified, 0 console errors
- [x] API surface: all 21 endpoints valid/negative/wrong-method verified
- [x] Secrets: `.env` untracked; keys obfuscated at rest; masked in APIs
- [x] Security headers live; jailbreak resistance tested; answer-leak law tested across all packs
- [x] PWA: SW headers, offline badge, airplane-mode blocking
- [ ] **Run `bun run build` in an unrestricted environment and confirm a clean production build + `bun run start` (condition #1; then also remove `typescript.ignoreBuildErrors`, commit)**
- [ ] **Post-build: re-run `bun run typecheck && bun run lint && bun test` once more on the build machine (condition #2)**

## 4. Known residual risks (accepted/disclosed)

| Risk | Severity | Mitigation |
|---|---|---|
| Production build unverified in audit sandbox | P2 | Condition #1 above; typecheck/lint/tests all green so risk is low |
| UX-001 sticky panel overlap in desktop proof step | P3 | Flow functional (verified); mobile unaffected; design improvement backlog |
| Live-AI latency 1–3.5 s on online features | P4 | Loading states + deterministic offline fallbacks (core design) |
| No rate limiting on public routes | P4 | Classroom/offline threat model; no accounts or PII to protect |
