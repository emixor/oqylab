# Content Writer Brief — TÜSIN seed packs (Órleu Hack 2026)

You are writing ORIGINAL seed content for a functional-literacy platform (PISA-style reading tasks, grades 7–9, Kazakhstan). Iron Law: the product NEVER gives answers — every hint ladder must guide WITHOUT containing the answer text/number/key phrases.

## Read these files first (mandatory)
1. `/home/z/my-project/src/lib/tusin/types.ts` — the Pack/Task interfaces you must conform to
2. `/home/z/my-project/src/lib/tusin/content/packs-ru.ts` — the EXEMPLAR pack (stove-ru). Match its structure EXACTLY.

## Requirements per pack
- 8–10 numbered sentences (`sentences`), functional genre (notice/timetable/bill/letter/news/instruction), 120–220 words total, grade 7–9 difficulty.
- 5 tasks: at least one `find`, one `infer`, one `evaluate`; where natural one `math` (kind "mcq" with numeric distractors or kind "numeric"); one `open` task with rubric 0/1/2 (partial understanding visible).
- Every MCQ: 4 options, exactly 1 correct, EVERY wrong option has a meaningful `trapId` from the taxonomy + short `whyTempting`.
- Every task: 3 ladder rungs that guide WITHOUT revealing (no answer text, no key-sentence copying, no final numbers). Add `debrief` (shown only after success — MAY explain reasoning with sentence references).
- `evidenceSentenceIds` — the sentence numbers that prove the correct answer.
- `glossary`: 4 words with gloss in the OTHER language (RU pack → Kazakh gloss; KK pack → Russian gloss) + exampleFromText (exact quote from your text).
- `familyQuestion`: one open task solved aloud with a parent (rubric + 3 ladder rungs, `family: true`).
- `smsCard`: slice ≤160 chars from the text, question "…1-… 2-… 3-…", replyHint never containing the answer, `correct` digit.
- `meta`: author "human", reviewedBy "seed", reviewStatus "needs_native_review" (for KK) / "draft" (for RU), readingLevel 7|8|9, words (actual count), track "education" (or "eco"/"travel" where noted), license "CC0 (original, written for Órleu Hack 2026)", seed: true.
- Difficulty ratings 850–1450 spread across tasks.

## Plots to write (each ~1 pack)
1. `water` — Отключение горячей воды и тепла: объявление с адресами, датами, часами. find heavy: точные адреса/часы; одна задача infer (успеет ли / кого касается).
2. `bill` — Квитанция за отопление: тенге за м², площадь квартиры, перерасчёт, почему у соседа другая сумма. infer + math (посчитать оплату по тарифу).
3. `bus` — Расписание пригородного автобуса Коргалжын–Астана: будни/выходные, время в пути, последняя электричка. Задача сравнения (успеет ли на событие в 15:00).
4. `fair` — Объявление акимата о ярмарке: цены, место, время, кому нельзя покупать (льготные товары), часть текста — реклама. evaluate: что правило, что реклама.
5. `yesil` — Мини-эсей о реке Есиль / пыли: смешаны факты (измеримые) и мнение автора. evaluate heavy: факт vs мнение, авторская позиция.
6. `shop` — MATH-in-text: сдача в магазине (акция «скидка 20%», цена за кг, округление). kind "numeric" или mcq с числами.
7. `coal` — MATH-in-text: расход угля за неделю (кг/день, запас на N дней, цена тонны). kind "numeric" или mcq.

## Language quality
- RU packs: natural Russian, Kazakhstan reality (тенге, акимат, КОРГАЛЖЫН, Есиль, частный сектор).
- KK packs: NATURAL Kazakh (not calque from Russian). Prefer simpler syntax over awkward literal translation. All Kazakh letters must be correct (ә, ғ, қ, ң, ө, ү, ұ, һ, і). Content mirrors the RU plots but is an independent Kazakh text about the same situation (same facts, same tasks structure, adapted idioms).

## Output
Return ONE complete TypeScript file content (no imports besides `import type { Pack } from "../types";`), exporting the packs as named consts and one final exported array. Follow the exemplar file's header comment style. Wrap in a single code block. Do NOT truncate — all 7 packs complete.
