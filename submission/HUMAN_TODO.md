# HUMAN TODO — what only people can do (with time estimates)

## 1. Native Kazakh proofreading — 2–3 hours
Review `src/lib/tusin/content/packs-kk.ts` (8 packs: sentences, prompts, ladders, rubrics, SMS cards, glossary).
- Sheet: create `docs/review-kk.csv` with columns `id | text | ok? | correction`
- Until done, packs honestly show «ТАСУШЫ ТЕКСЕРУІ ҚАЖЕТ» (needs native review). Change `reviewStatus` to `"approved"` + `reviewedBy` ONLY after a human signs off.

## 2. Micro-pilot on 5–10 real people — one evening
- Target: grades 7–9 (siblings, classmates). Parent consent verbal/written (minors!) — log it.
- Flow: Ученик → create profile → Entry diagnostic style pass (3 tasks) → 20 minutes of laddered reading → exit pass.
- Record: n, per-skill correct before/after. Label «signal, not proof» everywhere it's shown.
- Export: Пульс → CSV.

## 3. Real-device checks — 30 minutes
- [ ] Phone in REAL airplane mode: open the app, read a text, climb a ladder, check the skill map (data persists after reload).
- [ ] Real print of a student sheet (Бумага → Печать листа) on a cheap printer: check QR, fiducials, Kazakh glyphs «Қағаз бен қалам — ең сенімді технология».
- [ ] Real photo of the printed sheet → Бумага → Загрузить фото. If confidence is low: retake in daylight; teacher confirmation is the designed fallback.

## 4. Record the ≤3-minute pitch video — 1–2 hours
- Use `submission/video-script.md` (shot list + timings). Live human voice.
- Demo on a laptop in airplane mode ON (it's part of the story).

## 5. Deploy + submit — 30 minutes + buffer
- Deploy (Vercel or the provided preview link). No env keys needed.
- Copy: prototype link, code link.
- Submit on hackathon.kz **at least 60 minutes before 27 Nov 23:00 Astana**. Screenshot the confirmation.
- Questions → organizers' Telegram (t.me/orleyhack).

## 6. Before the final on 29 Nov — 1 hour
- Rehearse the 5-minute pitch (`pitch-5min.md`) in Kazakh and Russian.
- Preload the app on the laptop in airplane mode; print 10 spare sheets.
- Test the stage projector (HDMI + font size — Зал mode is giant-type already).

**Estimated total: 5–7 hours of human work.**
