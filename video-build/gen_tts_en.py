#!/usr/bin/env python3
"""Generate English TTS narration for the WAICY 2026 videos.

Two scripts (demo + presentation), one beat per WAV:
  audio-en/<video>/<beat>.mp3 + .wav, manifest.json with durations.

Voices: en-US-AriaNeural (primary), en-US-GuyNeural (fallback).
The single Kazakh manifesto line uses kk-KZ-DauletNeural so Kazakh
is heard in a Kazakh voice (WAICY brief requirement).
Loudness target is applied later by the video builder (loudnorm -16 LUFS).

Run: python3 video-build/gen_tts_en.py
"""

from __future__ import annotations

import asyncio
import json
import subprocess
from pathlib import Path

import edge_tts

BASE = Path(__file__).resolve().parent
AUDIO = BASE / "audio-en"

VOICE_PRIMARY = "en-US-AriaNeural"
VOICE_FALLBACK = "en-US-GuyNeural"
VOICE_KK = "kk-KZ-DauletNeural"
RATE = "+8%"
MAX_ATTEMPTS = 4
RETRY_SLEEP = 2.0

# ---------------- DEMO VIDEO (~2:25) ----------------
DEMO: list[tuple[str, str, str]] = [
    ("d01_intro",
     "en",
     "This is OqyLab — a reading trainer for grades seven to nine, built around one rule: "
     "prove it first, then answer."),
    ("d02_library",
     "en",
     "The library holds twenty-two texts about real life in Kazakhstan: heating bills, bus "
     "timetables, the return of the Aral Sea. Every text works in Kazakh, Russian, and English."),
    ("d03_evidence",
     "en",
     "A student opens a text. Step one is not the answer — it is the proof: mark the sentences "
     "that answer the question."),
    ("d04_answer",
     "en",
     "Then comes the answer, with an honest confidence choice: just guessing, I think so, or sure."),
    ("d05_wrong",
     "en",
     "A wrong pick does not reveal the right option. The trap is explained — here, a near "
     "detail: nineteen sixty is the area of the sea, not the dam. And a prove cycle starts."),
    ("d06_hints",
     "en",
     "The hint ladder has three rungs. Every rung shows where to look — never the answer. "
     "Automated tests check every text in all three languages: zero leaks."),
    ("d07_prove",
     "en",
     "The student finds the exact fragment, the answer counts, and the reason completes the "
     "proof. The stamp reads: proved."),
    ("d08_offline",
     "en",
     "Now watch this. Airplane mode: on. The app keeps working — every text, every task, all "
     "progress — in sixty-eight kilobytes, gzipped. Measured, not promised."),
    ("d09_teacher",
     "en",
     "The teacher sees a class heatmap across three skills, confident misconceptions first, a "
     "ranking of traps, and tomorrow's lesson plan. Paper sheets? One photo — the offline "
     "scanner reads them. No names, ever."),
    ("d10_close",
     "en",
     "Our manifesto says it best. We do not read for you — we teach you to understand."),
    ("d11_kk",
     "kk",
     "Біз сен үшін оқымаймыз. Біз сені оқуға үйретеміз."),
    ("d12_end",
     "en",
     "OqyLab. Team The Valkyries. Thank you!"),
]

# ---------------- PRESENTATION VIDEO (~2:40) ----------------
PITCH: list[tuple[str, str, str]] = [
    ("p01_title",
     "en",
     "OqyLab. Prove it first — then answer. Team The Valkyries, for WAICY 2026."),
    ("p02_problem",
     "en",
     "The problem. In PISA twenty twenty-five, only thirty-six percent of fifteen-year-olds in "
     "Kazakhstan reached the baseline level in reading — below the OECD average. And as of early "
     "twenty twenty-four, roughly a third of the country's schools still had no high-speed "
     "internet. A normal test cannot tell understood from guessed."),
    ("p03_gap",
     "en",
     "Why is it unsolved? Paper tests cannot see the difference. Online courses need the "
     "network. And a plain A I chatbot simply hands over the answer."),
    ("p04_solution",
     "en",
     "Our solution: the evidence machine. Mark the proof, give the answer, explain why. No "
     "proof — no credit. A wrong answer locks the option and starts a prove cycle instead."),
    ("p05_student",
     "en",
     "This is the real app. The student path: evidence, answer, trap, hint ladder, proof — "
     "and the proved stamp."),
    ("p06_teacher",
     "en",
     "The teacher cockpit: a heatmap by skill, confident misconceptions, trap ranking, and "
     "printable sheets. A I drafts new texts — a teacher must approve them."),
    ("p07_offline",
     "en",
     "Offline by design. Sixty-eight kilobytes gzipped. Airplane mode on — the lesson continues."),
    ("p08_ai",
     "en",
     "How the A I works. The language model runs only on the server, for Socratic hints, "
     "drafts, and a blind quality solver. A leak-stop filter blocks any hint that contains "
     "the answer. In our ablation, a plain chatbot revealed the answer in nine of twelve "
     "cases. Through the OqyLab gate: zero."),
    ("p09_evidence",
     "en",
     "Measured, honestly. Five hundred simulated students: our engine is two point six times "
     "more accurate than plain-answer scoring, and it does not inflate mastered. Zero leaks "
     "across all texts and languages. Thirty-six of thirty-six jailbreak prompts refused. "
     "Children are pseudonymous — no names ever go to the A I. These are simulations, "
     "labelled as such. No pilot has been run yet."),
    ("p10_team",
     "en",
     "Team The Valkyries. Emir Bakhtbek from Shymkent — captain and coder. Alikhan Dalikhan "
     "and Mardan Myrzakhmet from Astana — coders and designers. Next: a consent-based school "
     "pilot. We do not read for the student — we teach them to understand. Thank you."),
]


async def synth(text: str, voice: str, out: Path) -> None:
    communicate = edge_tts.Communicate(text=text, voice=voice, rate=RATE)
    await communicate.save(str(out))


async def synth_beat(beat: str, lang: str, text: str, mp3: Path) -> str:
    voices = [VOICE_KK] if lang == "kk" else [VOICE_PRIMARY, VOICE_FALLBACK]
    last: Exception | None = None
    for voice in voices:
        for attempt in range(1, MAX_ATTEMPTS + 1):
            try:
                await synth(text, voice, mp3)
                size = mp3.stat().st_size
                if size < 2048:
                    raise RuntimeError(f"suspiciously small mp3 ({size} bytes)")
                return voice
            except Exception as exc:
                last = exc
                print(f"  [retry] {beat} attempt {attempt} voice={voice}: {type(exc).__name__}", flush=True)
                if attempt < MAX_ATTEMPTS:
                    await asyncio.sleep(RETRY_SLEEP)
    raise RuntimeError(f"{beat}: synthesis failed: {last}")


def probe_duration(wav: Path) -> float:
    r = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "default=noprint_wrappers=1:nokey=1", str(wav)],
        capture_output=True, text=True)
    return float(r.stdout.strip())


async def build(script: list[tuple[str, str, str]], out_dir: Path) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    manifest_beats = []
    total = 0.0
    for beat, lang, text in script:
        mp3 = out_dir / f"{beat}.mp3"
        wav = out_dir / f"{beat}.wav"
        voice = await synth_beat(beat, lang, text, mp3)
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(mp3),
                        "-ar", "48000", "-ac", "1", str(wav)], check=True)
        dur = probe_duration(wav)
        total += dur
        manifest_beats.append({"id": beat, "lang": lang, "voice": voice,
                               "wav": f"audio-en/{out_dir.name}/{beat}.wav",
                               "duration": round(dur, 3)})
        print(f"  {beat}: {dur:6.2f}s  ({voice})")
    (out_dir / "manifest.json").write_text(
        json.dumps({"beats": manifest_beats, "total_speech_sec": round(total, 3)},
                   ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"== {out_dir.name}: {len(manifest_beats)} beats, {total:.1f}s speech")


async def main() -> None:
    await build(DEMO, AUDIO / "demo")
    await build(PITCH, AUDIO / "pitch")


if __name__ == "__main__":
    asyncio.run(main())
