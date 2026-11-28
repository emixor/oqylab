#!/usr/bin/env python3
"""Final WAICY 2026 video assembly (v3).

build_final_video.py [--pitch] [--demo]

  DEMO  : live Playwright recording (recordings/) sliced by the logged
          timeline + closing slides, Ken Burns on slide beats, captions
          from DeepGram word timings, progress bar, music bed.
  PITCH : 10 slides (shots-en/pitch_s*.png) with per-beat Ken Burns,
          captions, progress bar, music bed.

Frame-exact and resumable. A/V sync by construction: every beat's video
is exactly (narration + tail) frames at 30 fps, and audio is padded to
the same durations.

Outputs: video-build/final/waicy_pitch_final.mp4, waicy_demo_final.mp4
         (+ .srt + .ass sidecars)
"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

from gen_tts_final import DEMO as DEMO_SCRIPT, PITCH as PITCH_SCRIPT

BASE = Path(__file__).resolve().parent
ROOT = BASE.parent
FINAL = BASE / "final"
FINAL.mkdir(exist_ok=True)

FPS = 30
TAIL = 0.65
LAST_TAIL = 1.6
X264 = ["-c:v", "libx264", "-crf", "19", "-preset", "veryfast", "-pix_fmt", "yuv420p"]
FFVAL = str(BASE / "ffval.py")

# beat -> images (pitch). Slide beats for demo tail come from the old plan.
PITCH_BEATS = [
    ("p01_title", ["pitch_s01"]),
    ("p02_problem", ["pitch_s02"]),
    ("p03_gap", ["pitch_s03"]),
    ("p04_solution", ["pitch_s04"]),
    ("p05_student", ["pitch_s05"]),
    ("p06_teacher", ["pitch_s06"]),
    ("p07_offline", ["pitch_s07"]),
    ("p08_ai", ["pitch_s08", "waicy_underhood"]),
    ("p09_evidence", ["pitch_s09"]),
    ("p10_team", ["pitch_s10"]),
]

DEMO_SLIDE_BEATS = {
    "d10_close": ["pitch_s01"],
    "d11_kk": ["pitch_s01"],
    "d12_end": ["pitch_s10"],
}

# ---------------------------------------------------------------- helpers


def run(cmd: list[str]) -> None:
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        raise RuntimeError(f"cmd failed: {' '.join(cmd)}\n{r.stderr[-1600:]}")


def ffprobe_dur(p: Path) -> float:
    r = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "default=noprint_wrappers=1:nokey=1", str(p)],
        capture_output=True, text=True)
    return float(r.stdout.strip())


def frames_of(p: Path) -> int:
    r = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0",
         "-count_frames", "-show_entries", "stream=nb_read_frames",
         "-of", "default=noprint_wrappers=1:nokey=1", str(p)],
        capture_output=True, text=True)
    return int(r.stdout.strip())


# ---------------------------------------------------------------- captions


def caption_lines(words: list[dict], max_chars: int = 42, max_words: int = 7) -> list[dict]:
    lines: list[dict] = []
    cur: list[dict] = []
    cur_len = 0

    def flush():
        if cur:
            lines.append({
                "text": " ".join(w["word"] for w in cur),
                "start": cur[0]["start"],
                "end": cur[-1]["end"] + 0.16,
            })

    for w in words:
        gap_break = cur and (w["start"] - cur[-1]["end"]) > 0.62
        if cur and (cur_len + len(w["word"]) + 1 > max_chars or len(cur) >= max_words or gap_break):
            flush()
            cur, cur_len = [], 0
        cur.append(w)
        cur_len += len(w["word"]) + (1 if cur_len else 0)
    flush()
    # clamp durations >= 0.55s
    for ln in lines:
        if ln["end"] - ln["start"] < 0.55:
            ln["end"] = ln["start"] + 0.55
    return lines


def srt_ts(t: float) -> str:
    ms = int(round(t * 1000))
    h, rem = divmod(ms, 3600_000)
    m, rem = divmod(rem, 60_000)
    s, ms = divmod(rem, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def ass_ts(t: float) -> str:
    cs = int(round(t * 100))
    h, rem = divmod(cs, 3600_00)
    m, rem = divmod(rem, 60_00)
    s, cs = divmod(rem, 100)
    return f"{h}:{m:02d}:{s:02d}.{cs:02d}"


def write_srt_ass(caps: list[dict], video_dur: float, stem: Path, extra_kk: str | None):
    srt = []
    for i, c in enumerate(caps, 1):
        srt.append(f"{i}\n{srt_ts(c['start'])} --> {srt_ts(min(c['end'], video_dur))}\n{c['text']}\n")
    if extra_kk:
        srt.append(f"{len(caps)+1}\n{srt_ts(video_dur-0.1)} --> {srt_ts(video_dur-0.01)}\n.\n")
    stem.with_suffix(".srt").write_text("\n".join(srt), encoding="utf-8")

    hdr = (
        "[Script Info]\nScriptType: v4.00+\nPlayResX: 1920\nPlayResY: 1080\n"
        "WrapStyle: 0\nScaledBorderAndShadow: yes\n\n[V4+ Styles]\n"
        "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, "
        "OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, "
        "ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, "
        "MarginL, MarginR, MarginV, Encoding\n"
        "Style: Cap,DejaVu Sans,46,&H00FFFFFF,&H00FFFFFF,&H8A000000,&H96000000,"
        "-1,0,0,0,100,100,0,0,4,4,1.4,2,150,150,40,1\n"
        "Style: CapKK,DejaVu Sans,42,&H00FFE9C8,&H00FFFFFF,&H8A000000,&H96000000,"
        "-1,0,0,0,100,100,0,0,4,3.6,1.3,2,150,150,86,1\n\n[Events]\n"
        "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n"
    )
    ev = []
    for c in caps:
        txt = c["text"].replace("\n", "\\N")
        ev.append(
            f"Dialogue: 0,{ass_ts(c['start'])},{ass_ts(min(c['end'], video_dur))},Cap,,0,0,0,,"
            f"{{\\fad(130,120)}}{txt}"
        )
    stem.with_suffix(".ass").write_text(hdr + "\n".join(ev) + "\n", encoding="utf-8")


# ---------------------------------------------------------------- music bed


def music_bed(dur: float, out: Path) -> None:
    """Soft two-chord ambient pad (A <-> G), low-passed + echo, very quiet."""
    if out.exists():
        return
    # alternate chords every 16s with a cos crossfade; slow breathing LFO
    expr = (
        "0.30*(0.5+0.5*cos(2*PI*t/32))"
        "*(0.030*sin(2*PI*110.00*t)+0.026*sin(2*PI*164.81*t)+0.022*sin(2*PI*220.00*t))"
        "+0.30*(0.5-0.5*cos(2*PI*t/32))"
        "*(0.028*sin(2*PI*98.00*t)+0.024*sin(2*PI*146.83*t)+0.020*sin(2*PI*196.00*t))"
    )
    env = f"(0.86+0.14*sin(2*PI*0.066*t))"
    run([
        "ffmpeg", "-y", "-v", "error",
        "-f", "lavfi", "-i", f"aevalsrc=({expr})*{env}:s=48000:d={dur:.3f}",
        "-af", "lowpass=f=900,aecho=0.8:0.65:60|130:0.24|0.14,volume=1.0",
        "-ac", "2", "-c:a", "pcm_s16le", str(out),
    ])


# ---------------------------------------------------------------- slide clips


def slide_clip(img: str, frames: int, zoom_in: bool, out: Path) -> None:
    src = BASE / "shots-en" / f"{img}.png"
    up = BASE / "final" / f"up_{img}.png"
    if not up.exists():
        run(["ffmpeg", "-y", "-v", "error", "-i", str(src),
             "-vf", "scale=2304:1296:flags=lanczos", "-frames:v", "1", str(up)])
    lastf = frames - 1
    z = ("min(1+0.045*on/" + str(lastf) + ",1.045)") if zoom_in else \
        ("max(1.045-0.045*on/" + str(lastf) + ",1.0)")
    run([
        "ffmpeg", "-y", "-v", "error", "-loop", "1", "-framerate", str(FPS), "-i", str(up),
        "-vf", f"zoompan=z='{z}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':"
               f"d=1:s=1920x1080:fps={FPS},format=yuv420p",
        "-frames:v", str(frames), "-r", str(FPS), *X264, "-an", str(out),
    ])
    got = frames_of(out)
    if got != frames:
        # static fallback
        run([
            "ffmpeg", "-y", "-v", "error", "-loop", "1", "-framerate", str(FPS), "-i", str(src),
            "-vf", "scale=1920:1080:flags=lanczos,format=yuv420p",
            "-frames:v", str(frames), "-r", str(FPS), *X264, "-an", str(out),
        ])


# ---------------------------------------------------------------- demo beats


def normalize_recording(src: Path, out: Path) -> None:
    if out.exists():
        return
    run([
        "ffmpeg", "-y", "-v", "error", "-i", str(src),
        "-vf", "fps=30,format=yuv420p", "-r", "30", *X264, "-an", str(out),
    ])


def fit_slice(src: Path, start: float, end: float, frames: int, out: Path) -> None:
    target = frames / FPS
    dur = max(end - start, 0.1)
    if dur >= target + 0.02:
        run([
            "ffmpeg", "-y", "-v", "error",
            "-ss", f"{start:.3f}", "-t", f"{target:.3f}", "-i", str(src),
            "-vf", f"fps={FPS},format=yuv420p", "-r", str(FPS),
            "-frames:v", str(frames), *X264, "-an", str(out),
        ])
    else:
        factor = min(target / dur, 1.35)
        slow = dur * factor
        pad = max(target - slow, 0.0)
        vf = f"fps={FPS},setpts={factor:.5f}*PTS,tpad=stop=-1:stop_mode=clone:stop_duration={pad:.3f},format=yuv420p"
        run([
            "ffmpeg", "-y", "-v", "error",
            "-ss", f"{start:.3f}", "-t", f"{dur:.3f}", "-i", str(src),
            "-vf", vf, "-r", str(FPS),
            "-frames:v", str(frames), *X264, "-an", str(out),
        ])
    got = frames_of(out)
    if got != frames:
        raise RuntimeError(f"fit_slice {out.name}: frames {got} != {frames}")


# ---------------------------------------------------------------- assembly


def build_video(video: str, beats_plan: list[dict], total_frames: int, stem: Path,
                overlay_kk: str | None = None) -> None:
    """beats_plan: [{id, images?, slice?|slides?, frames}] already frame-exact."""
    vdir = BASE / "final" / f"clips_{video}"
    vdir.mkdir(parents=True, exist_ok=True)

    clips: list[Path] = []
    for i, b in enumerate(beats_plan):
        out = vdir / f"clip_{i:02d}_{b['id']}.mp4"
        if not (out.exists() and frames_of(out) == b["frames"]):
            if b.get("slice"):
                fit_slice(b["slice_src"], b["slice"][0], b["slice"][1], b["frames"], out)
            else:
                imgs = b["images"]
                n = len(imgs)
                base_f, rem = divmod(b["frames"], n)
                per = [base_f + (1 if k < rem else 0) for k in range(n)]
                parts = []
                for k, (img, fr) in enumerate(zip(imgs, per)):
                    part = vdir / f"clip_{i:02d}_{b['id']}_{k}.mp4"
                    if not (part.exists() and frames_of(part) == fr):
                        slide_clip(img, fr, (i + k) % 2 == 0, part)
                    parts.append(part)
                if len(parts) == 1:
                    out = parts[0]
                else:
                    lst = vdir / f"concat_{b['id']}.txt"
                    lst.write_text("".join(f"file '{p}'\n" for p in parts))
                    run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0",
                         "-i", str(lst), *X264, "-r", str(FPS), "-an", str(out)])
        clips.append(out)
        print(f"  clip {b['id']}: {b['frames']}f OK", flush=True)

    # concat all beat clips
    allts = vdir / "all.txt"
    allts.write_text("".join(f"file '{c}'\n" for c in clips))
    video_all = vdir / "video_all.mp4"
    run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0",
         "-i", str(allts), "-c", "copy", str(video_all)])
    got = frames_of(video_all)
    if got != total_frames:
        run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0",
             "-i", str(allts), *X264, "-r", str(FPS), "-an", str(video_all)])
        got = frames_of(video_all)
    if got != total_frames:
        raise RuntimeError(f"{video}: total frames {got} != {total_frames}")
    dur = total_frames / FPS
    print(f"  video stream: {got}f = {dur:.2f}s", flush=True)

    # captions (video-relative times: beats are back-to-back)
    manifest = json.loads((BASE / "audio-final" / video / "manifest.json").read_text())
    caps = []
    t0 = 0.0
    for b in beats_plan:
        beat_caps = caption_lines(fixed_words(video, b["id"]))
        for ln in beat_caps:
            caps.append({"text": ln["text"], "start": t0 + ln["start"],
                         "end": t0 + ln["end"]})
        if video == "demo" and b["id"] == "d11_kk" and beat_caps:
            # English translation shown with the Kazakh line (subtitled in English)
            c0 = beat_caps[0]
            caps.append({
                "text": "(We don't read for you — we teach you to understand.)",
                "start": t0 + c0["start"] + 0.1,
                "end": t0 + max(c0["end"], c0["start"] + 2.4),
            })
        t0 += b["frames"] / FPS
    write_srt_ass(caps, dur, stem, None)

    # audio: pad per beat -> concat -> loudnorm
    afiles = []
    for b in beats_plan:
        padf = vdir / f"aud_{b['id']}.wav"
        srcw = BASE / "audio-final" / video / f"{b['id']}.wav"
        pad = b["frames"] / FPS
        if not padf.exists():
            run(["ffmpeg", "-y", "-v", "error", "-i", str(srcw),
                 "-af", "apad", "-t", f"{pad:.3f}", "-ar", "48000", "-ac", "1",
                 "-c:a", "pcm_s16le", str(padf)])
        afiles.append(padf)
    alist = vdir / "aud.txt"
    alist.write_text("".join(f"file '{p}'\n" for p in afiles))
    narr_raw = vdir / "narr_raw.wav"
    run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0",
         "-i", str(alist), "-c", "copy", str(narr_raw)])
    narr = vdir / "narr_master.wav"
    run(["ffmpeg", "-y", "-v", "error", "-i", str(narr_raw),
         "-af", "loudnorm=I=-16:TP=-1.5:LRA=11,apad", "-t", f"{dur:.3f}",
         "-ar", "48000", "-ac", "1", "-c:a", "pcm_s16le", str(narr)])

    # music bed (very quiet)
    bed = vdir / "bed.wav"
    music_bed(dur, bed)

    # final mux: captions + progress bar + fades + narration + bed
    assfile = stem.with_suffix(".ass")
    fade_out_st = dur - 0.8
    final_mp4 = stem.with_suffix(".mp4")
    vf = (
        f"subtitles='{assfile}'"
    )
    drawbar = f"x=0:y=ih-7:w='iw*min(t/{dur:.3f},1)':h=7:color=0xB4501E@0.92:t=fill"
    run([
        "ffmpeg", "-y", "-v", "error",
        "-i", str(video_all), "-i", str(narr), "-i", str(bed),
        "-filter_complex",
        f"[0:v]{vf},drawbox={drawbar},"
        f"fade=t=in:st=0:d=0.45,fade=t=out:st={fade_out_st:.3f}:d=0.8[v];"
        f"[1:a]afade=t=in:st=0:d=0.05,afade=t=out:st={dur-0.6:.3f}:d=0.6[n];"
        f"[2:a]volume=0.16[b];"
        f"[n][b]amix=inputs=2:duration=first:dropout_transition=3,alimiter=limit=0.97[a]",
        "-map", "[v]", "-map", "[a]",
        *X264, "-r", str(FPS), "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
        "-movflags", "+faststart", str(final_mp4),
    ])
    d = ffprobe_dur(final_mp4)
    print(f"== {video} FINAL: {d:.2f}s -> {final_mp4.name}", flush=True)
    if not (d <= 175.0 and d > 0):
        raise RuntimeError(f"{video} duration {d}s outside limit")


def manifest_beat_words(manifest: dict, bid: str) -> list[dict]:
    for b in manifest["beats"]:
        if b["id"] == bid:
            return b["words"]
    raise KeyError(bid)


SCRIPT_TEXT: dict[str, str] = {}
for _bid, _lang, _text in list(DEMO_SCRIPT) + list(PITCH_SCRIPT):
    SCRIPT_TEXT[_bid] = _text


def fixed_words(video: str, bid: str) -> list[dict]:
    """STT timings + ORIGINAL script words (fixes TTS/STT spelling like
    OECD -> 'oecg'). Falls back to raw STT words on count mismatch."""
    raw = manifest_beat_words(
        json.loads((BASE / "audio-final" / video / "manifest.json").read_text()), bid)
    src = SCRIPT_TEXT.get(bid)
    if not src:
        return raw
    def clean_word(w: str) -> str:
        return w.strip(".,;:!?\u201c\u201d\u2018\u2019()\"")

    import re as _re
    src_words = [clean_word(w) for w in _re.split(r"[\s\-\u2014]+", src)]
    src_words = [w for w in src_words if w]
    if len(src_words) != len(raw):
        return raw
    return [{**rw, "word": sw} for rw, sw in zip(raw, src_words)]


# ---------------------------------------------------------------- plans


def plan_pitch() -> list[dict]:
    manifest = json.loads((BASE / "audio-final" / "pitch" / "manifest.json").read_text())
    durs = {b["id"]: b["duration"] for b in manifest["beats"]}
    beats = []
    for bi, (bid, imgs) in enumerate(PITCH_BEATS):
        tail = LAST_TAIL if bi == len(PITCH_BEATS) - 1 else TAIL
        frames = int((durs[bid] + tail) * FPS + 0.5)
        beats.append({"id": bid, "images": imgs, "frames": frames})
    return beats


def plan_demo() -> list[dict]:
    manifest = json.loads((BASE / "audio-final" / "demo" / "manifest.json").read_text())
    durs = {b["id"]: b["duration"] for b in manifest["beats"]}
    tl = json.loads((BASE / "recordings" / "timeline.json").read_text())
    slices = {t["id"]: (t["start"], t["end"]) for t in tl["timeline"]}
    norm = BASE / "final" / "recording_norm.mp4"
    beats = []
    ids = [b["id"] for b in manifest["beats"]]
    for bi, bid in enumerate(ids):
        tail = LAST_TAIL if bi == len(ids) - 1 else TAIL
        frames = int((durs[bid] + tail) * FPS + 0.5)
        if bid in slices:
            beats.append({"id": bid, "slice": slices[bid], "slice_src": norm, "frames": frames})
        else:
            beats.append({"id": bid, "images": DEMO_SLIDE_BEATS[bid], "frames": frames})
    return beats


def main() -> None:
    which = sys.argv[1] if len(sys.argv) > 1 else "--all"
    if which in ("--demo", "--all"):
        print("== DEMO ==", flush=True)
        normalize_recording(BASE / "recordings" / "demo.webm", BASE / "final" / "recording_norm.mp4")
        build_video("demo", plan_demo(),
                    sum(b["frames"] for b in plan_demo()),
                    FINAL / "waicy_demo_final")
    if which in ("--pitch", "--all"):
        print("== PITCH ==", flush=True)
        build_video("pitch", plan_pitch(),
                    sum(b["frames"] for b in plan_pitch()),
                    FINAL / "waicy_pitch_final")


if __name__ == "__main__":
    main()
