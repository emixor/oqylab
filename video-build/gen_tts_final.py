#!/usr/bin/env python3
"""Final WAICY video narration (v3) — DeepGram Aura-2 TTS + nova-3 STT
word timestamps for perfectly synced captions.

Outputs (video-build/audio-final/):
  {video}/{beat}.wav        48kHz mono narration
  {video}/{beat}.words.json [{word, start, end}, ...]
  {video}/manifest.json     beats with durations + word timings

Kazakh line uses edge-tts kk-KZ-DauletNeural (DeepGram has no kk voice);
its caption timing is estimated from character proportions.

Run: python3 video-build/gen_tts_final.py
"""

from __future__ import annotations

import asyncio
import shutil
import json
import subprocess
import urllib.request
from pathlib import Path

BASE = Path(__file__).resolve().parent
OUT = BASE / "audio-final"
ENV = (BASE.parent / ".env").read_text()

def env(key: str) -> str:
    for line in ENV.splitlines():
        if line.startswith(key + "="):
            return line.split("=", 1)[1].strip().strip('"')
    raise KeyError(key)

DG_KEY = env("DEEPGRAM_API_KEY")
TTS_MODEL = "aura-2-thalia-en"
STT_MODEL = "nova-3"

# ---------------- scripts ----------------
DEMO: list[tuple[str, str, str]] = [
    ("d01_intro", "en",
     "This is OqyLab — a reading trainer for grades seven to nine, built around one rule: "
     "prove it first, then answer."),
    ("d02_library", "en",
     "The library holds twenty-two texts about real life in Kazakhstan: heating bills, bus "
     "timetables, the return of the Aral Sea. Every text works in Kazakh, Russian, and English."),
    ("d03_evidence", "en",
     "A student opens a text. Step one is not the answer — it is the proof: mark the sentences "
     "that answer the question."),
    ("d04_answer", "en",
     "Then comes the answer, with an honest confidence choice: just guessing, I think so, or sure."),
    ("d05_wrong", "en",
     "A wrong pick does not reveal the right option. The trap is explained — here, a near "
     "detail: nineteen sixty is the area of the sea, not the dam. And a prove cycle starts."),
    ("d06_hints", "en",
     "The hint ladder has three rungs. Every rung shows where to look — never the answer. "
     "Automated tests check every text in all three languages: zero leaks."),
    ("d07_prove", "en",
     "The student finds the exact fragment, the answer counts, and the reason completes the "
     "proof. The stamp reads: proved."),
    ("d08_offline", "en",
     "Now watch this. Airplane mode: on. The app keeps working — every text, every task, all "
     "progress — in sixty-nine kilobytes, gzipped. Measured, not promised."),
    ("d09_teacher", "en",
     "The teacher sees a class heatmap across three skills, confident misconceptions first, a "
     "ranking of traps, and tomorrow's lesson plan. Paper sheets? One photo — the offline "
     "scanner reads them. No names, ever."),
    ("d09b_agent", "en",
     "And the tutor is agentic. It plans, then calls real tools — searching the live web, "
     "reading sources, using connected services — and it can even run the app for you, "
     "through a permission-checked action API. Watch it search the web for the very dam "
     "from our text."),
    ("d10_close", "en",
     "Our manifesto says it best. We do not read for you — we teach you to understand."),
    ("d11_kk", "kk",
     "Біз сен үшін оқымаймыз. Біз сені оқуға үйретеміз."),
    ("d12_end", "en",
     "OqyLab. Team The Valkyries. Thank you!"),
]

PITCH: list[tuple[str, str, str]] = [
    ("p01_title", "en",
     "OqyLab. Prove it first — then answer. Team The Valkyries, for WAICY 2026."),
    ("p02_problem", "en",
     "The problem. In PISA twenty twenty-five, only thirty-six percent of fifteen-year-olds in "
     "Kazakhstan reached the baseline level in reading — below the OECD average. And as of early "
     "twenty twenty-four, roughly a third of the country's schools still had no high-speed "
     "internet. A normal test cannot tell understood from guessed."),
    ("p03_gap", "en",
     "Why is it unsolved? Paper tests cannot see the difference. Online courses need the "
     "network. And a plain A I chatbot simply hands over the answer."),
    ("p04_solution", "en",
     "Our solution: the evidence machine. Mark the proof, give the answer, explain why. No "
     "proof — no credit. A wrong answer locks the option and starts a prove cycle instead."),
    ("p05_student", "en",
     "This is the real app. The student path: evidence, answer, trap, hint ladder, proof — "
     "and the proved stamp."),
    ("p06_teacher", "en",
     "The teacher cockpit: a heatmap by skill, confident misconceptions, trap ranking, and "
     "printable sheets. A I drafts new texts — a teacher must approve them."),
    ("p07_offline", "en",
     "Offline by design. Sixty-nine kilobytes gzipped. Airplane mode on — the lesson continues."),
    ("p08_ai", "en",
     "How the A I works. Language models run server-side: Socratic hints, teacher drafts, a "
     "blind quality solver — and an agentic tutor that searches the web, connects to services, "
     "and can drive the app itself. A leak-stop filter blocks any hint that contains the "
     "answer. Cloud first, then local runtimes like Ollama, then offline banks — a fallback "
     "chain that never breaks a lesson. In our ablation, a plain chatbot revealed the answer "
     "in nine of twelve cases. Through the OqyLab gate: zero."),
    ("p09_evidence", "en",
     "Measured, honestly. Five hundred simulated students: our engine is two point six times "
     "more accurate than plain-answer scoring, and it does not inflate mastered. Zero leaks "
     "across all texts and languages. Thirty-six of thirty-six jailbreak prompts refused. "
     "Children are pseudonymous — no names ever go to the A I. These are simulations, "
     "labelled as such. No pilot has been run yet."),
    ("p10_team", "en",
     "Team The Valkyries. Emir Bakhtbek from Shymkent — captain and coder. Alikhan Dalikhan "
     "and Mardan Myrzakhmet from Astana — coders and designers. Next: a consent-based school "
     "pilot. We do not read for the student — we teach them to understand. Thank you."),
]


def dg_tts(text: str, out_wav: Path) -> None:
    url = (f"https://api.deepgram.com/v1/speak?model={TTS_MODEL}"
           "&encoding=linear16&container=wav&sample_rate=24000")
    req = urllib.request.Request(
        url,
        data=json.dumps({"text": text}).encode(),
        headers={
            "Authorization": f"Token {DG_KEY}",
            "Content-Type": "application/json",
        },
    )
    with urllib.request.urlopen(req, timeout=60) as r:
        out_wav.write_bytes(r.read())


def dg_stt_words(wav: Path, text: str) -> list[dict]:
    """Word timings via Deepgram STT on our own TTS audio."""
    url = f"https://api.deepgram.com/v1/listen?model={STT_MODEL}&smart_format=false"
    req = urllib.request.Request(
        url,
        data=wav.read_bytes(),
        headers={
            "Authorization": f"Token {DG_KEY}",
            "Content-Type": "audio/wav",
        },
    )
    with urllib.request.urlopen(req, timeout=60) as r:
        res = json.load(r)
    try:
        words = res["results"]["channels"][0]["alternatives"][0]["words"]
    except (KeyError, IndexError):
        raise RuntimeError(f"STT no words: {json.dumps(res)[:200]}")
    out = []
    for w in words:
        out.append({
            "word": w.get("punctuated_word") or w["word"],
            "start": round(w["start"], 3),
            "end": round(w["end"], 3),
        })
    if len(out) == 0:
        raise RuntimeError("STT returned zero words")
    return out


def est_words_kk(text: str, dur: float) -> list[dict]:
    """Proportional estimate for the Kazakh line (no kk STT)."""
    chars = [c for c in text if not c.isspace()]
    total = len(chars)
    t = 0.06
    out = []
    cur = ""
    for ch in text:
        if ch.isspace():
            if cur:
                out.append((cur, len(cur)))
                cur = ""
        else:
            cur += ch
    if cur:
        out.append((cur, len(cur)))
    words = []
    cum = 0.0
    speech = dur - 0.12
    for i, (w, ln) in enumerate(out):
        start = cum
        end = cum + ln / total * speech
        cum = end
        words.append({"word": w, "start": round(start, 3), "end": round(min(end, dur), 3)})
    return words


def probe_duration(wav: Path) -> float:
    r = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "default=noprint_wrappers=1:nokey=1", str(wav)],
        capture_output=True, text=True)
    return float(r.stdout.strip())


async def edge_kk(text: str, out_mp3: Path) -> None:
    try:
        import edge_tts
    except ModuleNotFoundError:
        raise FileNotFoundError("NO_EDGE_TTS")
    communicate = edge_tts.Communicate(text=text, voice="kk-KZ-DauletNeural", rate="+8%")
    await communicate.save(str(out_mp3))


def build(script, video: str) -> None:
    vdir = OUT / video
    vdir.mkdir(parents=True, exist_ok=True)
    beats = []
    total = 0.0
    for beat, lang, text in script:
        wav = vdir / f"{beat}.wav"
        words_path = vdir / f"{beat}.words.json"
        if lang == "en":
            if not wav.exists() or wav.stat().st_size < 4000:
                dg_tts(text, wav)
                print(f"  {beat}: TTS ok ({wav.stat().st_size} bytes)", flush=True)
            if not words_path.exists():
                words = dg_stt_words(wav, text)
                words_path.write_text(json.dumps(words, ensure_ascii=False))
        else:
            mp3 = vdir / f"{beat}.mp3"
            if not wav.exists() or wav.stat().st_size < 4000:
                try:
                    asyncio.run(edge_kk(text, mp3))
                    subprocess.run(
                        ["ffmpeg", "-y", "-v", "error", "-i", str(mp3),
                         "-ar", "48000", "-ac", "1", str(wav)], check=True)
                except FileNotFoundError:
                    # reuse the previous session's kk wav (same line, same voice)
                    legacy = BASE / "audio-en" / video / f"{beat}.wav"
                    shutil.copy(legacy, wav)
                    print(f"  {beat}: reused legacy edge-tts wav", flush=True)
            if not words_path.exists():
                d = probe_duration(wav)
                words_path.write_text(json.dumps(est_words_kk(text, d), ensure_ascii=False))
        # normalize to 48k mono
        norm = vdir / f"{beat}.48k.wav"
        subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-i", str(wav),
             "-ar", "48000", "-ac", "1", str(norm)], check=True)
        norm.replace(wav)
        dur = probe_duration(wav)
        total += dur
        words = json.loads(words_path.read_text())
        beats.append({"id": beat, "lang": lang, "duration": round(dur, 3), "words": words})
        print(f"  {beat}: {dur:6.2f}s  {len(words)} words", flush=True)
    (vdir / "manifest.json").write_text(
        json.dumps({"beats": beats, "total_speech_sec": round(total, 3)},
                   ensure_ascii=False, indent=1))
    print(f"== {video}: {len(beats)} beats, {total:.1f}s speech", flush=True)


def main() -> None:
    print("== DEMO ==", flush=True)
    build(DEMO, "demo")
    print("== PITCH ==", flush=True)
    build(PITCH, "pitch")


if __name__ == "__main__":
    main()
