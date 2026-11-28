#!/usr/bin/env python3
"""Generate Russian TTS narration for the Valkyries / Okylab demo video.

Pipeline per beat:
  1. Synthesize MP3 with edge-tts (ru-RU-SvetlanaNeural, rate +10%).
     Up to 3 attempts per voice with a 2 s sleep between attempts
     (NoAudioReceived and other errors are retried — they can be transient).
     If Svetlana keeps failing for a beat, retry with ru-RU-DmitryNeural.
  2. Convert MP3 -> WAV (48 000 Hz, mono) with ffmpeg.
  3. Measure WAV duration with ffprobe (format=duration).
  4. Volume-check with ffmpeg volumedetect; flag max < -20 dB or mean < -35 dB.

Then:
  - Write audio/manifest.json ({"beats": [...], "total_speech_sec": ...}).
  - Build audio/preview_full.wav: all beats concatenated with 0.6 s silence
    between them (concat demuxer + generated silence file).

Nothing in audio/ is deleted; only this project's own b*.mp3 / b*.wav /
manifest.json / preview_full.wav are (over)written.
"""

from __future__ import annotations

import asyncio
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

import edge_tts

BASE = Path(__file__).resolve().parent
AUDIO = BASE / "audio"

VOICE_PRIMARY = "ru-RU-SvetlanaNeural"
VOICE_FALLBACK = "ru-RU-DmitryNeural"
RATE = "+10%"
MAX_ATTEMPTS = 3
RETRY_SLEEP = 2.0

SUSPICIOUS_MAX_DB = -20.0
SUSPICIOUS_MEAN_DB = -35.0
GAP_SEC = 0.6

# (id, russian text)  — inner «» quotes are part of the narration.
BEATS: list[tuple[str, str]] = [
    ("b01_hook",
     "Салам! Мы — команда Валькирии: Эмир, Алихан и Мардан. Наш проект — Окылаб: "
     "тренажёр функционального чтения для седьмых–девятых классов, "
     "полностью работающий без интернета."),
    ("b02_problem",
     "Только тридцать шесть процентов пятнадцатилетних в Казахстане достигают "
     "базового уровня чтения — вдвое меньше среднего по ОЭСР. В пятистах четырёх "
     "школах связь ниже шестнадцати мегабит. А обычный тест не отличает «понял» "
     "от «угадал»."),
    ("b03_solution",
     "Наш принцип: сначала докажи — потом ответь. Найди в тексте доказательство, "
     "дай ответ, объясни, почему. Ответ без доказательства не засчитывается, "
     "а ошибка не раскрывает вариант — она запускает цикл доказательства."),
    ("b04_demo_student",
     "Это настоящее приложение. Ученик выделяет доказательство, отвечает, "
     "ошибается — неверный вариант отключается, ловушка объясняется, "
     "и машина просит доказать. Доказал — штамп «доказано»."),
    ("b05_wifi_off",
     "А теперь — внимание. Смотрите: мой вай-фай… выключен. А Окылаб работает: "
     "все тексты, все задачи, весь прогресс — офлайн. Это не обещание, "
     "а измерено: шестьдесят восемь килобайт в сжатом виде."),
    ("b06_demo_teacher",
     "Кабинет учителя: тепловая карта класса по трём навыкам, рейтинг ловушек "
     "и карточка «что делать завтра» — план урока и печатный лист одной кнопкой."),
    ("b07_features",
     "Внутри тринадцать разделов: дуэли и зал славы, клубы чтения, квизы "
     "о Казахстане, ИИ-репетитор, семейный отчёт, карта района и игры против "
     "ловушек мышления. Всё — на казахском и русском."),
    ("b08_tech",
     "Технологии: PWA и Next.js. Искусственный интеллект — только на сервере: "
     "подсказки, генератор текстов, слепая проверка качества. Имена детей "
     "никогда не уходят в ИИ. Симуляция пятисот учеников: точность оценки "
     "навыка — в два и шесть десятых раза выше обычного теста. Все "
     "четырнадцать пакетов контента проходят контроль."),
    ("b09_team",
     "Команда Валькирии. Бахтбек Эмир из Шымкента — капитан и кодер, "
     "его Гитхаб и ЛинкедИн — эмиксор. Далихан Алихан и Мырзахмет Мардан "
     "из Астаны — кодеры и дизайнеры."),
    ("b10_final",
     "Мы не читаем за ученика — мы учим его понимать. Сканируйте кью-ар — "
     "тренажёр уже работает. Окылаб. Рахмет!"),
]


def run(cmd: list[str]) -> subprocess.CompletedProcess:
    return subprocess.run(cmd, capture_output=True, text=True)


async def synthesize(text: str, voice: str, out_path: Path) -> None:
    communicate = edge_tts.Communicate(text=text, voice=voice, rate=RATE)
    await communicate.save(str(out_path))


async def synth_beat(beat_id: str, text: str, mp3_path: Path) -> tuple[str, list[str]]:
    """Synthesize one beat with retries + voice fallback.

    Returns (voice_used, notes). Raises if both voices exhaust all attempts.
    """
    notes: list[str] = []
    last_err: Exception | None = None

    for voice in (VOICE_PRIMARY, VOICE_FALLBACK):
        for attempt in range(1, MAX_ATTEMPTS + 1):
            try:
                await synthesize(text, voice, mp3_path)
                size = mp3_path.stat().st_size
                if size < 2048:
                    raise RuntimeError(f"suspiciously small mp3 ({size} bytes)")
                if attempt > 1 or voice != VOICE_PRIMARY:
                    notes.append(f"{beat_id}: OK with {voice} on attempt {attempt}")
                return voice, notes
            except Exception as exc:  # NoAudioReceived and friends -> retry
                last_err = exc
                msg = (f"{beat_id}: attempt {attempt}/{MAX_ATTEMPTS} voice={voice} "
                       f"failed: {type(exc).__name__}: {exc}")
                notes.append(msg)
                print(f"  [retry] {msg}", flush=True)
                if attempt < MAX_ATTEMPTS:
                    await asyncio.sleep(RETRY_SLEEP)
        if voice == VOICE_PRIMARY:
            fb = (f"{beat_id}: {VOICE_PRIMARY} failed {MAX_ATTEMPTS}x "
                  f"-> falling back to {VOICE_FALLBACK}")
            notes.append(fb)
            print(f"  [fallback] {fb}", flush=True)

    raise RuntimeError(f"{beat_id}: synthesis failed with both voices: {last_err}")


def convert_to_wav(mp3: Path, wav: Path) -> None:
    r = run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(mp3),
             "-ar", "48000", "-ac", "1", str(wav)])
    if r.returncode != 0:
        raise RuntimeError(f"ffmpeg mp3->wav failed for {mp3.name}: {r.stderr.strip()}")


def probe_duration(wav: Path) -> float:
    r = run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
             "-of", "default=noprint_wrappers=1:nokey=1", str(wav)])
    if r.returncode != 0:
        raise RuntimeError(f"ffprobe failed for {wav.name}: {r.stderr.strip()}")
    return float(r.stdout.strip())


_VOL_RE = re.compile(r"(mean_volume|max_volume):\s*(-?(?:inf|\d+(?:\.\d+)?))\s*dB")


def detect_volume(wav: Path) -> tuple[float | None, float | None]:
    """Return (mean_db, max_db) parsed from ffmpeg volumedetect."""
    r = run(["ffmpeg", "-nostats", "-i", str(wav), "-af", "volumedetect",
             "-f", "null", "-"])
    found: dict[str, float] = {}
    for key, val in _VOL_RE.findall(r.stderr):
        found[key] = float(val)
    return found.get("mean_volume"), found.get("max_volume")


def build_preview(wavs: list[Path], out_path: Path) -> None:
    """Concatenate WAVs with GAP_SEC of silence between them."""
    with tempfile.TemporaryDirectory(prefix="tts_preview_") as td:
        tdir = Path(td)
        silence = tdir / "silence.wav"
        r = run(["ffmpeg", "-y", "-loglevel", "error",
                 "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono",
                 "-t", str(GAP_SEC), "-c:a", "pcm_s16le", str(silence)])
        if r.returncode != 0:
            raise RuntimeError(f"silence generation failed: {r.stderr.strip()}")

        lines: list[str] = []
        for i, w in enumerate(wavs):
            lines.append(f"file '{w.resolve()}'")
            if i < len(wavs) - 1:
                lines.append(f"file '{silence.resolve()}'")
        concat_list = tdir / "list.txt"
        concat_list.write_text("\n".join(lines) + "\n", encoding="utf-8")

        r = run(["ffmpeg", "-y", "-loglevel", "error",
                 "-f", "concat", "-safe", "0", "-i", str(concat_list),
                 "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "1", str(out_path)])
        if r.returncode != 0:
            raise RuntimeError(f"preview concat failed: {r.stderr.strip()}")


async def main() -> int:
    AUDIO.mkdir(parents=True, exist_ok=True)
    rows: list[dict] = []
    manifest_beats: list[dict] = []
    failures: list[str] = []
    all_notes: list[str] = []
    fallback_beats: list[str] = []

    for beat_id, text in BEATS:
        print(f"=== {beat_id}: {VOICE_PRIMARY} @ {RATE}", flush=True)
        mp3_path = AUDIO / f"{beat_id}.mp3"
        wav_path = AUDIO / f"{beat_id}.wav"
        try:
            voice_used, notes = await synth_beat(beat_id, text, mp3_path)
            all_notes.extend(notes)
            if voice_used != VOICE_PRIMARY:
                fallback_beats.append(beat_id)

            convert_to_wav(mp3_path, wav_path)
            duration = probe_duration(wav_path)
            mean_db, max_db = detect_volume(wav_path)
            suspicious = (mean_db is None or max_db is None
                          or max_db < SUSPICIOUS_MAX_DB
                          or mean_db < SUSPICIOUS_MEAN_DB)
            rows.append({"id": beat_id, "voice": voice_used, "dur": duration,
                         "mean": mean_db, "max": max_db, "sus": suspicious})
            manifest_beats.append({"id": beat_id,
                                   "mp3": f"audio/{beat_id}.mp3",
                                   "wav": f"audio/{beat_id}.wav",
                                   "duration": round(duration, 3)})
            status = "SUSPICIOUS" if suspicious else "OK"
            print(f"  -> {duration:6.2f}s  mean={mean_db}  max={max_db}  {status}",
                  flush=True)
        except Exception as exc:
            err = f"{beat_id}: FAILED: {exc}"
            failures.append(err)
            print(f"  [FAIL] {err}", flush=True)

    total_speech = round(sum(b["duration"] for b in manifest_beats), 3)
    manifest = {"beats": manifest_beats, "total_speech_sec": total_speech}
    (AUDIO / "manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    preview_dur: float | None = None
    if len(manifest_beats) >= 2:
        preview = AUDIO / "preview_full.wav"
        build_preview([AUDIO / f"{b['id']}.wav" for b in manifest_beats], preview)
        preview_dur = probe_duration(preview)

    # ---------------- report ----------------
    print("\n===== RESULTS =====")
    header = f"{'beat':<16}{'dur_s':>8}{'mean_dB':>10}{'max_dB':>10}  status"
    print(header)
    print("-" * len(header))
    for r in rows:
        mean_s = "n/a" if r["mean"] is None else f"{r['mean']:.1f}"
        max_s = "n/a" if r["max"] is None else f"{r['max']:.1f}"
        print(f"{r['id']:<16}{r['dur']:>8.2f}{mean_s:>10}{max_s:>10}"
              f"  {'SUSPICIOUS' if r['sus'] else 'OK'}")
    print(f"\nbeats ok: {len(rows)}/{len(BEATS)}")
    print(f"total_speech_sec: {total_speech}")
    if preview_dur is not None:
        print(f"preview_full.wav duration: {preview_dur:.2f}s")
    if fallback_beats:
        print(f"voice fallback used for: {', '.join(fallback_beats)} "
              f"(-> {VOICE_FALLBACK})")
    for n in all_notes:
        print(f"note: {n}")
    for f in failures:
        print(f"FAILURE: {f}")

    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
