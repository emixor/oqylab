#!/usr/bin/env python3
"""Build the v0 WAICY submission package (safety net).

What v0 contains (all files get REPLACED by better versions in later phases):
  - Main_High_OqyLab_DemoVideo.mp4         existing 2:28 demo, EN subs burned
  - Main_High_OqyLab_PresentationVideo.mp4 same video as placeholder (has slides)
  - Main_High_OqyLab_Description.pdf       honest draft (word counts checked)
  - Main_High_OqyLab_Presentation.pdf      3-slide honest draft
  - AdditionalMaterials/README.md
Beat timings come from video-build/segments/plan.json (frame-exact build plan).
"""
from __future__ import annotations

import json
import shutil
import subprocess
from pathlib import Path

ROOT = Path("/home/z/my-project")
PLAN = ROOT / "video-build/segments/plan.json"
SRC_VIDEO = ROOT / "public/demo/oqylab-demo-video.mp4"
OUT = ROOT / "waicy_submission/Main_High_OqyLab"

# English translation of the Russian narration (video-build/gen_tts.py BEATS).
EN_BEATS: dict[str, list[str]] = {
    "b01_hook": [
        "Hi! We are Team Valkyries: Emir, Alikhan and Mardan.",
        "Our project is OqyLab — a functional-reading trainer",
        "for grades 7 to 9 that works fully offline.",
    ],
    "b02_problem": [
        "Only 36% of 15-year-olds in Kazakhstan reach the baseline",
        "level of reading — half the OECD average.",
        "504 schools have internet slower than 16 megabits.",
        "And a normal test cannot tell \u201cunderstood\u201d from \u201cguessed\u201d.",
    ],
    "b03_solution": [
        "Our rule: prove first — then answer.",
        "Find proof in the text, answer, explain why.",
        "An answer without proof does not count,",
        "and a mistake does not reveal the option — it starts the proof cycle.",
    ],
    "b04_demo_student": [
        "This is the real app.",
        "The student highlights evidence, answers, makes a mistake —",
        "the wrong option locks, the trap is explained,",
        "and the machine asks for proof. Proven — a \u201cPROVED\u201d stamp.",
    ],
    "b05_wifi_off": [
        "And now — watch closely.",
        "Look: my Wi-Fi... is OFF.",
        "And OqyLab still works: texts, tasks, progress — offline.",
        "Not a promise — measured: 68 kilobytes compressed.",
    ],
    "b06_demo_teacher": [
        "The teacher's room: a class heatmap across three skills,",
        "a trap ranking, and a \u201cwhat to do tomorrow\u201d card —",
        "lesson plan and printable sheet in one click.",
    ],
    "b07_features": [
        "13 sections inside: duels and a hall of fame, reading clubs,",
        "quizzes about Kazakhstan, an AI tutor, a family report,",
        "a district map, and games against thinking traps.",
        "All in Kazakh and Russian.",
    ],
    "b08_tech": [
        "The tech: PWA and Next.js. AI runs on the server only:",
        "hints, a text generator, blind quality checks.",
        "Children's names never go to the AI.",
        "A 500-student simulation: skill measurement is 2.6 times",
        "more accurate than a plain test.",
        "All content packs pass the quality gate.",
    ],
    "b09_team": [
        "Team Valkyries. Emir Bakhtbek from Shymkent —",
        "captain and coder. GitHub and LinkedIn: @emixor.",
        "Alikhan Dalikhan and Mardan Myrzakhmet from Astana —",
        "coders and designers.",
    ],
    "b10_final": [
        "We do not read for the student —",
        "we teach them to understand.",
        "Scan the QR — the trainer already works. OqyLab. Thank you!",
    ],
}


def fmt_ts(sec: float) -> str:
    ms = int(round(sec * 1000))
    h, ms = divmod(ms, 3600_000)
    m, ms = divmod(ms, 60_000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def build_srt(path: Path) -> None:
    plan = json.loads(PLAN.read_text())
    entries: list[tuple[float, float, str]] = []
    t = 0.0
    for beat in plan["beats"]:
        dur = beat["dur"]
        chunks = EN_BEATS[beat["id"]]
        # proportional split by chunk length
        weights = [len(c) for c in chunks]
        total_w = sum(weights)
        start = t
        for c, w in zip(chunks, weights):
            d = dur * w / total_w
            entries.append((start, min(start + d, t + dur), c))
            start += d
        t += dur
    lines = []
    for i, (a, b, text) in enumerate(entries, 1):
        lines.append(f"{i}\n{fmt_ts(a)} --> {fmt_ts(b)}\n{text}\n")
    path.write_text("\n".join(lines), encoding="utf-8")
    print(f"SRT: {len(entries)} cues -> {path}")


def burn_subs(src: Path, srt: Path, dst: Path) -> None:
    # libx default font must exist; DejaVu Sans is standard on Debian-based images
    vf = (
        f"subtitles={srt}:force_style='FontName=DejaVu Sans,FontSize=15,"
        f"PrimaryColour=&H00FFFFFF,OutlineColour=&H90000000,BorderStyle=1,"
        f"Outline=1.4,Shadow=0.6,MarginV=34'"
    )
    r = subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", str(src),
         "-vf", vf, "-c:v", "libx264", "-crf", "20", "-preset", "veryfast",
         "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart",
         str(dst)],
        capture_output=True, text=True,
    )
    if r.returncode != 0:
        raise RuntimeError(r.stderr[-2000:])
    d = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "default=noprint_wrappers=1:nokey=1", str(dst)],
        capture_output=True, text=True,
    ).stdout.strip()
    print(f"burned: {dst.name} duration={d}s size={dst.stat().st_size/1e6:.1f}MB")


def build_description_pdf(path: Path) -> None:
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.units import mm
    from reportlab.pdfgen import canvas

    description = (
        "OqyLab is an offline-first reading-comprehension trainer for grades 7-9 "
        "in Kazakhstan, built around one rule: prove it, then answer it. Students "
        "must highlight the exact sentence that supports their answer before the "
        "answer counts. A wrong choice does not reveal the right option — it "
        "triggers a proof cycle with a hint ladder, so guessing is never rewarded. "
        "The engine scores three skills (locate, interpret, evaluate) with a "
        "theta-IRT model gated by evidence, separates \u201cunderstood\u201d from "
        "\u201cguessed\u201d, and adapts item difficulty. A teacher cockpit turns "
        "results into a class heatmap, a ranking of thinking traps, ready-made "
        "groups for tomorrow's lesson and printable sheets. The whole app is a "
        "PWA that keeps working when the school Wi-Fi does not: every text, task "
        "and progress record is available offline in a package measured in tens "
        "of kilobytes. Students are pseudonymous by design (a generated code, "
        "never a real name), and AI features run server-side only. The team "
        "designed the pedagogy, the evidence gate, the offline architecture and "
        "the Kazakh/Russian content bank, and measured the engine in simulation."
    )
    ai_usage = (
        "OqyLab uses AI in three places, all server-side. (1) Socratic hint "
        "generation: when a student asks for help, a language model proposes "
        "leading questions — never the answer; a leak-stop filter rejects any "
        "hint that contains the answer's distinctive words or numbers. (2) A text "
        "generator that drafts new reading packs for teacher review; drafts pass "
        "the same schema and quality gates as the seed bank before a teacher can "
        "publish them. (3) A blind quality solver that attempts to \u201ccheat\u201d "
        "each pack without reading it, to detect guessable items. What the team "
        "designed, built and measured: the evidence-first interaction model, the "
        "theta-IRT skill engine with a proof gate, the hint leak-stop tests, the "
        "deterministic OMR sheet scanner, the offline PWA architecture, the "
        "Kazakh/Russian content bank and its automated QA (balance and "
        "length-cue audits), and a 500-student simulation comparing our engine "
        "with a plain-answer test. Third-party components: the GLM language "
        "model behind hints and generation (via API), and neural TTS voices for "
        "read-aloud. AI coding assistants helped write boilerplate code; all "
        "design decisions, pedagogy and measurements are the team's own."
    )
    wc1, wc2 = len(description.split()), len(ai_usage.split())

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
    y -= 10 * mm
    c.setFont("Helvetica", 10)
    c.drawString(25 * mm, y, "WAICY 2026 · AI Showcase Track · Category: High (PLACEHOLDER — confirm in submission_config.json)")
    y -= 8 * mm
    c.setFont("Helvetica-Bold", 12)
    c.drawString(25 * mm, y, f"Project Description ({wc1}/250 words)")
    y -= 7 * mm
    para(description, 25 * mm, w - 50 * mm, 10.5, 5.2 * mm)
    y -= 6 * mm
    c.setFont("Helvetica-Bold", 12)
    c.drawString(25 * mm, y, f"AI Usage Explanation ({wc2}/250 words)")
    y -= 7 * mm
    para(ai_usage, 25 * mm, w - 50 * mm, 10.5, 5.2 * mm)
    y -= 8 * mm
    c.setFont("Helvetica-Oblique", 9)
    c.drawString(25 * mm, y, "Team: [PLACEHOLDER — fill in submission_config.json: team name, members, school, grade].")
    c.showPage()
    c.save()
    print(f"description PDF: {wc1} + {wc2} words -> {path.name}")
    assert wc1 <= 250 and wc2 <= 250, "word limit exceeded"


def build_presentation_pdf(path: Path) -> None:
    from reportlab.lib.pagesizes import LANDSCAPE
    from reportlab.lib.units import mm
    from reportlab.pdfgen import canvas

    slides = [
        ("OqyLab — Prove it, then answer it",
         ["Team [PLACEHOLDER] · WAICY 2026 AI Showcase · High (placeholder)",
          "v0 deck — final 10-slide deck is being prepared"]),
        ("Problem",
         ["36% of 15-year-olds in Kazakhstan reach baseline reading (PISA)",
          "504 schools: internet below 16 Mbps",
          "A normal test cannot tell \u201cunderstood\u201d from \u201cguessed\u201d"]),
        ("Solution + AI",
         ["Evidence-first reading trainer, offline PWA, grades 7-9",
          "AI server-side only: Socratic hints with leak-stop, draft generator, blind solver",
          "500-student simulation: 2.6x more accurate than plain-answer scoring"]),
    ]
    c = canvas.Canvas(str(path), pagesize=LANDSCAPE)
    w, h = LANDSCAPE
    for title, bullets in slides:
        c.setFont("Helvetica-Bold", 30)
        c.drawString(25 * mm, h - 40 * mm, title)
        y = h - 70 * mm
        c.setFont("Helvetica", 17)
        for b in bullets:
            c.drawString(30 * mm, y, "\u2022 " + b)
            y -= 12 * mm
        c.setFont("Helvetica-Oblique", 10)
        c.drawString(25 * mm, 15 * mm, "v0 placeholder deck — replaced by the final deck before submission")
        c.showPage()
    c.save()
    print(f"presentation PDF (v0, {len(slides)} slides) -> {path.name}")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "Main_High_OqyLab_AdditionalMaterials").mkdir(exist_ok=True)
    srt = OUT / "v0_en.srt"
    build_srt(srt)
    burn_subs(SRC_VIDEO, srt, OUT / "Main_High_OqyLab_DemoVideo.mp4")
    shutil.copy(OUT / "Main_High_OqyLab_DemoVideo.mp4",
                OUT / "Main_High_OqyLab_PresentationVideo.mp4")
    build_description_pdf(OUT / "Main_High_OqyLab_Description.pdf")
    build_presentation_pdf(OUT / "Main_High_OqyLab_Presentation.pdf")
    (OUT / "Main_High_OqyLab_AdditionalMaterials/README.md").write_text(
        "# Additional materials\n\n"
        "- `QA_CHEAT_SHEET.md` — 25 likely judge questions with honest answers (in progress)\n"
        "- `EVAL_REPORT.md` — measured results from /evals (in progress)\n"
        "- `ARCHITECTURE.png` — system diagram (in progress)\n\n"
        "v0 safety-net package. Files are replaced by final versions before the deadline.\n",
        encoding="utf-8",
    )
    srt.unlink()
    print("v0 package done:", OUT)


if __name__ == "__main__":
    main()
