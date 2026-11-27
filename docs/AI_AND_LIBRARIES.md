# AI and libraries disclosure (hackathon rule 6.3)

Everything below was created during Órleu Hack 2026 (regulation 6.2).

## AI tools used

| Tool | Used for | Where it runs |
|---|---|---|
| Z.ai Code (AI coding agent) | The entire codebase, the 16 original seed texts (kk+ru), task/trap/ladder content, docs, submission package | Dev-time |
| Cloud LLM via z-ai-web-dev-sdk (server-only) | `/api/socratic` — Socratic dialogue; `/api/compile-pack` — studio draft packs | Server route, optional. Without it: deterministic ladders + rule-based drafts. No key ever reaches the client. |

**Explicitly NOT AI:** OMR (corner-fiducial geometry + Otsu threshold + homography + ink-ratio classification — zero neural networks), the heatmap, trap analytics, peer pairing, lesson-plan generation, sync codec, the QR round-trip (`qrcode` prints, `jsqr` decodes).

## Guardrails around the LLM (Iron Law 1)

1. The Socratic system prompt never receives the correct answer or the option list — the model can only ask guiding questions.
2. A client-side validator discards any model reply containing the correct option text, the numeric answer, or key-sentence 5-grams, replacing it with the next ladder rung.
3. A 32-case jailbreak corpus (ru/kk/en) is bundled; the offline refusal path is tested in-app (32/32).
4. Studio drafts are labelled `ai_draft` + `needs_native_review` and require an explicit teacher "I accept" before entering the bank (Iron Law 8).

## Libraries

- Next.js 16 (App Router), React 19, TypeScript (strict)
- Tailwind CSS 4, shadcn/ui components, Lucide icons
- Zustand with localStorage persistence (offline-first state)
- `qrcode` (QR matrix, synchronous `create()`), `jsqr` (QR decode) — OFL/Apache-2.0
- Prisma + SQLite (`SchoolStat` — anonymised district demo)
- `z-ai-web-dev-sdk` — server-side only
- Fonts: PT Sans / PT Serif (SIL OFL) — full Kazakh Cyrillic support (ә ғ қ ң ө ү ұ һ і). In-app test line: «Қағаз бен қалам — ең сенімді технология».

## Offline vs online behaviour

| Feature | Offline (always) | Online (optional) |
|---|---|---|
| Reading + ladders + skill map | ✓ | — |
| Paper sheets + OMR + QR round-trip | ✓ | — |
| Teacher analytics + pairs + plan + parent cards | ✓ | — |
| Studio drafts | rule-based templates | LLM draft (validated) |
| Socratic dialogue | honest "ladder only" | guided questions with leak validator |
| District view | cached demo data | live `/api/district` |
