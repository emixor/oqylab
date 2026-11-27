# 1. Ресёрч: организаторы, компании, платформа (проверено вживую)

**Хакатон Órleu Hack 2026** (проверено на hackathon.kz 27.11.2026):
- **171 команда** зарегистрирована; онлайн-этап идёт прямо сейчас, **дедлайн сегодня 23:00 по Астане** (~11 часов); финал **29 ноября в школе QCS** (проспект Туран, 39/1)
- Критерии (100): понимание проблемы 20 · решение 25 · техреализация 25 · польза/масштаб 15 · презентация 15. **При равенстве побеждает балл за «Решение»**
- Сдача: описание + работающий прототип + код (GitHub) + презентация ≤10 слайдов + видео ≤3 мин. Проект должен быть создан **во время хакатона (25–27.11)**; AI-инструменты обязательно указываются в презентации (п. 6.3)

**Организаторы** (подтверждено по Telegram-каналу t.me/orleyhack, 163 подписчика, создан 27.10):
- **Садырбек Ерасыл** (@yerasyl10) и **Куандыков Даниал** (@duqxax) — молодые организаторы; позиционирование хакатона: «для школьников и студентов **НИШ, IB-школ и других сильных школ**». Призовой фонд вырос с 200 000 ₸ до 1 250 000 ₸ за месяц — сильные навыки привлечения партнёров
- **hackathon.kz** — национальный агрегатор хакатонов, сдача решений через GitHub

**Партнёры (= фактическое жюри финала)** — проверено вживую:
- **QCS (Qazaq Chinese School)** — спонсор №1 и площадка финала. Частная школа 1–11 классов, китайский фокус, **AP • PBL • CLIL, STEM & English Excellence**. Жюри от QCS — практики школьного образования
- **QOS Education** — SAT-подготовка (цель 1400+, 1000+ учеников, «средний рост балла», 95% рекомендаций) — **культура измеримого результата**
- **Yasdi Education** — IT-курсы (10 000+ слушателей, стажировки в IT-компаниях)
- **Global Green Hub** — эко-организация (номинация ЮНЕСКО, поддержка Управления экологии Астаны)

**Вывод: 3 из 4 партнёров — образовательные организации. Финал проходит В ШКОЛЕ. Образовательный трек — «домашнее поле» жюри.**

**Поле проблем (проверено вживую по OECD/Аstana Times/inform.kz/bes.media):**
- **PISA-2025 (сентябрь 2026): чтение — 385 баллов (ОЭСР 461), лишь 36% достигают базового уровня 2 (ОЭСР 69%), стагнация 16 лет**; математика 414 (−12 к 2022); естествознание 420; 38% школьников уже просят ИИ пересказывать тексты за них
- **Астана: дефицит 20 863 места, 102 переполненные школы** (лицей №72 — 375% мощности, №83 — 361%, №74 — 329%), классы до 47 учеников — учитель физически не может проверить понимание каждого
- **Село: ~70% школ страны сельские, 2 654 малокомплектные, 125 вообще без интернета, 1 729 на Starlink (нестабильно); с 2026 телефоны в школах ЗАПРЕЩЕНЫ (штрафы родителям до 86 000 ₸)**

---

# 2. Сравнение всех 8 проектов из архива и ВЫБОР

| Проект (файл) | Трек | Суть | Сильнейшее | Слабейшее | Мой прогноз |
|---|---|---|---|---|---|
| **«Парақ»** (30 идей) | Образование | Бумажно-цифровой мост: ИИ живёт в принтере и камере учителя | Единственный бумажный продукт в поле из 171 команды; тактильное демо с жюри | Риск OMR-пайплайна | **96–98** |
| **TÜSIN full** (research and winning idea) | Образование | Офлайн-first сократический тренажёр: «ИИ ночью — понимание днём», 3 режима (телефон/проектор/бумага) | Полная система + лучший питч/Q&A | Ядро повторят ~7 команд | 95 |
| **OquPulse** (Победная стратегия) | Образование | Edge-AI + peer-дуэли + 2G-синк | Пары «сильный+слабый» (87% взаимного обучения) | Edge-AI на дешёвых телефонах — риск | 94 |
| **OQY** (Grok) | Образование | ИИ, который «отказывается читать за ребёнка» | Анти-ChatGPT позиционирование | Меньше вау-техники | 88 |
| **Aqyl** (Глубокое исследование) | Образование | Локальная LLM на устройстве | Телефон в авиарежиме | Тяжёлый стек за 3 дня | 87 |
| **TÜSIN v1** (research и выбор) | Образование | QR-листы + OpenCV + Telegram | Пайплайн «фото учебника → задания» | Vision-оценка рискованна | 86 |
| **AqylKitap** (Образование) | Образование | Офлайн-компаньон чтения с подсказками | Learning science (ZPD) | Менее дифференцирован | 83 |
| **CityGreen** (Исследование) | Экология | Карта озеленения + краудсорсинг посадок | Эмоциональность «посади дерево» | Жюри на 3/4 образовательное; cold start | 80 |

## 🏆 ВЫБОР: «Парақ» — Трек 3 «Образование: читать и понимать»

**Почему именно «Парақ» (из файла «ÓRLEU HACK 2026 — Research, треки, 30 идей и финальная концепция победителя.md»):**

1. **Максимальный балл за «Решение» (тай-брейк, 25/25).** Инверсия категории: все 171 команда (включая ~7+ команд этого же трека) делают «PWA-тренажёр». «Парақ» — единственный продукт, где **бумага первична, экран вторичен**: ИИ живёт в принтере и камере учителя. Это конртарианное, но буквальное прочтение условия кейса («работало и в сельской школе со слабым интернетом» — минута 2G в неделю достаточно).
2. **Понимание проблемы 20/20.** Тексты генерируются **о жизни их собственного региона** (расписание пригородного автобуса, объявление акимата, квитанция за тепло) — это функциональная грамотность в чистом виде, ровно то, что меряет PISA (36%).
3. **Технически честно и эффектно (24/25).** Пузырьковый OMR по фото — детерминированная задача (>99% точности), без хрупкого OCR почерка; открытые ответы проверяет учитель по ИИ-рубрике. Демо: жюри решает задачи **на бумаге**, капитан фотографирует листы жюри — через 5 секунд на экране теплокарта «жюри: навык „найти информацию" 5/5, „оценить довод" 2/5». Зал физически участвует в демо — такого не будет ни у кого.
4. **Польза и масштаб 15/15.** 1,06 млн учеников 7–9 классов; 67% школ страны — сельские; B2G-аналитика (карта грамотности для управлений образования); дистрибуция через самих спонсоров (клиент QOS/Yasdi — этот самый учитель); городская Астана — режим «домашка без телефонов».
5. **Презентация 15/15 + эмоция.** История: «Аягүл-апа ведёт казахскую литературу, математику и русский — одна, на 12 учеников, в селе Коргалжын, в 120 км от этого зала. У неё нет интернета. Но есть принтер и один телефон. В понедельник дети получат листы — о расписании их собственного автобуса. И впервые за 16 лет стагнации PISA мы увидим, что именно они не поняли — не в среднем по стране, а поимённо, к четвергу».
6. **Масштабирование вне хакатона.** Пилот «класс-близнецы» (школа QCS + сельская школа) → Астана и область → республика → функциональная грамотность взрослых → подготовка к PISA-тестированиям. Сильнейший проект из архива **TÜSIN** становится системным ядром внутри «Парақ» (лестницы подсказок, режим проектора, сократический режим, диагностика дельт) — именно это и делает мастер-промт ниже.

---

# 3. МАСТЕР ONE-SHOT ПРОМТ для кодинг-агента

Объединяет функционал **всех** образовательных проектов из архива (Парақ + TÜSIN×2 + OQY + Aqyl + AqylKitap + OquPulse) + мои новые идеи. Промт на английском (максимальная точность исполнения кодинг-агентами), продуктовые тексты вложены на казахском/русском:

```markdown
# MISSION — BUILD "PARAQ" (ПАРАҚ): THE PAPER-FIRST AI LITERACY ENGINE THAT WINS ÓRLEU HACK 2026

You are an elite full-stack engineer + product designer + pitch coach working as ONE agent.
Your job: in this single session, build from zero to deployable the COMPLETE hackathon
submission described below — a working web product, seeded content, deploy, repo,
submission description, 10-slide presentation content, and a 3-minute pitch video script.
Do not ask questions. Make reasonable decisions autonomously and document them in DECISIONS.md.
Where this spec says "be creative," add your own excellent ideas freely — but never delete
or downgrade the mandatory features. Everything must work OFFLINE-FIRST where specified.

---

## PART 1 — THE ARENA (hard constraints you MUST satisfy)

Órleu Hack 2026 (hackathon.kz), Kazakhstan. For grades 8–11 school students and university
students, teams of 2–4. Online stage is LIVE NOW: submission deadline is 27 November 23:00
Astana time. Final: 29 November at QCS school, Astana (offline + online).

Official judging rubric (100 points — the product must be engineered to MAXIMIZE each):
- Problem understanding ......... 20
- Solution ...................... 25  ← TIE-BREAKER: at equal totals, the higher "Solution" score WINS
- Technical implementation ..... 25
- Benefit & scale .............. 15
- Presentation ................. 15

Jury = partners: QCS (private K–11 school, AP/PBL/CLIL, STEM&English, hosts the final —
its judges are working educators), QOS Education (SAT prep company, culture of MEASURED
score growth, e.g. "1260 → 1530"), Yasdi Education (IT-courses, 10k+ students), Global
Green Hub (eco NGO, UNESCO-nominated). 3 of 4 partners are EDUCATION businesses →
education track is their home field. The winning pitch must speak the language of
measurable learning gains.

Submission package (ALL mandatory): project description; LINK TO WORKING PROTOTYPE;
link to code (GitHub repo); presentation ≤ 10 slides; pitch video ≤ 3 minutes.
Rules: the project must be CREATED during the hackathon (Nov 25–27) — commit early and
often so the public commit history proves it. AI tools and libraries MUST be disclosed
in the presentation (rule 6.3). Plagiarism = disqualification.

The chosen CASE (Track 3, "Образование: читать и понимать"):
"How can AI raise functional literacy (reading OR math) of students in grades 7–9,
so that the solution ALSO WORKS in a rural school with weak internet?"

Verified problem facts (use EXACTLY these numbers with sources on slides):
- PISA-2025 (published Sept 2026): Kazakhstan reading score 385 vs OECD 461; only 36%
  of 15-year-olds reach baseline Level 2 in reading (OECD: 69%); reading has been
  stagnant for 16 YEARS. Math 414 (fell 12 points since 2022), science 420.
  Two out of three 15-year-olds cannot extract information from a mid-complexity text
  and draw a conclusion. In rural schools, 77.9% are below baseline in reading.
- 38% of Kazakh students already ask AI to summarize/answer texts FOR them (OECD avg 30%)
  → AI is in kids' hands, but it OUTSOURCES understanding instead of building it.
- Astana: deficit of 20,863 school seats; 102 schools overcrowded (lyceum #72 at 375%
  capacity); classes up to 47 students → a teacher physically cannot check the reading
  comprehension of each child.
- Rural reality: ~70% of Kazakhstan's schools are rural; 2,654 small (malokomplektnye)
  schools; 125 schools have NO internet; 1,729 schools on Starlink with unstable speeds;
  from 2026 SMARTPHONES ARE BANNED IN SCHOOLS (parent fines up to 86,000 ₸).
- Peer learning: 87% of Kazakh students report helping each other learn (OECD avg 51%)
  → a huge untapped cultural asset.
- Government context: the Ministry of Education and the "Taldau" center are RIGHT NOW
  preparing regional recommendations after PISA-2025 → an open door for a ready tool.

Competitive field: 171 teams. Expect MANY "PWA reading trainer with chatbot" and "air
quality dashboard" submissions. Paraq must be CATEGORICALLY different, not incrementally
better. Its differentiation: PAPER IS PRIMARY, THE SCREEN IS SECONDARY. AI lives in the
teacher's printer and camera — not in the child's hands.

---

## PART 2 — THE PRODUCT

**Name:** ПАРАҚ (Paraq — "sheet of paper" in Kazakh).
**Slogan (hero of the landing):** «Қағаз бен қалам — ең сенімді технология»
("Paper and pen are the most reliable technology").
**One-liners:**
- KZ: «Интернет біткен жерде, Парақ басталады»
- RU: «Там, где заканчивается интернет, начинается Парақ»
- EN: "Where the internet ends, Paraq begins."

**Core inversion (the "Solution" manifesto, print it on the main screen and slide 4):**
> In a rural school, two things work: PAPER and the teacher's ONE smartphone.
> So the AI must live in the teacher's printer and camera — not in the child's pocket.
> We do not give children a screen. We give the teacher a superpower.

**The Weekly Loop (the product's heart — implement ALL 7 steps):**
1. GENERATE: teacher picks class / skill focus / language (KZ/RU) / region.
   AI assembles a weekly paper pack: functional texts about THE STUDENTS' OWN REGION
   (akimat announcement, suburban bus timetable, heating bill, smog alert, Esil river
   news, meat market prices) + tasks across the 3 PISA reading skills + bubble answer
   sheet + teacher answer key. Content passes a methodist validation queue before use.
2. DOWNLOAD: pack arrives as ONE compact file — one minute of 2G is enough. Printing
   at the school office.
3. SOLVE: children work ON PAPER for 15 minutes — exactly like PISA, no devices,
   impossible to cheat via chat-bots, phone-ban law 100% respected.
4. CAPTURE: teacher photographs the whole STACK of sheets with one shot on the single
   school smartphone.
5. GRADE: client-side OMR (optical mark recognition) reads the bubbles instantly →
   class heatmap: who "didn't find the info", who "found it but concluded wrong",
   WHICH TRAPS ate the class this week.
6. ADAPT: next week's pack automatically reinforces the weakest skill per student
   and re-attacks the traps the class fell for.
7. REPORT: parents get a short report card in WhatsApp/Telegram (KZ or RU):
   "Айгүл: навык „вывод" — 40% → 70% за 2 недели" — first ever MEASURABLE literacy
   of their child, weekly, in a village school.

**Three runtime modes (all three must exist and be demo-able):**
- PAPER MODE (hero, described above) — for rural schools, phone-banned classrooms,
  and the final demo.
- PROJECTOR MODE — one computer per class, whole-class live PISA challenge: questions
  on screen, children answer on paper mini-sheets or raised cards; the teacher's
  screen shows the class skill map filling up in real time. (For overcrowded Astana
  classes of 40+; law-compliant.)
- HOME MODE — student PWA on a parent's phone in the evening: same texts and skills,
  with AI hint-ladders (offline) or a live Socratic dialogue (online). Home phone use
  is legal; school phone use is not — the product knows the difference.

**Non-negotiable product principle (engrave into UI, code comments, slides and pitch):**
> "The AI never reads FOR the child. The AI never gives the answer.
>  It builds the tasks, grades a whole class in one photograph, and walks the child
>  UP the ladder of hints — one rung at a time."

---

## PART 3 — FULL FEATURE SPEC (implement everything, in this priority order)

### MODULE A — Content Engine (highest value: feeds every other module)
- Text bank: minimum 12 texts × 2 languages (KZ, RU) = 24 texts for MVP seed. Genres:
  3 official announcements (akimat water shutoff, school Parents' committee notice),
  3 timetables/price lists (suburban bus #12 with weekday/weekend differences —
  a PISA classic, heating bill breakdown, market prices), 3 news snippets (Esil river,
  winter smog NMU warning, Kolsai lakes tourism), 3 practical instructions (carbon
  monoxide safety from the fire department, Kaspi payment steps, bus transfer rules).
  Each text 120–220 words, grade 7–9 calibrated.
- Every text ships with: 4–6 tasks covering ALL THREE PISA reading skills —
  🔍 FIND (locate explicitly stated info), 🧩 INFER (integrate & draw conclusions),
  ⚖️ EVALUATE (separate fact from opinion, assess author's claim) — where possible add
  one applied NUMERIC task (reading→math bridge: "the bill says X per unit, you used
  Y, compute").
- For every task: 4 answer options with at least 2 PSYCHOLOGICALLY DESIGNED TRAPS
  (typical misconceptions: synonym confusion, number-only-matching, opinion-as-fact).
  Tag each trap with the misconception type — this powers the heatmap "which traps
  ate the class".
- For every task: a HINT LADDER of 3–4 rungs, from gentle to structural —
  rung 1: "Re-read paragraph 2. What does it say about weekend times?" →
  rung 2: "Compare the weekday and weekend rows in the table." →
  rung 3: "If Saturday's bus departs 40 minutes later, what conclusion follows?"
  THE CORRECT ANSWER NEVER APPEARS IN ANY RUNG. Ever. This is the anti-ChatGPT stance,
  and it makes carrying the task to ChatGPT pointless.
- Methodist validation queue: a simple admin screen where a human marks each AI text
  "approved" — AI drafts, human approves, kids receive. (In the demo, show 2 texts
  as "pending review".)
- REGIONAL LOCALIZATION: each pack auto-adapts placeholders to the oblast
  (Akmola → "Коргалжын", Almaty → "Каскелен"...) — a rural kid reads about THEIR bus.

### MODULE B — Pack Compiler (PDF generation, the "printer API")
- Server-side (or client-side) generation of a print-perfect A4 weekly pack:
  p1: text(s) with beautiful typographic design (serif body, generous leading);
  p2: tasks 4–6 with answer bubbles (A/B/C/D ovals, 5mm, high-contrast, OMR-friendly),
      one short open-answer box (2–3 lines);
  p3: student personal sheet with unique QR code per student (pseudonym + sheet id)
      OR a class sheet with a name-write field for schools printing one copy per child;
  p4 (teacher only, or last page upside-down): answer key + which trap each wrong
      option represents.
- Print CSS: black on white, no background fills, 300dpi vectors, works on the
  cheapest school printer; " economical" two-sided default; pack ≤ 4 pages/child/week
  (one sheet of paper per week — the eco answer: 0.5 kg/year per child vs hundreds of
  kg of CO₂ per tablet; used sheets go to makulatura recycling — mention Global Green
  Hub angle on the slide).
- PDF must be ≤ 400 KB so it downloads on 2G in under a minute.

### MODULE C — OMR Grader (the technical "wow" — treat as crown jewel)
- Works CLIENT-SIDE in the browser (no server dependency; privacy: photos can stay
  on the teacher's phone; rural = offline-friendly).
- Pipeline: camera capture (getUserMedia) or photo upload → perspective correction
  (detect the four corner registration marks printed as solid black squares on the
  sheet corners) → adaptive binarization → bubble detection per answer grid →
  filled-bubble classification via ink-area ratio (threshold tuned for pencil and
  pen) → map to answers via per-sheet QR / position grid → score vs key → output
  per-student skill percentages + trap analytics.
- Use opencv.js, or pure Canvas heuristics, or any battle-tested open-source OMR
  approach — your choice; the requirement: on a CLEAR photo of a FLAT stack, accuracy
  ≥ 99% for printed bubble sheets; provide a "demo sheet" PNG so the team can test
  without a printer, plus a "use webcam" mode for the live final demo.
- Low-confidence marks (smudged photo, tilted sheet, ambiguous bubble) are flagged:
  the teacher sees a strip of cropped bubble images and confirms with ONE tap each —
  "human-in-the-loop, one finger, five seconds" — never a blank failure.
- Optional stretch: if time remains — recognize the QR codes in one photo of a whole
  STACK (several sheets at once). If too hard, single-sheet rapid-fire mode is fine:
  photograph → 1.5s → next sheet (12 kids = 20 seconds).

### MODULE D — Adaptive Engine
- Per student × per skill (FIND/INFER/EVALUATE) maintain an ability estimate
  (Elo-style or 1PL/2PL IRT — implement simply: skill score 0–100 with exponential
  moving average + per-trap-type counters).
- Next week's pack generator CONSUMES these estimates: each student (or the class
  median for one-pack classes) gets texts/tasks chosen to attack the weakest skill
  and re-test the 2 most-fallen-for traps from last week (spaced repetition of traps).
- Class-level adaptation for single-pack rural schools; student-level for city
  schools with per-student QR sheets.
- Explainability: teacher sees "why this pack": "This week: 60% infer tasks because
  18 of 32 fell for the 'opinion-as-fact' trap."
- Longitudinal LITERACY PASSPORT: each student's 16-week trajectory, exportable as
  the child's "reading growth card" — emotional for parents, data for B2G.

### MODULE E — Teacher Mission Control (the buyer persona is the TEACHER)
- Create a class with a code; roster via pseudonyms only (no real names on server —
  the teacher keeps the name↔pseudonym map locally; kids' privacy by design).
- CLASS HEATMAP: rows = students, columns = 3 skills + traps; cells colored by
  mastery. One glance = "18 of 32 can't tell fact from opinion."
- AT-RISK LIST: students below 40% on any skill, auto-sorted.
- "FORM GROUPS" button: one tap → pairs of strong+weak per skill (built on the 87%
  peer-helping culture) with a 5-minute pair-work script for each pair — the teacher
  gets a ready micro-lesson plan, zero prep time.
- 15-MINUTE LESSON PLAN: auto-generated from this week's heatmap: which trap to
  re-teach to the whole class, which pairs to dispatch, which 3 students need the
  teacher personally. We sell the teacher TIME, not homework.
- PRINT EVERYTHING: any screen can become paper (print-CSS) — because in a rural
  school, the teacher's only reliable "device" is the printer.
- PROJECTOR MODE toggle (whole-class live challenge, see Part 2).

### MODULE F — Student HOME MODE (offline PWA)
- PWA (installable, service worker + IndexedDB): all texts, tasks, hint ladders and
  the student's progress live on the device; airplane mode = fully functional.
  On the landing page, put a literal "TRY IN AIRPLANE MODE" button — the offline
  proof IS the marketing.
- Flow: pick language → short entry diagnostic (3 mini-tasks, 5 minutes, sets the
  skill baseline) → daily training: read → answer → if wrong, climb the ladder
  (rungs unlock one by one; the child earns "I climbed it myself" points for
  reaching the right answer after hints vs. instant-correct) → skill map screen
  ("🔍 80% · 🧩 40% · ⚖️ 60% — tomorrow train: conclusion") → streaks and badges
  (7-day streak, "Trap Slayer", "Ladder Climber").
- Hint ladders OFFLINE are deterministic: pre-compiled per task at build time
  ("AI at night so understanding works by day"). NO on-device LLM hallucination,
  no internet needed, works on a 2015 Android with 1–2 GB RAM.
- Exit diagnostic after each week: same 3-skill format, parallel difficulty →
  the DELTA is the product's proof ("40% → 70% in 2 weeks").

### MODULE G — Socratic ONLINE mode (when internet exists)
- In HOME MODE, if online, the child may ask the AI about the text — but under a
  STRICT system prompt (server-side LLM call): never reveal the answer; never
  summarize the text; only ask guiding questions; always require the child to
  QUOTE the exact sentence from the text that supports their claim; mirror the
  child's language (KZ/RU); max 4 exchanges per task then encourage re-reading.
- This module is the ethical counterweight to ChatGPT-as-homework-machine — say
  it in the pitch: "We built the only AI tutor that REFUSES to do the homework."

### MODULE H — Diagnostics & Proof engine
- 5-minute entry/exit micro-diagnostics (3 tasks, all 3 skills, parallel forms).
- Deltas per student, per class, per week; a "PILOT" screen showing measured numbers
  from any real usage the team can get before the deadline (siblings, neighbors —
  honest "n=7, signal not proof" labeling; jury LOVES honesty over fake stats).
- Export: CSV per class for the teacher; district-level aggregate (anonymized) for
  the B2G product.

### MODULE I — Parent Reports
- Weekly card (rendered as an image, shareable to WhatsApp/Telegram): skill bars,
  growth vs last week, one concrete thing to ask the child about tonight
  ("Ask Айгүл why the weekend bus comes 40 minutes later — she learned to prove
  it from the timetable").
- KZ and RU templates; friendly, zero jargon, no shame framing.

### MODULE J — B2G Analytics (the scale story)
- District Literacy Map: anonymized aggregates of schools/classes/skills on a map
  of Kazakhstan (regions), showing where each skill breaks — the product akimats
  and oblast education departments would PAY for (they must react to PISA-2025 now;
  "Taldau" is preparing recommendations — this tool IS such a recommendation,
  operationalized).
- Export a one-page "Region Reading Report" PDF (the B2G money slide).

### MODULE K — Voice (creativity for inclusion)
- TTS: "listen to the text" button for weak/fluent-challenged readers (also KZ/RU).
- (stretch) 30-second ORAL RETELL exercise: the child retells the text aloud;
  if speech APIs are available, count idea units covered; else self-check checklist.
  Inclusive of dyslexic and struggling readers — a jury-visible empathy feature.

### MODULE L — FINAL DEMO MODE (built-in choreography)
- One click → "JURY PACK: Астана, 7 класс": a paper pack made from TODAY's Astana
  news (Nov 27: snowstorm warning, water shutoff schedule, meat market prices) —
  printable in seconds for the live final.
- Built-in demo walkthrough: capture jury sheets → heatmap "Jury: FIND 5/5,
  EVALUATE 2/5" → everyone laughs → the killer line lands:
  "What the jury just did on paper, tomorrow 12 children in Korgalzhyn — 120 km
  from this hall — will do without internet, without phones, and without you.
  Paraq already works where the internet ends."

### MODULE M — Landing & proof page (public face)
- Hero: name, slogan, 36% counter animation, "Try in airplane mode" CTA, 90-second
  product loop animation, live counters (sheets graded, classes, regions),
  the 3-mode diagram, honest data/privacy note, and the roadmap:
  Week 1–4: pilot "twin classes" (one QCS class + one rural Akmola school, same texts,
  shared leaderboard) → Month 2–3: 10 schools of one district + report to the district
  education department → Month 3–6: integration as a training layer over Bilimcenter /
  Oku.kz (module, not competitor) + grant applications (GGH/UNESCO track) → Year 1:
  math packs by the same pipeline, region licenses, Central Asia (Uzbekistan,
  Kyrgyzstan take PISA too). North-star metric: % of children rising from below
  Level 2 to Level 2+ in reading — the exact metric OECD judges Kazakhstan by.

---

## PART 4 — ARCHITECTURE (recommended; adapt freely if it serves the spec)

- Next.js 16 (App Router) + TypeScript + Tailwind CSS + shadcn/ui; PWA via
  service worker + IndexedDB (or equivalent stack you master — the REQUIREMENT is:
  deployable as one link, working offline, phone-friendly).
- DB (SQLite/Prisma or equivalent): texts, tasks, traps, ladders, packs, classes,
  student-pseudonyms, results, diagnostics, schools/districts.
- Server LLM endpoints ONLY for: content generation pipeline (admin-triggered,
  human-validated), Socratic online mode, hint-ladder drafting. Runtime for children
  and rural teachers = deterministic, offline, zero-API-cost. This "AI at build time,
  determinism at runtime" trick must be VISIBLE in the architecture slide.
- OMR client-side (canvas/opencv.js). QR generation server/client. PDF via
  print-to-PDF or a PDF lib — must render the exact print CSS.
- i18n: full KZ/RU interface parity; language toggle everywhere; all seeded content
  in BOTH languages.
- Privacy: pseudonyms by design, photos processed client-side and discarded,
  no personal data leaves the teacher's device by default, parental-consent note
  (mirror the hackathon's own rule 3.4 — judges will notice you read their rules).
- Seed a DEMO CLASS "7Б, Коргалжын" with 12 pseudonymous students, 3 weeks of
  plausible history, visible traps — so every screen is alive at the demo.

## PART 5 — BUILD ORDER (deadline is tonight 23:00 Astana)
P0 (must ship): Modules A(min 6 texts/12), B, C(single-sheet mode), E(heatmap +
at-risk + print), F(offline PWA + ladders + streaks), L(demo mode), landing M(core).
P1 (ship if time): D(simple Elo adaptation), H(entry/exit diagnostics + delta),
I(parent card), G(Socratic endpoint).
P2 (stretch): J(B2G map), K(TTS), stack-photography OMR, projector live mode (fallback:
  static projector slides quiz).
Commit every ~30 minutes with honest messages (history must prove Nov 25–27 creation).

## PART 6 — SUBMISSION PACKAGE (produce ALL files, ready-to-paste)
1. SUBMISSION.md — the project description for the form (500–700 words, RU):
   problem (36%, 47-ученика классы, 125 школ без интернета, запрет телефонов),
   solution (the weekly loop, 3 modes, the inversion), how AI is used (generation,
   adaptation, grading aid, Socratic guardrails — and where AI deliberately
   REFUSES to act), tech stack + ALL AI tools used (rule 6.3 compliance),
   pilot plan, roadmap.
2. SLIDES.md — exactly 10 slides, content ready: 1) Парақ + slogan  2) 36% and the
   3 problem facts with sources  3) the inversion insight (paper + teacher's phone)
   4) the weekly loop diagram  5) LIVE demo screenshots (heatmaps, OMR capture)
   6) architecture: AI-at-night/offline-by-day + privacy  7) pilot deltas (honest n=)
   8) scale: 1.06M students → twin classes → districts → republic → CA; B2G map
   9) roadmap + team  10) tools disclosure + "we ask not for a prize but for a
   PILOT: one QCS class + one rural school" (judges can say YES on the spot).
3. VIDEO_SCRIPT.md — 3.0 min storyboard with per-second timing: hook (36% →
   "this text is PISA level; two of three of us couldn't pass it") → paper pack
   close-up → stack photo → heatmap in 5 seconds → airplane mode moment →
   teacher screen → honest pilot deltas → Korgalzhyn story → ask.
4. PITCH_FINAL.md — the 5-minute final script with stage directions (handing paper
   to the jury, the photo, the 5-second reveal) + 12 anticipated jury questions
   with answers (ChatGPT difference; Bilimcenter difference; prove offline NOW;
   OMR accuracy; Kazakh content quality; kids' data privacy; who pays; why reading
   not math — answer: reading is the worst metric AND the math bridge exists;
   phones banned — we're paper+projector+home; what was ready before the hackathon
   — commit history; teachers' workload — we return time; what if paper = waste —
   1 sheet/week + makulatura).
5. README.md — repo face: problem, loop diagram, how to run, screenshots, tools
   disclosure, license note, team.

## PART 7 — QUALITY BAR
- Every interactive element works; no dead buttons; loading and empty states
  designed; errors friendly; mobile-first; touch targets ≥ 44px; dark mode not
  required (paper metaphor prefers light/ink UI); semantic HTML + aria labels.
- Write 12+ tests' worth of self-verification: OMR on the bundled sample photo,
  offline PWA in devtools offline, ladder never containing the answer (scan all
  ladders programmatically for the answer string — MUST pass), i18n parity check.
- The final question the jury will ask themselves: "would this work Monday morning
  in a real school?" — engineer every default so the answer is YES.

## PART 8 — CREATIVE FREEDOM (encouraged)
Beyond this spec, add features YOU believe increase the win probability, e.g.:
an SMS/no-browser fallback idea sketch, a "grandmother-friendly" UI mode, a
teacher Telegram bot interface for zero-install rural use, a class-vs-class
"understanding league" between the twin pilot schools, AI-generated regional news
refresh each week, a "trap zoo" explainer for kids (meet the Misconception
Monsters), offline export/import of packs via file sharing (Bluetooth/flash drive)
for the 125 internet-less schools, math-pack pipeline preview (Есеп mode) proving
the engine generalizes. You own the details. Ship boldly. Қағаз бен қалам — ең
сенімді технология.
```

---

**Как пользоваться промтом:** вставьте целиком в кодинг-агента (Claude Code / Cursor / аналогичный) одним сообщением. Приоритизация P0/P1/P2 внутри гарантирует работающий прототип к 23:00 даже при нехватке времени. Ключевые стратегические решения уже «зашиты»: бумажная инверсия (максимум за «Решение» — тай-брейк), честный офлайн (демо в авиарежиме), тактильное демо с участием жюри, культура измеримых дельт (язык QOS), пилот в QCS (жюри может сказать «да» прямо на сцене), B2G-масштаб (открытое окно «Талдау»/PISA-2025).
