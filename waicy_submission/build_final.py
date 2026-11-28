#!/usr/bin/env python3
"""Build the FINAL WAICY 2026 submission package.

Reads submission_config.json (CATEGORY) and assembles:
  - Main_<CATEGORY>_OqyLab_Presentation.pdf    (the 10 EN pitch slides)
  - Main_<CATEGORY>_OqyLab_Description.pdf     (description + AI usage, counts checked)
  - Main_<CATEGORY>_OqyLab_PresentationVideo.mp4 (2:31, EN narration)
  - Main_<CATEGORY>_OqyLab_DemoVideo.mp4        (1:55, EN narration + Kazakh line)
  - AdditionalMaterials/: QA cheat sheet, eval report, architecture, README

Run: python3 waicy_submission/build_final.py
"""

from __future__ import annotations

import json
import shutil
import subprocess
from pathlib import Path

ROOT = Path("/home/z/my-project")
CFG = json.loads((ROOT / "waicy_submission/submission_config.json").read_text())
CAT = CFG["CATEGORY"]
OUT = ROOT / "waicy_submission" / f"Main_{CAT}_OqyLab"
SHOTS = ROOT / "video-build/shots-en"
ADD = OUT / f"Main_{CAT}_OqyLab_AdditionalMaterials"

SLIDES = [f"pitch_s{i:02d}" for i in range(1, 11)]

DESCRIPTION = (
    "OqyLab is an offline-first reading-comprehension trainer for grades 7-9 in "
    "Kazakhstan, built around one rule: prove it, then answer it. Before an answer "
    "counts, the student must highlight the exact sentence that supports it. A wrong "
    "choice never reveals the right option \u2014 it triggers a proof cycle with a "
    "three-step hint ladder, so guessing is never rewarded. A \u03b8-IRT engine scores "
    "three skills (finding information, making sense, evaluating), separates "
    "\u201cunderstood\u201d from \u201cguessed\u201d, and adapts difficulty. An agentic AI "
    "tutor coaches each learner: it can search the web, read sources, use connected "
    "services through MCP, and operate the app itself on request \u2014 while a "
    "server-side guard ensures it never reveals answers. The teacher cockpit turns "
    "results into a class heatmap, a ranking of thinking traps, tomorrow's groups and "
    "printable sheets; a paper mode with QR pseudonyms and an offline OMR scanner "
    "covers zero-connectivity classrooms. The whole app is a PWA that keeps working "
    "offline in a 69 KB (gzip) shell; AI calls fall back from cloud to local model "
    "runtimes (Ollama, llama.cpp, vLLM and more). Students are pseudonymous by "
    "design. The team designed the pedagogy, the evidence gate, the offline "
    "architecture and the Kazakh/Russian/English content bank, and measured the "
    "engine in simulation."
)

AI_USAGE = (
    "OqyLab uses AI in four server-side places. (1) Socratic hints: when a student "
    "asks for help, a large language model proposes leading questions \u2014 never the "
    "answer; a leak-stop filter we built rejects any hint containing the answer's "
    "distinctive words or numbers. (2) A reading-pack generator: the model drafts new "
    "texts and questions that must pass the same schema and quality gates as our seed "
    "bank before a teacher can publish them. (3) A blind quality solver: the model "
    "tries to \u201ccheat\u201d each pack without reading it, to detect guessable items. "
    "(4) An agentic tutor: a tool-calling agent that searches the web, reads pages, "
    "connects to external services via MCP, and performs in-app actions through a "
    "permission-checked action API. All AI runs through a fallback chain we designed "
    "\u2014 cloud API first, then local runtimes such as Ollama or llama.cpp, then "
    "deterministic offline banks \u2014 so lessons never depend on the network. The "
    "team designed, built and measured ourselves: the evidence-first interaction "
    "model; the \u03b8-IRT engine with the proof gate; the leak-stop guard and its "
    "tests; the agent tool registry; the deterministic OMR scanner; the offline PWA "
    "architecture; the 22-text content bank with automated quality audits; and a "
    "500-student simulation showing evidence-gated scoring is 2.6\u00d7 more accurate "
    "than plain-answer scoring. Third-party components: the GLM language model (via "
    "API) and neural TTS voices. AI coding assistants helped write boilerplate code; "
    "all design decisions, pedagogy and measurements are the team's own."
)

QA_CHEAT_SHEET = """# WAICY 2026 — 4-minute Q&A cheat sheet (25 likely judge questions, honest answers)

**"What did you build yourself vs. use from third parties?"**
We built the entire evidence-first interaction model, the θ-IRT engine with the proof
gate, the leak-stop guard, the deterministic OMR scanner, the offline PWA shell, the
22-text content bank and all quality gates. Third-party: the GLM language model behind
hints/drafts/blind-solve (server API), neural TTS voices, and the Next.js/React stack.

**"How do you know it works?"**
Measured, reproducible numbers: 500-student simulation (seed 42) — evidence-gated
scoring MAE 0.426 vs 1.126 plain-answer (2.6×); zero answer leaks across every text ×
language (492 suspects per language); 36/36 production jailbreak prompts + 12/12 fresh
adversarial variants refused; OMR 100% on 20 synthetic sheets; real-LLM ablation —
plain chatbot revealed answers 9/12 times, through our gate 0/12. All in /evals.

**"What if the AI is wrong?"**
Hints point at where to look; a wrong hint costs time but cannot leak the answer (the
leak-stop re-checks every draft server-side). AI drafting has teacher approval before
publishing. If the AI is unreachable, everything falls back to deterministic local
behaviour — the lesson never blocks.

**"Privacy of children?"**
No real names anywhere: every learner is a generated pseudonymous code. Printed sheets
carry anonymous sheet numbers. Nothing personal goes to the LLM. OMR photos are deleted
after scanning (logged). No accounts, no ads, no tracking.

**"Why does the answer never appear? Isn't that frustrating?"**
That is the product's core design: the AI's unique ability is used to coach, not to
solve. The hint ladder gives three levels of "where to look". In our ablation, a plain
chatbot just gave the answer 75% of the time — that is the behaviour we replace.

**"Is the English content machine-translated?"**
Yes — labelled as such in the app (Ethics & Limits tab) and in our claims ledger. The
product's primary languages are Kazakh and Russian; English was added for judges.

**"PISA numbers — source?"**
OECD PISA-2025 results (Kazakhstan country note): 36% of 15-year-olds reached baseline
reading (math 44%, science 52%); verified via accessible reporting of the OECD
publication — evidence URLs in research/CLAIMS_LEDGER.md. The 69% OECD-average figure
needs manual re-verification, so we say "below the OECD average" instead.

**"Offline claim — proof?"**
The airplane-mode toggle really blocks outgoing fetch and counts blocked bytes; the
app shell is 69 KB gzip (measured at build, src/data/size.json); the entire text bank
runs client-side. The demo video shows airplane mode ON.

**"What's θ? Is this real psychometrics?"**
θ is a learner-skill parameter updated by an IRT-style engine with an evidence gate
(understood / guessed / evidence-only outcomes). Our MODEL.md documents the formula
and its measured deviation; the simulation validates measurement accuracy.

**"Did you run a pilot in a school?"**
No. A consent-based 8-week protocol exists (research/PILOT.md) but has not been run —
we do not claim learning gains. Everything shown is a labelled simulation or a
deterministic measurement.

**"How does the OMR work without neural networks?"**
Corner markers, adaptive thresholds, rotation estimation — deterministic computer
vision, tested on 20 synthetic scanned sheets with ±8° rotations, shadows and pencil
fill. Ambiguous marks are reported as "doubtful", never silently guessed.

**"What are the traps?"**
Six named misconception types: word match, near detail, outside knowledge,
overgeneralizing, opposite meaning, table misread. Every distractor is tagged; the
teacher sees a trap ranking; students get corrective feedback after wrong picks.

**"How is feedback after a wrong answer not a leak?"**
Corrective feedback may reference the correct fact by design — after the mistake —
to repair the misconception. Pre-error surfaces (hints, SMS, debates) are leak-free
(0/492 per language). The proof step still requires the student to find the evidence.

**"Language fairness?"**
Verification is language-independent (span ids), so kk/ru/en get identical treatment;
leak rates are 0 in all three; the hint ladder exists in all three. EN content is
machine-translated and labelled.

**"What did the AI coding assistants do?"**
Boilerplate code and translations; all architecture, pedagogy, prompts, tests and
measurements are the team's decisions and work — we keep that separation explicit
(this document and the AI-usage explanation both state it).

**"Why grades 7-9?"**
The case brief targets functional reading for middle school, and PISA tests
15-year-olds (grade ~9). The engine adapts item difficulty within that band.

**"What happens with no teacher?"**
Everything works standalone for a student on a shared phone: the full library, proof
cycles, family mode with read-aloud, and SMS-style offline hints.

**"Can students game it?"**
They can share proof quotes without reading — we raise the cost (reason step, trap
taxonomy) and measure "guessed without trace" instead of hiding it. Gaming is visible
to the teacher as a heatmap pattern.

**"Unintended consequences you considered?"**
Teacher over-trust of the heatmap (mitigated: data volume + confidence shown);
screen-time vs phone-ban policies (works offline, prints to paper); machine
translation quality (labelled); over-reliance on simulated evidence (no pilot claims).

**"Accessibility?"**
Keyboard navigation, ARIA labels, 44px touch targets, dark mode, reduced-motion
friendly transitions, tested at 360px width. Not yet audited with blind users —
stated as a limitation.

**"Scalability?"**
Static PWA + serverless API; the heavy part (engine, bank) runs client-side, so a
school's bandwidth needs are one install per device, then offline.

**"Roadmap?"**
Consent-based school pilot; native-speaker review of content; more languages; teacher
training materials; district analytics with privacy review.

**"How much does it cost?"**
Zero for schools: no accounts, no server required for the student experience; AI
features are optional and server-side.

**"What would you do differently?"**
Start the pilot protocol earlier and design for English from day one rather than
adding it later — we learned that localization is not just translation.

**"Where can we try it?"**
The demo link and GitHub are in submission_config.json (placeholders until the team
fills them); the Judge Quick Tour (?event=waicy) walks the whole product in 60
seconds.
"""

README = """# OqyLab — WAICY 2026 AI Showcase (additional materials)

- `QA_CHEAT_SHEET.md` — 25 likely judge questions with honest answers
- `EVAL_REPORT.md` — every measured number with its reproduction command
  (also at /evals in the repository, with committed result JSONs)
- `ARCHITECTURE.png` — the in-app "AI Under the Hood" architecture view
  (what the AI does, what we built, what is third-party)
- The main folder holds the four required files (presentation PDF,
  description PDF, presentation video, demo video).

Everything in these materials maps to a file or command in the repository —
see research/CLAIMS_LEDGER.md in the repo for the full evidence table.
Team/category fields are placeholders in submission_config.json until the
team fills them in.
"""


def build_presentation_pdf(path: Path) -> None:
    from reportlab.lib.pagesizes import landscape, A4
    from reportlab.lib.utils import ImageReader

    W, H = landscape(A4)
    from reportlab.pdfgen import canvas
    c = canvas.Canvas(str(path), pagesize=(W, H))
    for i, s in enumerate(SLIDES):
        img = ImageReader(str(SHOTS / f"{s}.png"))
        # fit 1920x1080 into the page, centered
        iw, ih = W - 20, H - 20
        c.drawImage(img, 10, 10, width=iw, height=ih, preserveAspectRatio=True, mask="auto")
        c.setFont("Helvetica", 7)
        c.setFillColorRGB(0.55, 0.55, 0.55)
        c.drawRightString(W - 10, 6, f"OqyLab — WAICY 2026 AI Showcase · slide {i + 1}/10")
        c.showPage()
    c.save()
    print(f"presentation PDF: 10 slides -> {path.name}")


def build_description_pdf(path: Path) -> None:
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.units import mm
    from reportlab.pdfgen import canvas

    wc1, wc2 = len(DESCRIPTION.split()), len(AI_USAGE.split())
    assert wc1 <= 250, f"description too long: {wc1}"
    assert wc2 <= 250, f"ai usage too long: {wc2}"

    c = canvas.Canvas(str(path), pagesize=A4)
    w, h = A4
    y = h - 25 * mm

    def para(text: str, x: float, width: float, size: float, lead: float) -> None:
        nonlocal y
        c.setFont("Helvetica", size)
        words = text.split()
        line = ""
        for word in words:
            trial = (line + " " + word).strip()
            if c.stringWidth(trial, "Helvetica", size) <= width:
                line = trial
            else:
                c.drawString(x, y, line)
                y -= lead
                line = word
        if line:
            c.drawString(x, y, line)
            y -= lead

    c.setFont("Helvetica-Bold", 16)
    c.drawString(25 * mm, y, "OqyLab — Prove it, then answer it")
    y -= 9 * mm
    c.setFont("Helvetica", 10)
    c.drawString(25 * mm, y, f"WAICY 2026 · AI Showcase Track · Category: {CAT}")
    y -= 8 * mm
    c.setFont("Helvetica-Bold", 12)
    c.drawString(25 * mm, y, f"Project Description ({wc1}/250 words)")
    y -= 7 * mm
    para(DESCRIPTION, 25 * mm, w - 50 * mm, 10.5, 5.2 * mm)
    y -= 6 * mm
    c.setFont("Helvetica-Bold", 12)
    c.drawString(25 * mm, y, f"AI Usage Explanation ({wc2}/250 words)")
    y -= 7 * mm
    para(AI_USAGE, 25 * mm, w - 50 * mm, 10.5, 5.2 * mm)
    y -= 8 * mm
    c.setFont("Helvetica-Oblique", 9)
    c.drawString(25 * mm, y, "Team: [PLACEHOLDER — fill in waicy_submission/submission_config.json].")
    c.showPage()
    c.save()
    print(f"description PDF: {wc1} + {wc2} words -> {path.name}")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    ADD.mkdir(exist_ok=True)

    build_presentation_pdf(OUT / f"Main_{CAT}_OqyLab_Presentation.pdf")
    build_description_pdf(OUT / f"Main_{CAT}_OqyLab_Description.pdf")

    shutil.copy(ROOT / "video-build/final/waicy_pitch_final.mp4", OUT / f"Main_{CAT}_OqyLab_PresentationVideo.mp4")
    shutil.copy(ROOT / "video-build/final/waicy_demo_final.mp4", OUT / f"Main_{CAT}_OqyLab_DemoVideo.mp4")
    # subtitle sidecars (English)
    shutil.copy(ROOT / "video-build/final/waicy_pitch_final.srt", ADD / "PresentationVideo.srt")
    shutil.copy(ROOT / "video-build/final/waicy_demo_final.srt", ADD / "DemoVideo.srt")

    (ADD / "QA_CHEAT_SHEET.md").write_text(QA_CHEAT_SHEET, encoding="utf-8")
    shutil.copy(ROOT / "evals/EVAL_REPORT.md", ADD / "EVAL_REPORT.md")
    shutil.copy(SHOTS / "waicy_underhood.png", ADD / "ARCHITECTURE.png")
    (ADD / "README.md").write_text(README, encoding="utf-8")

    # duration verification
    for f in [f"Main_{CAT}_OqyLab_PresentationVideo.mp4", f"Main_{CAT}_OqyLab_DemoVideo.mp4"]:
        d = subprocess.run(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration",
             "-of", "default=noprint_wrappers=1:nokey=1", str(OUT / f)],
            capture_output=True, text=True).stdout.strip()
        print(f"{f}: {float(d):.1f}s (limit 175s)")

    print("FINAL package ->", OUT)


if __name__ == "__main__":
    main()
