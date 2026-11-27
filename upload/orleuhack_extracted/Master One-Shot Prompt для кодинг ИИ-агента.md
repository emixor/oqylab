
Отлично — теперь у меня на руках **весь архив `Orleu Hack Solutions.zip`** (через `input_file_10.txt` и распакованные файлы `input_file_0.txt`–`input_file_11.txt`, включая `OrleuHack2026.md`, 8 исследовательских стратегий внутри архива и дополнительный сводный файл `input_file_6.txt`). Я сверил содержимое всех файлов побайтово по MD5-хэшам.

Ниже — **две главные части**:
1. **Выбор #1 проекта-победителя из всех файлов `Orleu Hack Solutions.zip`** (с кросс-проверкой фактов по нашему OSINT-ресерчу организаторов, жюри, конкурентов на `hackathon.kz` и реальной Астаны ноября 2026).
2. **Ультимативный Master One-Shot Prompt для вашего кодинг ИИ-агента**, в который интегрированы **абсолютно все фичи и идеи каждого education-проекта** из всех загруженных вами документов + дополнительные победные фишки и пространство для креатива агента.

---

# ЧАСТЬ 1. Аудит всех файлов архива и выбор проекта-победителя

## 1.1. Сравнение всех решений внутри `Orleu Hack Solutions.zip` (+ доп. файл)

| Файл в архиве | Главный кандидат | Сильная сторона документа | Критическая уязвимость / почему проигрывает или уступает |
| :--- | :--- | :--- | :--- |
| `orleu-hack-2026-research-and-winning-idea.md` (`input_file_9.txt`) | 🏆 **TÜSIN** *(Трек 3: Образование)* | Единственный файл, поймавший **3 решающих инсайта 2026 г.**: (1) **38% подростков уже просят ИИ пересказать текст за них** (парадокс PISA-2025 [`7.4.4`]); (2) **запрет смартфонов на уроках в РК с 2026 г. со штрафами родителям** + классы Астаны **до 47 учеников** [`11.1.3`]; (3) архитектурный трюк *«ИИ ночью (генерация лестниц подсказок и рубрик) → детерминированный мгновенный офлайн днём + живой сократический режим онлайн»* + 3 режима (дом / проектор / бумага) + pre/post микро-пилот. | Нет бумажного OMR-скана стопки листов в 1 фото (как в «Парақ»/«Түсін») и нет голосового/математического модуля из «OquPulse» — **мы добавим всё это в Master Prompt**. |
| `ÓRLEU HACK 2026 — Research, треки, 30 идей...md` (`input_file_1.txt`) | **Парақ** *(Трек 3: Образование)* | Гениальная инверсия **«бумага + 1 смартфон учителя»** с OMR-сканированием пузырьков прямо на сцене QCS, WhatsApp-отчётом родителям и ценнейшей **разведкой 171 команды на GitHub `hackathon-kz`** (7+ команд уже делают стандартные экранные PWA-тренажёры чтения `Izden`, `Sauat` и др.). | Чистый OMR на пузырьках выглядит ближе к *тестированию*, чем к живому сократическому *обучению*, а для домашней самоподготовки ученику всё равно нужен интерактивный тренажёр (что важно для `QOS Education`). |
| `Победная Стратегия Órleu Hack.md` (`input_file_8.txt`) | **OquPulse** *(Трек 3: Образование)* | Отличный 3-шаговый PISA-цикл (факт → факт vs мнение → прикладная числовая задача), `<5 КБ` сжатие под 2G и алгоритм пар взаимопомощи **`KomekPeer`** (на базе 87% взаимного обучения в PISA-2025). | Ставит на тяжёлую локальную модель (WebGPU/SLM на телефоне) и не учитывает закон о запрете телефонов в классе. |
| `Órleu Hack 2026_ research и выбор проекта.md` (`input_file_3.txt`) | **Түсін** *(Трек 3: Образование)* | Продуманная приватность (псевдонимный QR на бумаге, автоудаление фото), OpenCV + Vision-LLM + 15-мин план урока в Telegram. | Только диагностика на бумаге без самостоятельного тренажёра для ученика и без учёта конкурентов на `hackathon.kz`. |
| `Órleu Hack 2026 Grok.md` (`input_file_2.txt`) | **OQY** *(Трек 3: Образование)* | Отличный кейс-контент (астанинская квитанция, печь и угарный газ), жёсткий отказ от ответа и привязка к SAT Reading для `QOS Education` [`7.3.1`, `7.3.2`]. | Только экранное PWA без бумажного/проекторного контура на случай запрета телефонов в классе. |
| `Глубокое исследование...` / `Образование...` / `input_file_6.txt` (`input_file_4, 5, 6`) | **Aqyl / AqylKitap** *(Трек 3: Образование)* | Сильная педагогика (Блум, Выготский, 36% чтение, 62 б. разрыва), мультипрофиль, P2P Wi-Fi Direct, SMS, локальная казахстанская модель **Qolda 4.3B GGUF**, OCR учебника. | Запуск 4.3B GGUF-модели на дешёвом сельском смартфоне (1–2 ГБ ОЗУ) — высокий риск зависания/вылета на демо; также игнорирует школьный запрет телефонов. |
| `Исследование Órleu Hack 2026.md` (`input_file_11.txt`) | **CityGreen** *(Трек 1: Экология)* | Добротный краудсорсинговый проект по озеленению Астаны. | **Наиболее слабый выбор для победы:** опирается на устаревшие данные (PISA-2018 вместо PISA-2025 [`7.4.1`], устаревшая оценка газификации и LRT), не учитывает, что **3 из 4 главных партнёров — образовательные** (`QCS`, `QOS`, `Yasdi`), а также проигнорирован реальный конфликт с существующим городским учётом (`E-dendra`) и холодный старт платформы. |

---

## 1.2. Окончательный выбор #1 проекта из архива: **«TÜSIN»** (`orleu-hack-2026-research-and-winning-idea.md`)

Если выбирать **один конкретный проект-победитель из файлов архива**, отталкиваясь от реального состава организаторов/жюри, боли Астаны и Казахстана и конкурентного поля:

**Абсолютный фаворит и Гран-При — «TÜSIN» (Трек 3: «Образование: читать и понимать»).**

### Почему именно «TÜSIN» способен выиграть хакатон, решить реальную боль и масштабироваться:

1. **100%-ное попадание в жюри (факты из нашего ресерча + архива):**
   * Организаторы **Садырбек Ерасыл** (ученик **QCS Астана**, участник `QCS Tigers` — 2-е место на республиканской STEM-олимпиаде 14 ноября 2026 [`3.3.1`, `9.2.1`]) и **Куандыков Даниал** (олимпиадник по математике НИШ ФМН Алматы [`3.4.3`]) мыслят категориями сильных школ, олимпиад и реальной инженерной архитектуры.
   * **3 из 4 призовых партнёров — образование**, и **оба эко- и IT-партнёра (`Yasdi Education` + `Global Green Hub`) созданы одним человеком — Асель Сейфуллиной** [`4.3.6`, `4.4.2`, `4.4.8`]. Как 4-летний судья школьных хакатонов НИШ IB, она прямо формулирует главный критерий: *продукт должен через личный эксперимент **менять привычку** и иметь **мост после хакатона*** [`7.2.2`, `9.4.8`].
   * **Бердибек Сапарбеков (`QOS Education`)** сам упёрся в потолок офлайн-репетиторства и за 48 часов запустил ИИ-платформы *Aleem* и *GoPrep/IELTS.GG* [`7.3.1`, `7.3.2`, `10.3.3`]. Ему понятна система, которая даёт **измеримый прирост балла** (`pre/post` дельта) и масштабируется на десятки тысяч школьников без найма тысяч методистов.
   * **QCS** на пр. Туран, 39/1 — трилингвальная/четырёхъязычная школа, сфокусированная на функциональной грамотности, STEM и стартапах. Пилот класса-близнеца «QCS + сельская школа Акмолинской области» — это предложение, на которое жюри может сказать **«да» прямо со сцены**.

2. **Точное попадание в самую острую проблему жителей Астаны и Казахстана на ноябрь 2026:**
   * **Национальный провал PISA-2025:** лишь **36%** 15-летних понимают прочитанное на базовом уровне (средний балл 385) и **44%** — математику [`7.4.1`, `7.4.5`]. Но при этом **47%** подростков уже пользуются ИИ-чатами еженедельно, а **38–39%** просят ИИ пересказать/написать вместо них [`7.4.4`]. **«TÜSIN»** атакует корень проблемы: *ИИ, который принципиально отказывается делать за ребёнка и учит извлекать смысл самостоятельно.*
   * **Астанинская реальность:** переполненность школ столицы (до **47 учеников в классе** [`11.1.3`], дефицит мест на Левом берегу прямо вокруг Турана) делает физически невозможной индивидуальную обратную связь от учителя. А введённый в 2026 году **запрет смартфонов на уроках** делает бесполезными обычные «мобильные приложения для класса» — **«TÜSIN»** обходит это через **режим проектора на 47 детей**, **печатные листы для сёл без связи** и **домашний офлайн-режим**.
   * **Обход конкурентов на `hackathon.kz`:** пока 7+ команд (`Izden`, `Sauat`, `study.gg` и др.) сдают однотипные «PWA-тренажёры чтения на экране ученика», побеждает гибридная архитектура с неопровержимым **авиарежим-демо** на сцене + **доказанной пре/пост дельтой**.

3. **Как усилить «TÜSIN» для гарантированного 1-го места:**
   Скрестить ядро **«TÜSIN»** (анти-пересказ, офлайн-компиляция лестниц подсказок, закон о телефонах, pre/post диагностика) с **самыми мощными фичами остальных education-проектов архива** — в первую очередь с **OMR/QR-сканированием бумаги за 1 фото** (`Парақ` / `Түсін`), **3-шаговым циклом + математикой в тексте + `KomekPeer`** (`OquPulse`) и **мультипрофилем + голосовым коучем + OCR учебника + SMS/P2P** (`Aqyl` / `EduBuddy`). Именно это слияние мы закладываем в Master Prompt ниже!

---

# ЧАСТЬ 2. Master One-Shot Prompt для кодинг ИИ-агента

Ниже — готовый, самодостаточный **one-shot промпт**. Просто скопируйте всё содержимое блока ниже и отдайте вашему кодинг ИИ-агенту (Claude Code, Cursor, Codex, Antigravity, Windsurf).

В промпт вшиты **все до единой функции каждого education-проекта** из всех загруженных документов (`TÜSIN`, `Парақ`, `Түсін`, `OquPulse`, `Aqyl / AqylKitap`, `OQY`, `EduBuddy`, идеи №1–9 вроде `Есеп`/`BilimCard`, `Дауыс`/`TilDose`, `Құрал`, `Отбасы`, `Ауыл мұғалімі`, `SMS-Ойлан`, `KomekPeer`, `GrowthMeter`, `DocuReader`, `OfflinePhrase`, `MazeReader`, `WordTrain`, `EduQuiz`, `SmartRead`, `LingoGame`, плюс лучшие приёмы конкурентов вроде *«Сначала докажи фрагментом в тексте»* и *1PL IRT/Elo*), при этом архитектура спроектирована так, чтобы проект **реально компилировался и работал от А до Я без единого незакрытого стаба**, и оставлена свобода для креатива агента.

```markdown
# MASTER ONE-SHOT BUILD PROMPT: «TÜSIN OS» (Түсін — Пойми)
**The Award-Winning Offline-First Socratic AI & Paper-Digital Functional Literacy Platform for Kazakhstan (Grades 7–9)**

You are a Senior Staff Full-Stack Engineer, EdTech Product Architect, and UI/UX Designer.
Your mission is to design, build, test, and verify **from A to Z in one complete execution** a polished, production-grade, hackathon-winning web/PWA application called **«TÜSIN»** (каз. *«Түсін»* — «Пойми!»; tagline: **«Біз сен үшін оқымаймыз — біз сені түсінуге үйретеміз» / «Мы не читаем за тебя — мы учим понимать. Даже без интернета»**) for **Órleu Hack 2026** (Track 3: *«Образование: читать и понимать»*).

---

## 1. REAL-WORLD CONTEXT & WHY THIS PRODUCT EXISTS (BUILD THIS INTO THE UX & COPY)
1. **National Crisis (PISA-2025, Sept 2026):** Only **36%** of Kazakhstani 15-year-olds reach basic Level 2 in Reading (mean 385 vs OECD 461), **44%** in Math (414), and **52%** in Science. Less than **1%** reach Levels 5–6 (distinguishing fact from opinion). Rural schools lag far behind urban schools.
2. **The AI Paradox:** **47%** of Kazakhstani students use AI chatbots weekly and **38–39%** use AI to *summarize texts or write assignments for them* — AI is currently *eroding* reading comprehension. **Core Rule of TÜSIN:** The AI **NEVER** summarizes texts and **NEVER** gives away the final answer; it refuses shortcuts and guides the student via Socratic questioning and evidence-highlighting.
3. **Classroom Reality in Astana & Rural Kazakhstan (2026):**
   - Overcrowded Astana classrooms have **up to 47 students per class** (teacher cannot give 1-on-1 feedback).
   - **2026 Kazakhstan Classroom Smartphone Ban** (parents face fines if students use phones in class).
   - Rural schools have **unstable/2G/absent internet**, shared family phones, or solo teachers teaching multiple subjects without devices.
   - Therefore, TÜSIN MUST operate seamlessly across **3 Modes**:
     1. **Home / Student Solo Mode** (Offline-first PWA on any low-end phone/laptop — multi-profile for siblings sharing one phone).
     2. **Classroom Projector Mode** (1 teacher laptop/projector for 47 students — 100% compliant with the school smartphone ban!).
     3. **Rural Paper + Camera OMR Mode** (Teacher prints adaptive PDF worksheets with pseudonym QR + OMR bubbles + 1 open question; students solve on paper; teacher snaps a photo → instant grading, class heatmap, and adaptive next week's pack!).

---

## 2. MANDATORY FEATURE MATRIX (UNIFYING ALL UPLOADED EDUCATION CONCEPTS)
You MUST implement every single one of these features seamlessly in one cohesive, intuitive product (no messy menus; organize around clear roles: **Student**, **Teacher**, **Parent/Family**, and **Stage Demo Controls**):

### A. Core Pedagogical & Socratic Engine («TÜSIN» + «OQY» + «OquPulse» + «Aqyl» + «Izden»/«Sauat»)
1. **Strict Anti-Cheat Socratic Tutor ("Refuse to Summarize"):**
   - Include a toggleable **"Online Socratic LLM Mode"** (plug-and-play support for OpenAI-compatible API, local **Ollama / Qolda / Qwen / Gemma** endpoint, or WebLLM configured in Settings / `.env.local`) AND an **instant deterministic Offline Finite-State Socratic Engine** ("AI at Night → Understanding by Day": pre-compiled JSON Knowledge Packs containing misconception trees + 3–4 step **Socratic Hint Ladders** + **0/1/2 grading rubrics**).
   - Even if a student literally begs *"Just give me the answer / summarize this text"* in the Socratic chat, the AI refuses politely in KZ/RU/EN and responds with a targeted guiding question + paragraph hint.
2. **"First Prove, Then Answer" (Evidence-Span Highlighting):**
   - Before answering comprehension questions, students can/must **tap or highlight the exact sentence/phrase in the passage** that proves their claim. Instant visual feedback shows whether their highlighted evidence supports the answer.
3. **3-Step PISA + Cross-Curricular Math Cycle:**
   - Every learning pack trains all core deficits:
     - **Step 1 (Find Explicit Info — PISA Level 2):** Locate exact facts/numbers in real-world texts.
     - **Step 2 (Infer & Distinguish Fact vs Author Opinion — PISA Levels 5–6):** Spot hidden bias, unverified claims, and logical conclusions.
     - **Step 3 (Applied Math-in-Text — «Есеп» / «BilimCard»):** Real-life calculation derived from the passage (e.g., bus schedule timing, utility tariff cost, water liters saved, discount math) — turning reading into math literacy (44% PISA gap).
4. **Adaptive Complexity & Elo/1PL IRT Engine:**
   - Track student mastery skill rating per dimension (`find`, `infer`, `evaluate`, `math`) using an Elo / 1PL IRT model to dynamically select the next task difficulty.
   - **SmartRead Complexity Slider:** A 3-step reading difficulty slider (`Базовый / Стандарт / Продвинутый`) on passages so struggling readers can simplify dense wording *without* spoiling the inference questions, plus chunked paragraph focus mode.
5. **Contextual Bilingual Dictionary (`OfflinePhrase`) & Vocabulary Mini-Game (`WordTrain`):**
   - Difficult terms in KZ/RU passages are underlined gently; tapping any word opens an instant offline bilingual popover (Kazakh ↔ Russian + simple explanation + example sentence).
   - Quick **`WordTrain`** vocabulary matching drill built from passage terms.
6. **Voice & Audio Accessibility (`Дауыс` + `TilDose`):**
   - **Offline TTS Read-Aloud** (Web Speech API in KZ/RU/EN with live sentence/word focus highlight & adjustable reading speed for struggling readers).
   - **30-Second Spoken Retelling / Argumentation Coach (`TilDose`):** Microphone recorder + Web Speech API transcript (plus fallback text input if mic is denied) that evaluates a 30-second spoken explanation against key semantic concepts/rubric points.
7. **Interactive Engagement Modes (Anti-Boredom after Grade 5):**
   - **Debate / Argumentation Arena:** Student picks a stance on a controversial passage claim and defends it using text quotes; Socratic opponent challenges weak logic.
   - **Story Maze / Branching Quest (`MazeReader`):** At least 1–2 interactive branching reading scenarios ("A Day in Astana Winter / Kolsai Trail Decision") where choosing wrong leads to a logical dead-end explained by the text.
   - **Skill Tree & Streak Gamification:** Visual "Skill Tree" (Орлеу / Rising Ladder motif), mastery badges, streaks, **Multi-Profile Switcher** on one device (e.g., *Aidana 8A*, *Dias 7B* sharing one family smartphone), and optional non-toxic class leaderboard.

### B. Paper-Digital Bridge, Classroom Ban Compliance & Zero-Internet Rural Suite («Парақ» + «Түсін» + «Ауыл мұғалімі» + «SMS-Ойлан»)
8. **Printable Adaptive PDF Worksheets + Pseudonym QR + OMR Bubble Sheets («Парақ» + «Түсін»):**
   - 1-click generation of clean, printer-ready **A4 Print / PDF sheets** containing:
     - **Student Pseudonym QR Code** (zero real names/PII on sheets or server; teacher keeps private local mapping!).
     - Hyper-local passage + 3–4 bubble MCQ items + 1 short open-ended question + printable **"Paper Hint Ladder" tear-off strip** (so even zero-phone students get scaffolded hints!).
   - **Real Client-Side Camera / Image OMR & QR Scanner:**
     - Using HTML5 Canvas + pure TypeScript image processing (`jsQR` or custom finder + deterministic darkness-threshold bubble grid detector around fiducial alignment markers), the teacher snaps or uploads a photo of a filled paper sheet.
     - **Must include 2–3 downloadable/clickable built-in realistic synthetic scanned sheet test images** (pre-rendered on Canvas or stored as sample images) right in the Scanner UI so judges/users can test the OMR + QR pipeline in 1 click on a laptop without holding physical paper!
     - Auto-grades bubbles deterministically (>99% visual clarity with overlaid detected bounding boxes/green-red marks!), shows the cropped open-ended answer for **1-tap Teacher Confirmation** (or optional Vision-LLM auto-rubric when online), and **auto-purges the raw image from memory immediately after grading** (privacy badge!).
9. **Classroom Projector Mode (Legal under 2026 Smartphone Ban + `EduQuiz` Battle):**
   - High-contrast giant-font Classroom View designed for 1 projector + 47 students: displays passage, clickable class evidence highlighting, live **Kahoot-style `EduQuiz` team/row voting counter**, and collective Socratic hint reveal step-by-step.
10. **Textbook Photo-to-Lesson OCR (`EduBuddy` + `LingoGame` + `Құрал` AI Studio):**
    - Upload or snap a photo of any textbook paragraph, utility receipt, or bus sign → extract text via client-side OCR (`tesseract.js` with fallback/demo sample image + optional Vision-LLM) → automatically converts it into an interactive Socratic lesson or printable PISA worksheet!
11. **Ultra-Low-Bandwidth Sync & Rural Distribution:**
    - **Compressed `<5 KB` Sync Codec + QR Sync:** Compresses class/student progress into a tiny `<5 KB` Base64/JSON delta string & scannable QR code so devices without internet can sync directly teacher↔student!
    - **P2P Challenge Share:** Export/Import a single-file `.tusin` / QR peer challenge pack between two devices without internet (simulates/implements local Bluetooth/Wi-Fi Direct/file-drop & WebRTC local signaling where available).
    - **`SMS-Ойлан` Feature-Phone Mode:** Generates valid **≤160-character SMS reading micro-challenges** and includes an interactive SMS Simulator (`send "1B 2A" → get instant SMS hint`).

### C. Teacher Command Center, Analytics, Peer Pairing & Family Bridge
12. **Class Skill Heatmap & Distractor Trap Analyzer:**
    - Visual matrix (`Students × [Find Info, Infer, Fact vs Opinion, Math-in-Text]`) + headline insight banner (e.g., *"18 из 32 учеников спутали мнение автора с фактом в тексте «Есиль»"*).
    - Auto-generates a ready-to-teach **15-Minute Next-Lesson Intervention Plan** tailored to the class's #1 weak skill.
13. **`KomekPeer` Smart Peer-Tutoring Pairing:**
    - Leveraging PISA-2025's 87% peer-learning culture in Kazakhstan, 1-click algorithm pairs students with complementary strengths (e.g., strong in Fact-Finding + strong in Math/Inference) and prints/displays a **5-minute structured peer-explanation card**.
14. **Pre/Post 5-Minute Micro-Diagnostic (`GrowthMeter`) & Twin-Classes Impact Dashboard:**
    - Parallel 3-question Entry vs Exit micro-diagnostic calculating measurable skill delta (`e.g. +28% Inference`).
    - **"Astana (QCS Pilot) vs Rural Akmola (Korgalzhyn Pilot)" Twin-Classes Comparison View** demonstrating urban–rural gap closure + **10–11th Grade SAT/IELTS Reading Bridge Preview** (showing the exact progression funnel relevant to `QOS Education`).
    - **1-Click Exports:** CSV report for school administration, JSON backup, and **1-Click WhatsApp / Telegram Parent Progress Summary** (in KZ/RU, including **`Отбасы` Family Co-Reading Task** with voice prompt for parents!).

### D. Stage Finale & Hackathon Compliance Features
15. **Live "Airplane Mode / 0 KB Network" Toggle & Telemetry Monitor:**
    - Prominent switch in the top header: **`Offline / Airplane Sim`** that genuinely blocks outgoing fetch calls (testing true Service Worker + IndexedDB resilience) and displays a live **Network Bytes Used: `0 B` / Sync Payload: `1.8 KB`** indicator for judges on stage!
16. **Rule 6.3 "AI & Open-Source Disclosure" Modal + Privacy Shield:**
    - Built-in footer/header button opening a crisp modal listing exact stack, libraries, offline vs optional LLM behavior, and zero-PII student pseudonym architecture.
17. **Full Trilingual UI (`Қаз` / `Рус` / `Eng`) + Authentic Local Content:**
    - Complete UI translation across **Kazakh, Russian, and English** (clean, natural Kazakh & Russian — zero awkward machine-translated nonsense!).
    - Pre-populate **6 rich, authentic Kazakh & Russian functional literacy packs** grounded in real Kazakhstan/Astana life (e.g., *«Автобус №12 и зимнее расписание Астаны»*, *«Квитанция за тепло, печь и угарный газ (инструкция ДЧС)»*, *«Река Есиль и школьная Aqua Lab: куда уходит вода?»*, *«Тропы Кольсая и правила нацпарка»*, *«Новости о смоге или реклама очистителя: факт против мнения»*, *«Смарт-маркировка продуктов и лекарств»*).

---

## 3. TECHNICAL ARCHITECTURE & ENGINEERING STANDARDS
Keep the stack clean, fast, self-contained, and **100% runnable with zero external paid keys or brittle C++ builds**:
- **Framework:** **Next.js 15/14 (App Router) + TypeScript + Tailwind CSS**.
- **UI & Icons:** Clean modern academic-yet-warm EdTech aesthetic (inspired by Duolingo + Notion + Khan Academy, subtle Kazakh *örleu* ascending ladder geometry, crisp high contrast for projectors and mobile screens down to `360px`). Use `lucide-react` for icons.
- **Offline Storage & PWA:**
  - `idb` (IndexedDB wrapper) storing profiles, attempts, skill Elo ratings, cached packs, and sync queues; clean initialization with clearly badged **Demo Cohort Seed Data** (so the Teacher Dashboard looks rich immediately, with a 1-click *"Reset to Clean State"* button).
  - Real `manifest.json` + lightweight Service Worker caching app shell & JSON packs for genuine offline reload.
- **OMR / QR / OCR:**
  - Pure TypeScript HTML5 `<canvas>` OMR engine (detects corner alignment squares + samples bubble fill density across multiple-choice grids and visualizes detected circles green/red) + `jsQR` for pseudonym QR decoding.
  - Printable PDF via crisp `@media print` A4 stylesheet + `jspdf` / `qrcode` generation so worksheets download or print cleanly on 1 click.
  - Lightweight client OCR via `tesseract.js` (lazy-loaded with graceful fallback & pre-loaded textbook photo sample).
- **Optional Live LLM Backend Route (`/api/socratic`, `/api/generate-pack`, `/api/grade-open`):**
  - Clean Next.js Route Handlers supporting OpenAI-compatible APIs OR local **Ollama** (`http://localhost:11434`, e.g., `qwen2.5` / `gemma2` / `qolda`) via user-provided Settings or `.env.local` — with **automatic instant fallback** to the deterministic offline Socratic FSM engine whenever offline or unconfigured.
  - Enforce server-side & client-side Socratic guardrails (system prompt + output validator checking that no direct answer option is leaked!).

---

## 4. CREATIVITY & FREESTYLING INVITATION
You are encouraged to **think outside the box and add creative, high-impact polish & bonus features** of your own liking that elevate this into an unforgettable award-winning product — as long as they stay tightly aligned with grades 7–9 functional literacy, offline reliability, and zero clutter. Ideas you may freely add or adapt:
- *Smart Reading Pacer / Bionic or Focus-Line Ruler* for students with attention/dyslexia struggles;
- *Interactive "Trap Autopsy" Replay* showing why 60% of students picked a tempting wrong distractor;
- *Live "Judge Challenge Card"* button in Demo Mode so hackathon judges in QCS can scan a screen QR or solve a 60-second A4 sheet and watch their live score hit the heatmap;
- *Micro-sound / tactile haptic feedback* (muteable);
- Clean *ASTANA/AKMOLA Geo-Impact Mini-Map* on the Scaling view.

---

## 5. STEP-BY-STEP EXECUTION & VERIFICATION CONTRACT
Execute everything autonomously from start to finish:
1. **Plan & Scaffold:** Initialize the Next.js + TypeScript + Tailwind project cleanly; set up strict types, i18n dictionary (`kz`, `ru`, `en`), rich local content packs (`6+` bilingual packs with full 3-step PISA+Math tasks, evidence spans, bilingual glossaries, 3 complexity levels, and 3–4 rung Socratic hint ladders), and IndexedDB persistence.
2. **Build All Modules:**
   - Student Socratic Workspace (Evidence-Highlight + Anti-Cheat Chat/Ladder + Complexity Slider + Dictionary + TTS + `TilDose` Voice Retelling + `WordTrain` + `MazeReader` + `Debate` + `GrowthMeter` + Multi-Profile Skill Tree).
   - Classroom Projector & `EduQuiz` Live Mode.
   - Rural Print & OMR Scan Suite (`Парақ`/`Түсін` PDF/Print generator + real Canvas OMR/QR Scanner + 1-click sample scanned sheet images + `Құрал` Textbook OCR-to-Pack Studio).
   - Teacher Command Center (Heatmap, Distractor Traps, `KomekPeer` Pairing + 5-min script, 15-min Lesson Intervention Plan, Twin-Classes Pilot Dashboard, `<5 KB` QR/SMS Sync, WhatsApp Parent Report, CSV Export).
   - Top-bar **Offline Airplane Simulator + Network Byte Monitor** + **Rule 6.3 AI/Open-Source Disclosure Modal**.
3. **Verify Rigorously (Do NOT skip!):**
   - Run `npx tsc --noEmit` and `npm run build` — fix every single TypeScript, ESLint, Service Worker, or SSR/hydration error (`typeof window !== 'undefined'`).
   - Start the production/dev server and test ALL critical flows in a real headless browser / Playwright / curl check:
     - Trilingual switching (`KZ` / `RU` / `EN`) with zero missing keys;
     - Student solving a 3-step pack (`First Prove` span highlight → wrong attempt → Socratic hint ladder → refusal when asking "give me the answer" → math-in-text step → mastery Elo update);
     - Switching **Airplane Mode ON** (`offline` context) and reloading/completing a session with `0` failed blocking UI states;
     - Running the **OMR + QR Scanner** on the built-in sample scanned sheet image and verifying bubble auto-grading + heatmap update;
     - Generating `<5 KB` QR/SMS sync payload and `KomekPeer` pairs;
     - Checking mobile viewport (`375x812`) and desktop (`1440x900`) for zero overflow/clipping.
4. **Deliver:** Clean `README.md` with setup, `.env.example` (optional LLM/Ollama config), architecture diagram, and a 5-minute QCS stage demo script, plus a concise summary of all verified test outputs.

Begin building immediately. Do not stop at mocks or half-implemented placeholders — deliver a complete, verified, award-winning product.
```

---

### Как выжать максимум прямо к защите (краткая шпаргалка):
1. Запускайте вашего кодинг-агента **этим одним промптом** (при желании пропишите в `.env.local` ключ к вашему LLM/OpenAI/Gemini или локальному `Ollama` — но благодаря встроенному офлайн-ядру демо сработает безупречно даже без единого ключа).
2. После сборки сделайте **3 реальные вещи перед финалом**:
   * распечатайте прямо из приложения 3–5 бумажных листов **«Парақ»** (про текст об Астане или Есиле) и дайте жюри на финале в QCS их решить + отсканируйте камерой в реальном времени;
   * проверьте на реальных 5–10 школьниках (младшие братья/сёстры, друзья 7–9 кл) входную и выходную 5-минутную диагностику (`GrowthMeter`), чтобы показать в слайдах честную измеренную дельту;
   * на самом питче **физически переведите ноутбук/телефон в авиарежим** прямо перед жюри — и пройдите 3-шаговый цикл с нуля байт трафика!
