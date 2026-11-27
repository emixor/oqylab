# Түсін (TÜSIN)

**Біз сен үшін оқымаймыз. Біз сені оқуға үйретеміз.**
*We don't read for you. We teach you to understand.*

Órleu Hack 2026 · Case 3 «Образование: читать и понимать» · Grades 7–9 · Kazakhstan

The AI that **refuses** to read for the child — and teaches functional literacy instead. Works on **paper**, on a **projector**, on a **phone after school**, and **fully offline** — from the village of Korgalzhyn (one teacher phone + a printer) to a 47-pupil class in Astana.

## The Iron Law

**The AI never reads for the child.** No summaries, no paraphrases, no final answers — not in the hint ladders, not in the Socratic chat, not in printed hints, not in SMS. This is enforced by code:

- **Ladder Leak Test** — every rung of every ladder in every pack is checked against the correct answer, its number and key-sentence 5-grams. Result shown live in the app: **80/80 clean**.
- **Jailbreak Corpus** — 32 kid-style attempts to beg the answer (ru/kk/en) run against the offline refusal engine: **32/32 refuse + guide**.
- **Socratic chat** — the server prompt never receives the correct answer; the client validator discards any reply that leaks it.

## Run

```bash
bun install
bun run dev        # http://localhost:3000
bun run lint       # clean
bunx tsc --noEmit  # clean
```

No env keys required. The app opens, teaches and diagnoses with zero configuration (offline level 1: 16 seed packs, ladders, OMR, analytics).

Optional (intelligence level 2): the cloud LLM routes `/api/socratic` and `/api/compile-pack` work server-side when the SDK is reachable; both fail honestly to deterministic fallbacks.

## The 3-minute demo (Jury Mode)

1. Open `/` → **Демо для жюри** (Jury mode).
2. **Создать демо-класс** — 32 DEMO-badged virtual pupils with realistic error profiles.
3. **Как будто сфотографировали** — heatmap in 2 seconds: *find 5/5, evaluate 2/5*.
4. **Бумага → Образец 1/2/3** — the real OMR pipeline (no neural net: fiducial geometry + Otsu ink threshold) on built-in synthetic scans with **QR round-trip** (jsQR decodes the QR printed by `qrcode`).
5. **Ученик** — airplane-mode badge; answer wrong → 3 ladder rungs → the answer never appears.
6. **Как это устроено** — leak test, jailbreak corpus, honest disclosure (rule 6.3).

Reset any time: Jury mode → **Сбросить**.

## Surfaces

| Surface | What it does |
|---|---|
| **Парақ** (paper) | Printable A4 sheets: QR pseudonym, corner fiducials, anti-copy shuffle (per-student seed), no key on the child's sheet; teacher key on a separate page; OMR scanner with 3 synthetic samples + photo upload |
| **Зал** (projector) | Giant type, 15-minute phased lesson clock, row voting, phone-free row duel |
| **Үй** (home) | Offline student mode: evidence-tap reading, confidence calibration, 3-rung ladders, carry-forward "needs a human", skill map, tap-a-word glossary, family question |
| **Пульс** (teacher) | 3-shade ink heatmap, trap autopsy («which trap ate the class»), at-risk list, peer pairs «Көмек», auto 15-minute lesson plan, parent cards, CSV export |
| **Құрал** (studio) | Any text → rule-based draft pack (offline) or LLM draft (online) → teacher MUST accept → bank |
| **SMS-Ойлан** | Button-phone micro-challenges simulator; hints never contain the answer |

## Content bank

16 original seed packs (8 plots × Kazakh + Russian), PISA-style functional texts about real Kazakhstani life: stove crack & CO, water shutdown, heating bill, Korgalzhyn–Astana bus, akimat fair, Yesil river essay, shop discount math, coal winter math. Every wrong option carries a **named trap** from a 13-trap taxonomy. Kazakh packs are honestly badged **«needs native review»** — only a human may approve them.

## Privacy by design

No real names on any server or QR. Pseudonym roster; photos of sheets purged right after confirmation (visible purge log); sync payload < 5 KB per class; district view is anonymised schools × skills, never children.

## Tech

Next.js 16 (App Router, single `/` page) · TypeScript strict · Tailwind 4 + shadcn/ui · Zustand (localStorage) · `qrcode`/`jsqr` (true QR round-trip) · Prisma + SQLite (district demo) · z-ai-web-dev-sdk (optional server-side LLM) · PT Sans/PT Serif (full Kazakh Cyrillic: «Қағаз бен қалам — ең сенімді технология»).

See `docs/` and `submission/` for facts, privacy, decisions, limitations, slides, pitch and the human TODO list.
