# MASTER ONE-SHOT PROMPT v2 — "OqyLab"
### Upgrade my existing, WORKING Órleu Hack 2026 Case 3 project by merging every killer feature from 10 reverse-engineered competitor repos

> Paste everything below this line to your AI coding assistant in ONE message.
> It is self-contained. **v1 is already built, running and verified** — this prompt UPGRADES it and must never break what works.

---

## 0. Mission and constraints

I compete in **Órleu Hack 2026** (school/student hackathon, Kazakhstan; online stage → final in Astana; submission = working prototype link + code link + 10-slide deck + 3-min video; judging: problem understanding 20, solution 25, technical implementation 25, usefulness & scale 15, presentation 15). My case is **Case 3 «Образование: читать и понимать»**: only 36% of KZ 15-year-olds reach PISA-2025 baseline reading (OECD avg ~69%); 44% math; 18–37-point rural/urban gap; the solution must raise functional reading literacy for grades 7–9 **with AI** and **must work in a rural school with weak internet**. Two of the ten competitor repos I extracted have converged on the same thesis: **«Сначала докажи — потом ответь» / «Алдымен дәлелде → сосын жауап бер»** — an answer only counts when the student can prove it in the text. My product must own that thesis and exceed both of them on every axis.

**Stack (fixed):** Next.js 16 App Router + TypeScript strict, Tailwind 4 + shadcn/ui (New York) + Lucide icons, framer-motion, zustand persist, Prisma + SQLite, all LLM calls server-side only via `z-ai-web-dev-sdk` in route handlers. Only `/` route is user-visible; everything else lives in tabs of `src/app/page.tsx`. UI chrome strings in Russian AND Kazakh (kk default for content, rural-first), content language toggle kk/ru. NO emojis, NO blue/indigo primary, green `#15803d` family + warm paper theme. Sticky footer (`min-h-screen flex flex-col`, footer `mt-auto`). Lint must stay clean; verify at 390px viewport.

**Operating rules (from the best competitor repos' CLAUDE.md discipline — non-negotiable):**
1. **The demo must never depend on an API.** Every AI call has a timeout, a schema validator, a deterministic fallback and a mock path. AI failing must degrade silently to the offline engine.
2. **Numbers, not claims**: every quality assertion (blind-solve pass rate, bundle size, offline readiness) is measured and displayed, not asserted.
3. Keep my existing **NameLab** feature (name-research dashboard) working, untouched, in its own tab.
4. Append-only integration: new Prisma models/fields added, never replace; existing `/api/oqylab/*` routes keep their contracts; new fields are optional.

---

## 1. What already exists (v1, live and passing acceptance) — keep ALL of it

Tabs: **Чтение** (PISA trainer: 3 skills `locate/interpret/evaluate`, 3 question kinds `choice/evidence/open`, hint ladder with score decay 1/0.75/0.5/0.25/0, Elo/1PL-IRT engine `P=1/(1+e^(−1.3(θ−level)))`, `θ←clamp(1..6, θ+0.55(score−P))`, weakest-skill text recommendation, TTS read-aloud kk/ru, bilingual sentence-aligned texts, outbox offline sync, QR progress share `OL1.`), **Клубы** (book clubs + reading diary + streak), **Квизы** (AI quiz generator 3–10 questions, runner, attempts), **ИИ-репетитор** (Socratic tutor), **Для учителя** (KPI, per-skill averages, 5-week trend, hardest questions, roster, AI weekly insights with fallback, AI Studio 4-question pack generator with server-side validation, add-by-QR decode), **NameLab**, **Установка** (PWA install guide). APIs `/api/oqylab/*` per the v1 contract; LLM personas for coach/generator/tutor/insights with JSON-only output and deterministic fallbacks.

---

## 2. New intelligence — the 10 extracted GitHub repos (I unzipped, ran and browser-verified them locally)

1. **sauat-main** (Node/Vercel, "tech-jacket"): the deployed Sauat's own source — notebook design (Unbounded + Golos fonts, marker sweep with `box-decoration-break: clone`, 2px ink borders + `6px 6px 0 #ffe14d` offset button shadows), BarcodeDetector QR scan @300ms polling, deterministic LCG demo seeding `rng(2026)` over 22 students × 4 weeks, teacher cabinet with assignments (pack → auto-assignment with +5-day due), print + CSV (BOM) reports, invite tab (class code + QR + join link), AI Studio with hallucination filter (drops evidence ids that don't map to real sentences).
2. **sauat-hackathon-2026 (SAUAT_APP_DEMO + SAUAT_FRIEND_CODEX)**: dual-channel grading — the answer AND the exact **evidence set** must both be right (`acceptedEvidenceSets`, set-equality), giving 4-way targeted feedback; **new skill "check" = verify an AI statement** ("ЖИ/ИИ утверждает: …" — student judges whether the AI claim contradicts the text); PRE/POST parallel-form diagnostics with an honest caution that this does not prove learning; a full content-factory governance repo: DRAFT→NEEDS_HUMAN_REVIEW→APPROVED statuses, validator (evidence ids exist, exactly 3 hints, exactly 1 correct option, **answer-position balance across tasks A/B/C/D equal**), SHA-256 pinning of deliverables, FACT_CHECK tables with URLs + line numbers, print worksheets (student/teacher/compendia), 8-week pilot protocol with consent text, per-second pitch video montage table, honest-framing rules ("+10 p.п. — hypothesis, not a result").
3. **jolserik** (Case 2 repo — steal its engineering): service-worker **cache version = hash of all precached files** with a check script that fails if stale; a **dedicated Cache Storage bucket for content packs that survives shell updates**; network-first with a **3-second timeout race** ("in the mountains a request can hang" → in our case: village internet); QR outbox wire format with base36 deltas; JS↔Python **parity test harness** (24 parameter combos, hash-compared); a complete `submission/` factory that **generates slides + pitch video from a config file**; decision log with honest "why no server" entries.
4. **taza-tynys** (Case 1 repo — steal its honesty): a dedicated **«Честность/Honesty» tab** that shows where its own model loses; **archived real-data demo mode** (`?demo=winter` replays a real smog episode so the demo can't depend on today's weather → for us: `?demo=offline` replays a scripted session so the demo can't depend on the network); **pre-paint no-flash theme script**; fact cards with inline source labels everywhere; **Playwright screenshots of the production app injected into the slides** (pitch assets generated from the real product, not mocked).
5. **izden** (Case 3 — the strongest direct competitor): the full **evidence-first state machine** (phases `evidence → answer → retry → prove → done`), **2×2 diagnosis** (understood / guessed / found_wrong / not_found) with a forced **"prove it" re-tap** phase; **BKT with two observations per question** (answer × evidence; correct answer without evidence moves p only 0.30→0.38 vs 0.62 with evidence); wrong answer → **no reveal, option disabled, trap explanation, hint step auto-opened**; evidence highlight only on explicit request and flags the task **"with help"**; **only the first attempt feeds the model**; **resumable session** (reload resumes mid-question, never double-counts); "why this text?" transparency panel; **task passport** dialog (generation round, blind-solve score, editor issues, proofread status); **6-trap taxonomy** (`word_match, near_detail, outside_knowledge, overgeneralize, opposite, misread_table`) with per-distractor `why` texts and **trap cards** (title, cause, timed 10-min lesson plan, one-line student tip); **deterministic option shuffle** (FNV-1a(`unitId/qid`) → mulberry32 → Fisher–Yates) so app, paper sheet and AI-solver see the same order; **length-cue audit** (test-wise strategies must find the key ≤35% or the bank fails); **blind-solve validation** (an LLM solves every unit without the key; 165/165 match required); **500-synthetic-student BKT simulation** published with MAE numbers; teacher: **live camera QR scanner + photo-file decode + manual short-code entry** (Crockford base32, no I/L/O/0/1, 75 data bits + **Luhn mod 32 check symbol** catching all single typos and adjacent swaps), class heat table `<40/<70/≥70`, per-student top trap, "guessed" column, **class trap ranking (falls/exposure)**, **"what to do tomorrow" card with a 1+3+3+3-min lesson plan and printable mini-sheet built from the unit with most distractors of that trap**; paper mode with **answer-position rebalance in blocks of 4**; AI helper with **leak guard** (a reply containing the correct option text or ≥half of its unique ≥5-char words is replaced by a bank hint), canned chips, free-model chain with graceful "from the bank" tagging, CJK-strip for stray glyphs; honest privacy (QR carries only initials+tag).
6. **study.gg / ikami1121** (Case 3 — the second strong competitor): **3-step question machine: (1) Із trace → (2) Жауап answer → (3) Себеп reason** with **5 outcomes and trace points** (full 3 / almost 2 / partial_guess 1 / evidence_only 1 / wrong 0, each hint −1); **anti-lazy-evidence guard** (marking > maxGroup+2 units → the attempt is voided with a pedagogical sheet: "if you mark everything, the evidence is not visible"); **typed numeric answers** with tolerance + `commonWrong` per-value feedback; "Әзірге емес" (not now) defer button; **"ДӘЛЕЛДЕНДІ" stamp animation**; **anonymous identity**: auto-generated code `Бүркіт-7K2Q` (12 Kazakh animal names × 5 chars from a typo-safe 31-char alphabet); streak over distinct calendar days; diagnostic before/after with **"Бұрын → қазір" growth view**; class join by code `ABC-123`, **teacherKey device-restore**, **chunked 200-record sync** with auto-sync after each answer and honest offline toasts; teacher: **probabilistic demo class** (12 students, per-student ability ~N(0,1.1), per-skill offsets, per-task p = sigmoid(ability+offset−(difficulty−2)), 20% skipped, 15% hints → a realistic heat map), class map with a separate **"guessed without trace" dimension**, rule-based conclusion + **AI report that receives only aggregate percentages — no codes, no answers of children**; AI generator with **editable draft, Valibot schema validation with 2 auto-retries, full error taxonomy** (`AI_NOT_CONFIGURED, UNSAFE_CONTENT, PACK_INVALID, TOO_MANY_PACKS(30), RATE_LIMITED, AI_TIMEOUT, NO_SOURCE, TEXT_TOO_LONG`), publish-to-class; printable packs; **pitch deck built INTO the app** (`/pitch` slide 5–6 embed the live app via iframe + `postMessage` tour mode — remote-controlled spotlight over the real product, static screenshot fallback, `?all=1` print view, keyboard/wheel/touch nav); **build-time size budget with the measured number displayed on the landing** (68.6 KB gzip); Workbox `offlineReady` badge derived from the real SW state; fonts Golos Text + Literata 800 + **Caveat handwritten annotations** + JetBrains Mono.
7. **orleu-hack-2026 "Oqy"** (Case 3, big React): Elo start 1200/K=32 with **hint penalty** `S=score×(1−0.2×hints)`; **confidence slider 1–3 before answering + "confidently wrong" detector** (teacher page lists students × tasks where confidence=3 & score=0 — misconceptions to address first); **Socratic AI hints with a server-side leak filter** (regex for "вариант/ответ №N", stem-share ≥0.7 vs other options, computed numbers absent from text → static fallback) and **prompt-injection defense** (student answer wrapped as data, never instructions); **photo of a textbook page → 3–6 PISA tasks** via Vision with `readable:false` honesty; **Telegram bot** (daily task, parent weekly report with plain-text fallback that always works); QR transport **≤800 bytes per code, pako-deflated, CRC32, auto-split into parts, screen auto-cycles parts every 1.5s with Screen Wake Lock**; assignment QR `OQA|…`; teacher analytics `tomorrowGroups` (weakest-skill groups + 3 recommended tasks sorted not-done/easier-first), task verdicts (hard/guess/ok/easy), **CSV export with BOM + `;` delimiter for Russian Excel + formula-injection guard** (leading `=+-@` gets `'` prefix); Dexie offline; a11y contrast ≥4.5:1, touch targets ≥44px, reduced-motion kill-switch; separate marketing landing.
8. **orleu-water-audit** (Case 1 — steal the methodology): **blind-trial discipline** (ground truth stored server-side, forecast must be saved before reveal, no overwrites) and **refusal-on-bad-data** (invalid input windows → `status="invalid"` with a reason, never a false conclusion); every computed row shows **its exact formula as an audit trail**.
9. **tetratech QazaqTrip** (Case 2): clean keyless stack; OSM/Overpass with localStorage cache + 24h TTL + 15-min retry throttle (a genuinely smart weak-connectivity pattern); route difficulty heuristic bands. (For us: cache-with-throttle pattern for the online-only bits.)
10. **adiadffrvvcv "Oqy local-LLM"** (Case 3): **local Ollama generation** (no cloud, no keys — "AI works in the village"); **Zod `LessonSchema` with `superRefine` full referential integrity** (unique sentence/task/option ids, correctOptionId ∈ options, every evidence id exists) shared verbatim by server and browser; **evidence-set checking with a verdict per try** (correct/missing/extra/wrong) and specific bilingual retry messages ("Ответ верный, но доказательства не хватает…"); **quality rules** (match/infer tasks require ≥2 distinct sentences per evidence set — an auto-checkable proxy for "really requires synthesis"); **3-tier generation failure model** (`structure` → don't show draft; `references` → editable with error list; `quality` → highlighted issues, save blocked until fixed); generation **cancelled server-side when the browser disconnects**; **import without data loss** (same id + identical content → "nothing changed"; same id + changed content → stored as `-v2`, progress intact, one Dexie transaction); **offline honesty badge only when the SW is active AND the shell files are actually in CacheStorage** (60×1s polling); `version.json` build stamp excluded from the SW cache so hosting is verifiable.

**Gaps nobody in the field covers (my winning axes):** no competitor has TTS/read-aloud + evidence mechanics together; nobody combines BKT/IRT adaptivity + evidence-first machine + teacher-side infinite content generator + measured offline + in-app pitch with a scripted live demo. I take all five.

---

## 3. THE UPGRADE — 13 workstreams (all in my stack, all appended to v1)

### W1. Question machine v2 — the 3-step evidence-first engine (tabs: Чтение)
Rebuild the question runner as a **phase machine**: `trace (Із/Дәлел) → answer (Жауап) → reason (Себеп) → [prove-it loop] → done`.
- **Phase 1 — Дәлел:** tap evidence units (sentences have `sid`s as today; extend blocks to **tables (rows/cells get ids `b2:r3`), lists, chart bars**) so evidence works on non-prose formats. Multi-tap replaces the selection. Escape hatch button **«Не нашёл / Таба алмадым»** — answering without evidence is allowed but recorded as its own outcome. **Anti-lazy guard:** if the student marks > maxGroupSize+2 units, the attempt is voided with a pedagogical sheet: «Если выделить всё — доказательства не видно. Убери лишнее. Эта попытка не засчитывается.» (doesn't count for θ, no penalty).
- **Phase 2 — Жауап:** existing kinds (choice, evidence, open) + new kind **numeric** (typed number with tolerance, comma/minus normalization, `commonWrong` list with per-value feedback for math tasks). **Confidence slider 1–3** ("догадываюсь / думаю / уверен") before checking — feeds the confidently-wrong analytics (W5).
- **Phase 3 — Себеп (new for every MCQ):** choose *why* — each option carries `feedback`; correct reason completes the proof. «Әзірге емес» defer button skips the reason step but caps the outcome at `almost`.
- **First check → 2×2 diagnosis with 4-way targeted feedback:** `understood` (answer ✓ + evidence set ✓) → reason phase; `guessed` (answer ✓, evidence ✗) → **forced prove-it phase**: «Вариант верный. Теперь найди точный фрагмент» → re-tap until the set matches → «Теперь доказано!»; `found_wrong` (evidence ✓, answer ✗) → trap explanation + hint step 1 auto-opened, retry allowed, wrong option **disabled** (no reveal); `not_found` (both ✗) → step-hint first.
- **Evidence grading = exact set match against `acceptedEvidenceSets`** (array of valid sets), with per-try verdicts `correct|missing|extra|wrong` and specific bilingual messages («Фрагмент выбран верно. Перечитай вопрос», «Доказательств не хватает: нужно ещё одно предложение», «Лишнее: убери выделенное»). Green/red highlights applied separately to option and segments. **5 outcomes with trace points:** `full` 3 (evidence+answer+reason) / `almost` 2 (reason ✗ or deferred) / `partial_guess` 1 (answer ✓ but trace never proven — a FIRST-CLASS outcome, surfaced everywhere) / `evidence_only` 1 / `wrong` 0. Each hint costs −1 point (floor 0). Hint ladder keeps the v1 4-step strategy→paragraph→evidence-highlight→reveal decay; evidence-highlight on request marks the task **«с помощью / көмекпен»**.
- **Session resumability:** the in-progress question record (phase, evidence selection, hints, wrong options) persists in the store; reload resumes mid-question; **only the first graded attempt feeds θ**.
- **Open answers:** keep AI coach (server, z-ai) + offline stem-rubric fallback. New question kind **`check` (AI-statement verification — the AI-literacy killer):** prompt shows «ЖИ/ИИ утверждает: …» and the student must judge whether the AI's claim is supported/contradicted by the text (locate the contradicting evidence). Seed PRE/POST variants so one is false and one true — kids can't pattern-match "AI is always wrong".
- Result screen: per-skill deltas, diagnosis profile chips (5 outcomes with bars), personal trap top-list, QR share, «ДӘЛЕЛДЕНДІ» stamp on `full`.

### W2. Skill model v2 — evidence-aware IRT (keep the v1 formula, upgrade the update)
Keep θ∈[1,6] per PISA skill with `P=1/(1+e^(−1.3(θ−level)))`. New update rule: `θ ← clamp(1,6, θ + 0.55·effScore·P·gate)` where `effScore` = outcomeBase × hintDecay (v1 table), outcomeBase = {full:1, almost:0.7, partial_guess:0.3, evidence_only:0.3, wrong:0}, and the **evidence gate** = 1 when the evidence set was proven, **0.25 when the answer was right but never proven** (calibrated on Izden's BKT numbers: answer-only moves p 0.30→0.38 vs 0.62 with evidence). Reference BKT params (documented in a `research/MODEL.md` provenance note): `p_init .3, p_learn .12, slip [.03,.031,.078], guess [.45,.412,.273], evidence_miss .15, evidence_guess .64, mastery .85`. Next-text selection: keep weakest-skill targeting; add "why this text?" transparency panel («навык X самый слабый (p%), в этом тексте N вопросов на него; M вопросов пропущены как освоенные»). **Simulation harness:** a script that runs 500 synthetic students × 4 policies (adaptive+evidence / adaptive-answer-only / fixed / random) through the real engine and publishes MAE-after-40-questions + mastered-share numbers to the Honesty tab (Izden: MAE 0.035 vs 0.074 — I must match or beat this rigor).

### W3. Content bank v2 — traps, formats, anti-guessing QA, passports
- Extend the PisaText pack JSON: blocks gain **table/list/chart types with stable ids** (`{blocks:[{id:"b2", type:"table", title:{kk,ru}, columns:[…], rows:[[{id:"b2r1", text:{kk,ru}}…]]…}]}`); questions gain `acceptedEvidenceSets:[[sid…]]`, `trap` per distractor with `why:{kk,ru}`, `reason:{options:[{id,text,feedback}], correct}`, numeric tasks `{type:"number", value, tolerance, commonWrong:[{value,feedback}]}`, `check`-kind framing text.
- **Trap taxonomy** (6): `word_match, near_detail, outside_knowledge, overgeneralize, opposite, misread_table`. Every distractor is tagged; every distractor carries a one-line `why` (shown when picked).
- **Trap cards** (`data/trap-cards.json`, kk+ru): title, why it happens, timed **10-minute lesson plan (1+3+3+3 min)**, one-line student tip — the bridge from analytics to action.
- **Bank QA (publish gate, enforced in AI Studio and seed script):** (1) **deterministic option shuffle** — options rendered in the order from `FNV-1a(unitId+"/"+qid)` → mulberry32 → Fisher–Yates, so app, paper sheet and blind solver see the same order; (2) **answer-position balance** — across each pack of 12 tasks each option letter appears exactly 4 times (the validator flags an all-A pattern); (3) **length-cue audit** — test-wise strategies (longest/second-longest/shortest/nearest-mean) must find the key ≤35%, checked by script; (4) **blind-solve validation** — server sends the questions WITHOUT the key to the LLM (shuffled, no correct flags); it must agree 100% before the pack becomes visible; mismatches block publish with a per-question diff; (5) **evidence-id existence + ≥2 options + exactly 3 hints + exactly 1 correct** checks (v1 had some; now all, plus referential integrity via a shared zod schema like adiadffrvvcv's `superRefine`).
- **Task passport** per text (visible in UI): generation round, blind-solve score, editor issues fixed (critical/major/minor), deep-proofread status, «needs native-speaker proofread» flag, source URLs + accessedAt — "visible AI" transparency.
- Content: keep the 6 v1 bilingual packs; add ≥4 packs with **tables/lists/charts** (bus timetable v2 with rows as evidence units, electricity bill, clinic schedule, canteen menu, saiga table) and ≥2 **`check`-kind** packs; keep Kazakhstan-theming (Aral, Baikonur, Golden Man, saiga). Target ≥12 texts, 15/18 rural-context framing, kk-first.

### W4. Diagnostics — PRE/POST with growth view
Two isomorphic diagnostic packs (`diagnostic:"before"/"after"`), parallel forms (same facts, changed keys/positions), 3 tasks each; **no hints, no reveal, no explanations during diagnostic**; skippable («Пропустить»). After the library, «Қайта тексеру» → **«Бұрын → қазір / Было → стало» growth view** with per-skill deltas and the honest caution: «Сравнение двух форм на одном устройстве — не доказательство эффекта обучения» (wording from the sauat-hack repo). Diagnostic results display on the student progress screen and the teacher roster (pre/post/delta tiles).

### W5. Teacher command center v2 (tab: Для учителя)
Add to the existing KPI/trend/roster: **class heat map** students × 3 skills with cells `none / <50 / <75 / ≥75` + a separate highlighted **«угадал без доказательства» (guessed-without-trace) column**; **confidently-wrong list** (confidence=3 & score=0, per task, top of the page: «Заблуждения: исправить в первую очередь»); **tomorrow groups** (students with skill level ≤2 grouped by weakest skill, each group with 3 recommended tasks sorted not-done/easier-first); **trap ranking** (falls/exposure per trap with the exposure carried in the QR); **«Что делать завтра» card**: the top trap's 10-min lesson plan + a **printable mini-sheet** built from the unit with the most distractors of that trap; demo class button — **probabilistic generator** (12 fictional students, ability ~N(0,1.1), per-skill offsets, p=sigmoid(ability+offset−(difficulty−2)), 20% skipped, 15% hints, timestamps spread over days, flagged «демо»); **CSV export** with BOM + `;` + formula-injection guard; print report; invite tab (class code + QR + join link; **teacherKey shown once, stored only in the teacher's browser, never in URLs — the fix for sauat-main's querystring leak**); add-by-QR v2 + **add-by-short-code** manual entry (W8). Weekly AI insights: keep, plus a **rule-based conclusion that always renders** (threshold rules with «мало данных: нужно ≥3 ответа на навык»).

### W6. AI v2 — leak-proof Socratic layer (server-side, z-ai-web-dev-sdk only)
- **Hint endpoint `POST /api/oqylab/hint`** `{questionId, phase, lang, studentAnswer?}` → `{hint}`: 3-level Socratic hints that never reveal; **server-side leak guard** on every generated hint: reject if it contains the correct option text (or ≥half of its unique ≥5-char/numeric words), references «вариант/№N», has stem-share ≥0.7 with any other option, or contains computed numbers absent from the text → replace with the static bank hint; **prompt-injection defense**: the student's answer is wrapped as quoted data, never as instructions; 5s timeout, ≤500 chars.
- **Tutor v2:** same leak guard **per phase** (retry: never name the answer; prove: point to the column/paragraph; done: may explain fully); CJK/Hangul strip for stray glyphs in kk/ru replies; canned chips («Я не понял вопрос», «Где в тексте искать?», «Почему мой ответ неверный?»); fallback replies tagged «из банка»; 6-turn cap; graceful offline message (v1 has it).
- **Generator v2 (AI Studio):** topic OR paste text (≤4000 chars, char counter) OR `.txt` upload; **editable draft** (questions, options, hints, evidence sets editable by clicking sentences; multi-set tabs «Набор 1/2…»); **zod schema validation with up to 2 auto-retries**; **3-tier failure model** (structure → don't show draft, keep previous; references → editable with error list; quality → issues highlighted, save blocked until fixed — quality rules: every evidence set of interpret tasks has ≥2 distinct sentences, exactly 1 correct option, no outside-text facts in correct options, distractors must contradict the text); **error taxonomy surfaced in UI** (`AI_NOT_CONFIGURED, UNSAFE_CONTENT, PACK_INVALID, TOO_MANY_PACKS(30), RATE_LIMITED, AI_TIMEOUT, NO_SOURCE, TEXT_TOO_LONG`); publish-to-class with the badge **«ИИ сгенерировал · учитель проверил»**; generation **cancelled server-side when the browser disconnects** (abort signal); elapsed-time display + real Cancel button.
- **Blind solver `POST /api/oqylab/blind-solve`** `{pack}` → `{solved, match, mismatches:[…]}` — the W3 publish gate.
- **Report endpoint `POST /api/oqylab/report`** `{lang, skills:{n,pct,guessedPct}, students}` — **only aggregates, no codes, no answers of children** (study.gg's privacy rule).
- **Photo-tasks (stretch, VLM):** `POST /api/oqylab/photo-tasks` photo of a textbook page → 3–6 tasks; return `readable:false` when unreadable (never hallucinate); drafts land in the editable generator UI.
- All AI: timeout + zod schema validation + deterministic fallback + mock mode. **No student names/PII ever leave the browser to the LLM.**

### W7. Offline & PWA v2 — measured, provable
- SW cache name = **hash of the precached shell files** (`scripts/bump-sw.ts` writes it; `scripts/check-sw.ts` fails lint/build if stale); **dedicated `oqylab-packs-v1` Cache Storage bucket** for text packs that survives shell updates; **never cache `/api/*`**; `sw.js` served with `Cache-Control: no-cache` via `next.config.ts` headers; network-first with a **3-second timeout race** for the pack index, cache-first for the rest; skipWaiting + clientsClaim.
- **Offline-ready badge only when it's true:** SW controller active AND `index.html` + all critical assets verified present in CacheStorage (poll 60×1s) → «Готов к офлайну» + custom event; otherwise «Не готов» (adiadffrvvcv's honesty badge).
- **`version.json` build stamp** (git SHA) excluded from the SW cache so hosting is verifiable.
- **Measured size budget:** a script records the app's gzipped weight into `data/size.json` at build; the landing hero and the pitch deck **display the measured number** («вес приложения: N КБ (gzip), измерено при сборке») — study.gg's credibility trick.
- Airplane-mode demo block in the Установка tab (open once → airplane mode → refresh) + **`?demo=offline` archived-session replay** so the live demo can't depend on the network (taza's `?demo=winter` pattern): a scripted full session (wrong answer → trap card → hint → prove-it → stamp) that plays against the cached pack.
- Vercel-friendly `vercel.json`-equivalent headers in `next.config.ts` (`Service-Worker-Allowed: /` not needed since same-origin paths; manifest MIME; API maxDuration).

### W8. QR & short codes v2 — zero-network class transfer
- Keep `OL1.` progress QR. Add **multipart QR export** when the payload (attempts) exceeds **800 bytes**: JSON → **pako deflate** → base64url, wire format `OL2|part/total|<b64>|crc32`; the student's screen **auto-cycles parts every 1.5 s** with **Screen Wake Lock** during display; each part independently decodable for error messaging. Teacher scans with **BarcodeDetector polling @300ms**, falling back to **jsQR photo-file decode** (vendored, no CDN) and **paste-the-code**.
- **Short code for manual entry: 16 chars, Crockford-ish base32 alphabet (no I,L,O,U,0,1), 75 data bits + Luhn mod 32 check symbol** catching all single typos and adjacent transpositions; rejects all-zero codes; carries initials+2-char tag, grade, θ×3, exposure×3, trap falls×6, diagnosis×4, units, date, checksum — never the full name. Teacher entry UI with name field + validation + error messages per checksum failure.
- Class join: **code `ABC-123`** (auto-formatted, validated); attempts sync in **200-record chunks, idempotent** (v1 outbox preserved), auto-sync after each graded answer when online, manual «Отправить сейчас», status «синхронизировано HH:MM» / «не отправлено»; honest offline toasts.

### W9. Identity & privacy v2
Keep frictionless name+grade+lang onboarding. Add the **anonymous display code**: auto-generated «Бүркіт-7K2Q» — 12 Kazakh animal names (Бүркіт, Қасқыр, Түлкі, Аю, Ирбис, Ақбөкен, Құлан, Сілеусін, Қарға, Аққу, Қараторғай, Сасықкүзен) × 5 chars from the typo-safe 31-char alphabet via `crypto.getRandomValues`; shown as «это твой код — имя не нужно»; used on QR/short codes and the roster. **Profile change wipes progress** (a new student on a shared phone never inherits or leaks the previous one's data). AI never receives names (v1 rule, restated). LocalStorage wrapper with in-memory fallback + migration when storage is blocked (Izden's pattern).

### W10. Class sync & demo class
`ClassRoom` model + class codes (W5 invite tab); **`teacherKey` restore flow** (re-add a class from another device with the key — the manual QR-less restore story); publish packs to a class (≤30); student `GET /api/oqylab/packs?class=`; **guest→class progress migration** on join (v1 outbox keys remain). Demo class per W5. All sync responses stay `{ok:true,data}|{ok:false,error}`.

### W11. Paper mode — the low-tech twin
From any pack: «Печатный лист» — student sheet with **numbered sentences/rows**, answer blank **«буква + номер предложения-доказательства»**, class/date/name blanks, the 3-step instruction, and a separate **teacher key page**; correct answers **rebalanced across A–D in shuffled blocks of 4** so the key matches the sheet's own order; print CSS (`.no-print`); paper variant of `check` tasks included. (Izden + study.gg both ship this — it reads as Ministry-order-282 realism.)

### W12. Pitch tab — the in-app 10-slide deck with a scripted live demo (tab: Питч)
A new tab renders a **1920×1080-canvas deck scaled to viewport** (not a separate route — a tab in the shell, per my one-route constraint): slide counter, footer brand, keyboard (←/→/Home/End/F), wheel (25px threshold, 700ms debounce), touch nav, fullscreen button, `#N` deep links within tab state.
- **Slides:** (1) title + slogan + QR to the deployment + ДӘЛЕЛДЕНДІ stamp; (2) problem — 5 fact cards with inline source labels (36% reading L2 PISA-2025, 44% math, 18–37-point rural/urban gap, 504 schools <16 Мбит/с, 67% школ сельские / 51% малокомплектные); (3) why unsolved — mock «обычный тест» card with a Caveat handwritten «а почему? угадал?» + honest gap table of alternatives; (4) solution — the 3-step machine, 5-outcome points table, hint economy; (5) **LIVE student demo** — the deck drives the **real trainer components** through a scripted tour (phases text→pick→wrong→hint→prove→stamp) using component state (no iframe needed — same app); `tour-hl` spotlight class + `scrollIntoView` on the active element; (6) **LIVE teacher demo** — demo class heat map + trap card + «что делать завтра»; (7) offline proof — the **measured** app weight from `size.json`, live offline-ready badge (real SW state), airplane checklist; (8) tech & safety — architecture diagram (PWA ⇄ Next API ⇄ Prisma SQLite + z-ai SDK, dashed boxes for optional VLM/bot), safety ticks (no names to AI; schema+2 retries; teacher approval before publish; leak guards); (9) evidence — blind-solve N/N, length-cue ≤35%, 500-sim MAE, PRE/POST pilot protocol with consent text; (10) team + **AI-tools declaration per hackathon п.6.3** (research/plan/design/code: Claude-type assistant; content: AI generates, teacher approves) + repo link + QR.
- `?static=1`-style fallback: screenshots of the demo states (captured via Playwright from the real app — taza's shots.py pattern) replace the live tour if anything breaks; an all-slides scroll view for PDF/print. **Per-second 3-min video script table** stored in `research/PITCH.md` + a pre-written `DEFENSE.md` with **20 anticipated jury Q&As and honest answers** (Izden's format), and a pre-filled submission `DESCRIPTION.md` (1400 chars).

### W13. Honesty, passports & evals — the jury-credibility layer
- **«Честность» section (in Питч slide 9 + a small card in Для учителя):** where the product's own numbers are weak (e.g., no real-school pilot yet → the PRE/POST is instrumentation, not proof), what's simulated (demo class), what's deterministic vs AI.
- Task passports (W3) visible per text; **«About AI» disclosure card**: «На телефоне нет генерирующего ИИ — это детерминированный IRT-движок; ИИ работает до урока и у учителя» (Izden's wording pattern).
- Eval numbers displayed and **recomputable by scripts** (blind-solve, length-cue, simulation, size) — publish the scripts' output in `research/EVALS.md`.

---

## 4. DESIGN CHANGES — the award-winning visual upgrade

**Concept: «школьная тетрадь + маркер» (warm paper, teal-green ink, marker yellow) — the aesthetic every top competitor converged on, executed better.**

- **Tokens:** paper `#f7f2e8`, card `#fffdf8`, ink `#1d2a29`, deep teal `#16524d` (secondary), **primary stays green `#15803d` family**, marker-yellow evidence highlight `#f6cf6a`, coral errors `#c4512f`, success `#2f7a4b`, stamp red `#c23b22`, amber accent `#b45309`. Skill colors (NO blue/indigo): locate `#0f766e` (teal), interpret `#b45309` (amber), evaluate `#a1307a` (plum). Radius 14px; borders 2px ink on interactive elements.
- **Typography (self-hosted subsets via next/font/local, cyrillic + cyrillic-ext):** **Golos Text** (UI), **Literata 800** (reading serif for task texts — `text-read` utility 18px/1.7), **Caveat** (handwritten annotations: rotated −4°, ink-blue, e.g. «міне, із!», «неге?», «дәлелде!»), **JetBrains Mono** (codes, numbers, θ values).
- **Signature interactions:** (1) **marker sweep** evidence highlight — `background-image: linear-gradient(marker)` animated `sweep` keyframes with **`box-decoration-break: clone`** (multi-line highlight); (2) **«ДӘЛЕЛДЕНДІ» stamp** — red `#c23b22`, rotated −12°, 2px dashed border, scale-in 0.6→1.15→1 + tiny shake, print-visible; (3) floating «+3» trace points; (4) skill bars animate with up/down flash; (5) question panel sticky bottom (max 56vh) with `rise` 0.3s; (6) primary buttons: 2px ink border + **`3px 3px 0 ink` hard offset shadow**, active translates 2px (paper-cutout feel); (7) ruled-paper background (28px gradient lines) + red margin line on text panels; grid-paper hero.
- **Dark mode:** full token set (dark paper `#12100c`, ink `#e9e4d8`, marker `#d4b24a`), **pre-paint no-flash inline script** in layout, theme cycle auto→light→dark with `theme-color` meta swap (taza's pattern), reading panel stays light in print.
- **A11y & motion:** contrast ≥4.5:1 both themes; touch targets ≥44px; focus-visible amber ring; `prefers-reduced-motion` kill-switch on all animations; evidence units are `role="button"` + keyboard-toggleable (Enter/Space), tab order through sentences; offline pill with `aria-live`; sr-only labels on icon buttons.
- **Responsive:** mobile-first from 360px; bottom nav on mobile, tabs scroll horizontally; long lists `max-h-96 overflow-y-auto` with styled scrollbar (OqyScrollStyle).
- **Print stylesheet:** `.no-print`, paper-mode sheets + teacher key (W11), pitch all-slides view.

---

## 5. Data model v2 (Prisma, SQLite — APPEND only)

```prisma
model Attempt {
  id        String   @id            // client-generated (v1)
  studentId String
  textId    String
  questionId String
  skill     String
  level     Int
  score     Float    // v1: 0..1 effScore feeding θ
  hints     Int
  answer    String?
  ts        BigInt
  // v2 additions (all optional, default-safe):
  outcome   String?  // full | almost | partial_guess | evidence_only | wrong
  evidenceOk Int?     // 0 none | 1 partial/extra | 2 exact set
  reasonOk  Boolean?
  confidence Int?    // 1..3
  firstTry  Boolean  @default(true)
  withHelp  Boolean  @default(false)
  diagnostic String? // "before" | "after" | null
  @@index([studentId, ts])
}
model PisaText {
  id String @id
  data String // JSON pack v2 schema (W3)
  custom Boolean @default(false)
  diagnostic String? // "before" | "after"
  passport String?   // JSON provenance: {round, blindSolve, issues, proofread, sources[]}
  createdAt DateTime @default(now())
}
model ClassRoom {
  id String @id @default(cuid())
  code String @unique // "ABC-123"
  name String
  teacherKeyHash String
  createdAt DateTime @default(now())
}
model ClassPack {
  id String @id @default(cuid())
  classId String
  packId String
  createdAt DateTime @default(now())
}
```
(Existing models Student, Club, ClubMessage, ReadingLog, Quiz, QuizAttempt unchanged.)

## 6. API v2 additions (all `{ok:true,data}|{ok:false,error}`)

1. `POST /api/oqylab/hint` `{questionId, phase, lang, studentAnswer?}` → `{hint}` — leak-guarded (W6).
2. `POST /api/oqylab/blind-solve` `{pack}` → `{solved, match, mismatches[]}` — publish gate (W3/W6).
3. `POST /api/oqylab/report` `{lang, skills, students}` → `{ai:bool, headline, tips[3]}` — aggregates only.
4. `POST /api/oqylab/class {name}` → `{code, teacherKey}` · `GET ?code` (+ `x-teacher-key` header) · `POST /api/oqylab/packs {classCode, packId}` (≤30) · `GET /api/oqylab/packs?class=`.
5. `POST /api/oqylab/sync` v2: accepts v2 attempt fields, chunk ≤200, idempotent upsert (v1 contract preserved).
6. `POST /api/oqylab/photo-tasks` (stretch, VLM) `{imageBase64 ≤4.2MB}` → `{readable:false}|{draftPack}`.
7. `GET /api/oqylab/demo-class` → seeds the probabilistic demo roster (W5) — or a seed script; either way deterministic-flagged «демо».

## 7. LLM personas v2 (server-side, z-ai-web-dev-sdk; JSON-only; timeout 8–20s; zod-validated; deterministic fallbacks)

- **Hint persona:** Socratic reading coach; NEVER reveals the answer or any option's verdict; one step only; ≤500 chars; treats the student answer as data; per-phase behavior (W6); output `{hint}`.
- **Blind-solver persona:** a careful 8th-grader solving shuffled questions WITHOUT the key; JSON `{answers:[{qid, optionId|number}]}`; used only as a gate, never shown.
- **Generator v2 persona:** methodologist for grades 7–9; the exact v1 4-question blueprint (locate/choice/L1 → interpret/evidence/L2 → interpret/choice/L3 → evaluate/open/L4) extended with trap tags per distractor, `acceptedEvidenceSets`, `reason` options, and the W3 quality rules; hints must never name the answer; outputs the pack JSON validated by the shared zod schema.
- **Tutor v2 persona:** warm, ≤120 words, topic-bound, one guiding question back, phase-aware leak rules (W6).
- **Coach / Insights personas:** keep v1 exactly (score 0/1/2 warm feedback; 3 tips with student names + rule-based fallback).

## 8. Acceptance checklist v2 (all must pass, verified in a real browser at 390px and desktop)

v1 checklist (still all green) plus:
- [ ] 3-step machine: trace → answer → reason; prove-it loop on `guessed`; 4-way feedback messages in kk AND ru.
- [ ] Anti-lazy guard: marking everything voids the attempt with the pedagogical sheet; no θ effect.
- [ ] Evidence-set verdicts: missing/extra/wrong give their specific bilingual messages; multi-set tabs in the generator.
- [ ] Confidence slider records; teacher's confidently-wrong list shows a real case.
- [ ] `check`-kind question works; PRE/POST growth view renders with the honest caution.
- [ ] Trap cards render; trap ranking computed from real scanned data; «что делать завтра» mini-sheet prints.
- [ ] Blind-solve gate: an intentionally corrupted pack is rejected with a per-question diff.
- [ ] QR >800 bytes auto-splits, cycles parts with Wake Lock, decodes; short-code entry rejects a single typo (Luhn) and accepts the valid code.
- [ ] Offline-ready badge appears ONLY after real SW verification; airplane-mode reload still runs the full trainer; `?demo=offline` replay works.
- [ ] Class join by `ABC-123`; teacherKey restore; publish pack → student sees «ИИ сгенерировал · учитель проверил»; chunked sync idempotent.
- [ ] Paper mode: student sheet + teacher key print; answer-position balance per block of 4.
- [ ] Demo class button produces a realistic heat map with the guessed-dimension.
- [ ] Питч tab: 10 slides, keyboard nav, scripted live demo drives the real components, static screenshot fallback, measured size displayed from `size.json`.
- [ ] Dark mode with no-flash pre-paint; reduced-motion respected; stamp + marker-sweep + hard-shadow buttons render.
- [ ] CSV opens correctly in Russian Excel (BOM, `;`, injection-guarded).
- [ ] Lint clean; no console errors; NameLab untouched and green.

## 9. Integration rules & build order

- Everything new goes into the existing namespaces: `/api/oqylab/*` routes, `src/lib/oqylab/*`, `src/components/oqylab/*`; Prisma additions are append-only; one shared `packSchema` zod module used by routes, seed script and client.
- Mini-service (optional, only if time remains): a Telegram bot on its own port in `mini-services/` (daily task, parent weekly report with a plain-text fallback) — never required by the demo.
- Build order: (1) schema + seed v2 + pack schema; (2) question machine v2 + model v2 (client); (3) teacher center v2 + demo class; (4) AI v2 (hint guard, blind solver, generator v2, report); (5) QR/short codes + class sync; (6) diagnostics + paper mode; (7) design pass (fonts, stamp, dark mode, print); (8) SW hardening + size budget + offline demo replay; (9) Питч tab + honesty/evals + `research/PITCH.md` + `DEFENSE.md`; (10) full acceptance run in the browser, fix, re-run.
- Operating discipline: every AI call timeout+schema+fallback+mock; the demo never depends on any API; publish measured numbers, not claims; if in doubt, pick whichever demos faster; feature-freeze 48h before the deadline; keep `main` always deployable.

Begin now: start with (1) schema + seed v2 + pack schema, then proceed strictly in the build order above, and finish with the full acceptance checklist v2 executed end-to-end in a real browser, reporting measured results.
