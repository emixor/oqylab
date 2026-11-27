# DECISIONS — architecture log

1. **Next.js 16 single-page app instead of a Vite monorepo.** The hosting environment mandates one Next.js app with a single user-visible route (`/`). The six surfaces became in-page views sharing one Zustand store — same "one content format, one skill model, one class memory" principle, zero navigation friction for a teacher on a phone.
2. **Print CSS instead of client-side PDF generation.** `window.print()` → "Save as PDF" gives perfect Kazakh glyph rendering (browser fonts), zero multi-megabyte font embedding, and works offline. The printed sheet is the contract; PDF is a browser feature.
3. **Synchronous QR via `qrcode.create()`** instead of a hand-rolled encoder (too risky) or async `toCanvas` (breaks the synchronous synthetic-scan generator). `jsqr` decodes the printed code — a genuine round-trip.
4. **OMR without OpenCV.js.** Corner fiducials (largest connected dark blob per quadrant window) → 4-point homography (8×8 Gaussian elimination) → bubble ink-ratio sampling with empty/ambiguous/marked thresholds. Zero neural nets, ~350 lines, runs on any laptop. The QR was moved out of the corner search windows after a real bug: QR modules merged into a 17,953 px² mega-blob that stole the TR fiducial slot.
5. **The correct answer is never sent to the LLM.** The Socratic server prompt receives only the passage + question. Even a fully jailbroken model can only guess. A client-side validator additionally discards leaks.
6. **Kazakh quality: simpler syntax over calque; honest `needs_native_review` badges.** Iron Law 5 forbids self-approval; the review is listed in HUMAN_TODO.
7. **Anti-copy shuffle keyed by the QR pseudonym seed** — neighbours hold different option orders; the teacher key page tabulates every student's letter.
8. **Airplane toggle is app-level** (blocks the three optional fetches) rather than a service worker, because this preview runs in dev mode; production builds add the PWA manifest + SW precache. Labelled honestly in the Disclosure modal.
9. **Open answers → teacher one-tap rubric 0/1/2**, never AI-alone: human in the loop for anything high-stakes (Iron Law 8).
10. **District view via raw SQL through Prisma** (`$queryRawUnsafe` + `CREATE TABLE IF NOT EXISTS`) so the demo works even before `db:push`; BigInt counts are coerced with `Number()` (a real SQLite gotcha we hit and fixed).

# AGENT_ADDITIONS — beyond the brief

| Addition | Rationale | Where to see it |
|---|---|---|
| Live in-app Ladder Leak Test (80/80) | Makes the Iron Law auditable by the jury in one tap | «Как это устроено» |
| Live in-app Jailbreak runner (32/32) | Same — trust through demonstration | «Как это устроено» |
| QR round-trip on synthetic scans (jsQR decodes what `qrcode` printed) | Proves the paper loop is real, not theatre | Бумага → Образец 1–3 |
| Photo purge log with timestamps | Privacy you can see | Бумага → scanner, after Confirm |
| Confidence calibration (😬/🙂/😎) before feedback | Teaches metacognition — "you were sure, check the proof" | Ученик → any task |
| Debug self-tests `__tusinDebugQr` / `__tusinDebugScan` on window | Honest engineering artefacts for the stage Q&A | Browser console |
| Honest BigInt district fix + fallback data | The district view never shows an empty screen | Район |
