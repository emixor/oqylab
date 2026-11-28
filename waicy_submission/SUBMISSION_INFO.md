# WAICY 2026 — OqyLab Submission Information

**Track:** Main — AI Showcase · **Category:** High · **Team:** The Valkyries
(Folder: `Main_High_OqyLab`)

---

## Project Name

**OqyLab** — *Prove it, then answer it*

---

## Project Description (203 / 250 words)

OqyLab is an offline-first reading-comprehension trainer for grades 7-9 in
Kazakhstan, built around one rule: prove it, then answer it. Before an answer
counts, the student must highlight the exact sentence that supports it. A wrong
choice never reveals the right option — it triggers a proof cycle with a
three-step hint ladder, so guessing is never rewarded. A θ-IRT engine scores
three skills (finding information, making sense, evaluating), separates
“understood” from “guessed”, and adapts difficulty. An agentic AI tutor
coaches each learner: it can search the web, read sources, use connected
services through MCP, and operate the app itself on request — while a
server-side guard ensures it never reveals answers. The teacher cockpit turns
results into a class heatmap, a ranking of thinking traps, tomorrow's groups
and printable sheets; a paper mode with QR pseudonyms and an offline OMR
scanner covers zero-connectivity classrooms. The whole app is a PWA that keeps
working offline in a 69 KB (gzip) shell; AI calls fall back from cloud to
local model runtimes (Ollama, llama.cpp, vLLM and more). Students are
pseudonymous by design. The team designed the pedagogy, the evidence gate,
the offline architecture and the Kazakh/Russian/English content bank, and
measured the engine in simulation.

---

## AI Usage Explanation (239 / 250 words)

OqyLab uses AI in four server-side places. (1) Socratic hints: when a student
asks for help, a large language model proposes leading questions — never the
answer; a leak-stop filter we built rejects any hint containing the answer's
distinctive words or numbers. (2) A reading-pack generator: the model drafts
new texts and questions that must pass the same schema and quality gates as
our seed bank before a teacher can publish them. (3) A blind quality solver:
the model tries to “cheat” each pack without reading it, to detect guessable
items. (4) An agentic tutor: a tool-calling agent that searches the web,
reads pages, connects to external services via MCP, and performs in-app
actions through a permission-checked action API. All AI runs through a
fallback chain we designed — cloud API first, then local runtimes such as
Ollama or llama.cpp, then deterministic offline banks — so lessons never
depend on the network. The team designed, built and measured ourselves: the
evidence-first interaction model; the θ-IRT engine with the proof gate; the
leak-stop guard and its tests; the agent tool registry; the deterministic
OMR scanner; the offline PWA architecture; the 22-text content bank with
automated quality audits; and a 500-student simulation showing
evidence-gated scoring is 2.6× more accurate than plain-answer scoring.
Third-party components: the GLM language model (via API) and neural TTS
voices. AI coding assistants helped write boilerplate code; all design
decisions, pedagogy and measurements are the team's own.

---

## 6-Minute Video (both ≤ 3:00, English narration, burned-in English subtitles + .srt sidecars)

### 3-Minute Presentation Video — `Main_High_OqyLab_PresentationVideo.mp4` (2:42)

10 animated slides (Ken Burns motion, progress bar, music bed), narrated in
English, subtitled in English. Structure:

| Time | Beat | Content |
|------|------|---------|
| 0:00–0:07 | Title | OqyLab — prove it first, then answer. Team The Valkyries. |
| 0:07–0:28 | The problem | PISA-2025: only 36% of 15-year-olds in Kazakhstan reach baseline reading (below the OECD average); ~1/3 of schools lack high-speed internet; a normal test cannot tell understood from guessed. |
| 0:28–0:38 | Why unsolved | Paper tests can't see it; online courses need the network; a plain AI chatbot just hands over the answer. |
| 0:38–0:51 | Our solution | The evidence machine: mark the proof → answer → explain why; no proof, no credit; wrong answers lock and trigger a proof cycle. |
| 0:51–1:01 | Student path | Real app screens: evidence, answer, trap, hint ladder, PROVED stamp. |
| 1:01–1:13 | Teacher cockpit | Heatmap by skill, confident misconceptions, trap ranking, printable sheets; AI drafts — teacher approves. |
| 1:13–1:20 | Offline by design | 69 KB gzipped; airplane mode on — the lesson continues. |
| 1:20–1:53 | How the AI works | Server-side LLM for Socratic hints, drafts, blind solver + agentic tutor (web search, MCP, app control); leak-stop filter; cloud → local runtimes → offline banks fallback chain; ablation 9/12 vs 0 leaks. |
| 1:53–2:19 | Measured, honestly | 500-student simulation: 2.6× more accurate; zero leaks; 36/36 jailbreaks refused; pseudonymous children; labelled simulations; no pilot yet. |
| 2:19–2:42 | Team & close | The Valkyries (Emir Bakhtbek — captain, Shymkent; Alikhan Dalikhan, Mardan Myrzakhmet — Astana); next: consent-based pilot. |

### 3-Minute Demo Video — `Main_High_OqyLab_DemoVideo.mp4` (2:12)

A **live screen recording** of the real app (English UI, WAICY judge mode)
with an animated cursor, English narration, burned-in subtitles, progress
bar and music bed. Structure:

| Time | Beat | Shown live |
|------|------|------------|
| 0:00–0:08 | Intro | Onboarding, language selection (Kazakh / Russian / English). |
| 0:08–0:21 | Library | 22 real-life texts about Kazakhstan; scrolling the grid. |
| 0:21–0:29 | Evidence step | "Aral Sea: Return of the Water" opens; sentence highlighted as proof. |
| 0:29–0:36 | Answer + confidence | "To the answer" → options + honest confidence choice (just guessing / I think so / sure). |
| 0:36–0:50 | Wrong answer → trap card | Wrong pick does NOT reveal the right option; near-detail trap explained; prove cycle starts. |
| 0:50–1:01 | Hint ladder | Three rungs that show where to look — never the answer. |
| 1:01–1:09 | Proof + stamp | Correct fragment selected, reason picked, **PROVED** stamp. |
| 1:09–1:24 | Offline | Airplane mode toggled ON; the app keeps working; another text opened with zero network. |
| 1:24–1:39 | Teacher cockpit | Demo class heatmap across 3 skills, confident misconceptions first, trap ranking, lesson plan, offline paper scanner; no names ever. |
| 1:39–1:56 | Agentic AI tutor | Agent mode: types a question, calls web search live (tool badges + sources), permission-checked app control. |
| 1:56–2:12 | Close | Manifesto line in Kazakh (subtitled in English), team sign-off. |

---

## Production pipeline (all scripts in `video-build/`, reproducible)

- **Narration:** DeepGram Aura-2 neural TTS (English), edge-tts Daulet (the
  Kazakh line) — `gen_tts_final.py`
- **Caption timing:** DeepGram nova-3 STT word timestamps, aligned to the
  original script words — burned in (ASS) + `.srt` sidecars
- **Live demo capture:** Playwright recording of the real running app with a
  custom animated cursor overlay — `record_demo.ts` (one continuous take,
  sliced by a logged action timeline)
- **Motion design:** Ken Burns zoompan on slides, progress bar, fade
  in/out, synthesized ambient music bed, −16 LUFS loudness master —
  `build_final_video.py`
- **Verification:** frame-exact A/V sync by construction; duration
  ffprobe-checked (132.0s / 161.7s ≤ 175s); AI video-understanding pass on
  contact sheets; ASR intelligibility pass on narration samples.

## Checklist (per WAICY guidebook)

- [x] `Main_High_OqyLab_Presentation.pdf` (10 slides)
- [x] `Main_High_OqyLab_Description.pdf` (description + AI usage, word counts checked)
- [x] `Main_High_OqyLab_PresentationVideo.mp4` — 2:42, English, subtitled
- [x] `Main_High_OqyLab_DemoVideo.mp4` — 2:12, English, subtitled, narrated
- [x] `Main_High_OqyLab_AdditionalMaterials/` (QA cheat sheet, eval report, architecture, README)
- [ ] Team fields in `submission_config.json` — **PLACEHOLDER, team must fill**
- [ ] Upload the folder to Google Drive, set sharing for the WAICY judges,
      submit via the Project Submission Form **before Nov 29, 2026, 5:00 PM ET**
