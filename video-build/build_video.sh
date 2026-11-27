#!/usr/bin/env bash
# ============================================================================
# OqyLab demo video builder
#   1920x1080 @ 30fps, Ken Burns (zoompan), narration mastered w/ loudnorm
#   Resumable: verified intermediates are skipped on re-run.
# ============================================================================
set -euo pipefail

ROOT="/home/z/my-project/video-build"
cd "$ROOT"

# ffmpeg must never see our stdin (interactive console mode eats input)
exec 0</dev/null

FPS=30
SEG="segments"
PLAN="$SEG/plan.json"
FINAL="$ROOT/oqylab_demo.mp4"
FINAL_COPY="/home/z/my-project/oqylab-demo-video.mp4"

X264=(-c:v libx264 -crf 18 -preset medium -pix_fmt yuv420p)

mkdir -p "$SEG/upscaled"
: > "$SEG/clip_report.txt"
: > "$SEG/notes.log"

log()  { echo "[build] $*"; }
warn() { echo "[WARN ] $*" | tee -a "$SEG/notes.log"; }

# ----------------------------------------------------------------------------
# Helpers (ffval.py parses ffprobe JSON: TS files make `-show_entries stream=` print twice)
# ----------------------------------------------------------------------------
FFVAL="$ROOT/ffval.py"
frame_count() {  # exact decoded frame count of a video file
  python3 "$FFVAL" "$1" vframes
}
dur_of() {  # container duration (s)
  python3 "$FFVAL" "$1" fdur
}
dur_ok() {  # file, target, tol -> 0 if |dur-target|<=tol
  local d; d=$(dur_of "$1")
  awk -v d="$d" -v t="$2" -v tol="${3:-0.05}" 'BEGIN{if(d<0)exit 1; if(d-t>tol||t-d>tol)exit 1; exit 0}'
}

# ----------------------------------------------------------------------------
# STEP 0: plan (frame-exact timeline)
#   Beat video length is snapped to whole frames; audio pads are snapped to the
#   same value => A/V sync by construction.
# ----------------------------------------------------------------------------
python3 - > "$PLAN" <<'PYEOF'
import json, math, sys
FPS = 30
TAIL, LAST_TAIL = 0.65, 1.8
beats = [
    ("b01_hook",         12.82, ["pitch_s01"]),
    ("b02_problem",      15.74, ["pitch_s02"]),
    ("b03_solution",     14.64, ["pitch_s04"]),
    ("b04_demo_student", 14.06, ["demo01_evidence","demo02_answer","demo03_wrong",
                                 "demo04_hint","demo05_prove","demo06_stamp"]),
    ("b05_wifi_off",     15.41, ["offline_airplane","pitch_s07"]),
    ("b06_demo_teacher",  8.71, ["teacher_class","teacher_plan"]),
    ("b07_features",     12.91, ["feat_hall","feat_clubs","feat_quizzes","feat_tutor",
                                 "feat_family","feat_district","feat_games"]),
    ("b08_tech",         23.04, ["pitch_s08","pitch_s09"]),
    ("b09_team",         12.41, ["pitch_s10"]),
    ("b10_final",        10.25, ["final_qr"]),
]
plan = {"beats": [], "clips": []}
idx = 0
for bi, (bid, narr, imgs) in enumerate(beats):
    tail = LAST_TAIL if bi == len(beats) - 1 else TAIL
    D = narr + tail
    frames = int(math.floor(D * FPS + 0.5))          # snap to whole frames
    n = len(imgs)
    base, rem = divmod(frames, n)
    img_frames = [base + (1 if i < rem else 0) for i in range(n)]
    assert sum(img_frames) == frames
    plan["beats"].append({
        "id": bid, "narr": narr, "D_target": D,
        "frames": frames, "dur": frames / FPS,
        "pad_dur": round(frames / FPS, 6),
        "wav": "audio/{}.wav".format(bid),
        "images": imgs, "img_frames": img_frames,
    })
    for im, f in zip(imgs, img_frames):
        plan["clips"].append({
            "idx": idx, "beat": bid, "image": "shots/{}.png".format(im),
            "frames": f, "dur": f / FPS,
            "zoom": "in" if idx % 2 == 0 else "out",
        })
        idx += 1
plan["total_frames"] = sum(b["frames"] for b in plan["beats"])
plan["total_dur"] = plan["total_frames"] / FPS
plan["vfade_out_st"] = round(plan["total_dur"] - 0.8, 6)
plan["afade_out_st"] = round(plan["total_dur"] - 0.6, 6)
json.dump(plan, sys.stdout, indent=1)
PYEOF

TOTAL_FRAMES=$(python3 -c 'import json;print(json.load(open("segments/plan.json"))["total_frames"])')
TOTAL_DUR=$(python3   -c 'import json;print(json.load(open("segments/plan.json"))["total_dur"])')
VFADE_ST=$(python3    -c 'import json;print(json.load(open("segments/plan.json"))["vfade_out_st"])')
AFADE_ST=$(python3    -c 'import json;print(json.load(open("segments/plan.json"))["afade_out_st"])')
NCLIPS=$(python3      -c 'import json;print(len(json.load(open("segments/plan.json"))["clips"]))')
log "plan: $NCLIPS clips, $TOTAL_FRAMES frames, total ${TOTAL_DUR}s (vfade@${VFADE_ST}, afade@${AFADE_ST})"

# ----------------------------------------------------------------------------
# STEP 1+2: per-image Ken Burns clips
#   - pre-upscale each shot once to 2304x1296 (lanczos) so zoompan always crops
#     from a larger-than-output frame (no softness)
#   - zoompan d=1 with a looped 30fps image => 1 input frame -> 1 output frame;
#     -frames:v N pins the exact clip length
#   - even clip idx: zoom-in 1.0 -> 1.045 ; odd: zoom-out 1.045 -> 1.0
#   - verify frames+duration; on mismatch retry, then fall back to static clip
# ----------------------------------------------------------------------------
FALLBACKS=""
mapfile -t CLIP_LINES < <(python3 -c 'import json
p = json.load(open("segments/plan.json"))
for c in p["clips"]:
    print("{}|{}|{}|{}".format(c["idx"], c["image"], c["frames"], c["zoom"]))')
for _cl in "${CLIP_LINES[@]}"; do
  IFS='|' read -r idx img frames zoom <<< "$_cl"
  [ -z "${idx:-}" ] && continue
  ci=$(printf '%02d' "$idx")
  up="$SEG/upscaled/u_${ci}.png"
  clip="$SEG/clip_${ci}.ts"
  target=$(python3 -c "print($frames/$FPS)")

  # pre-upscale (once)
  if [ ! -s "$up" ] || [ "$(python3 "$FFVAL" "$up" vdims)" != "2304x1296" ]; then
    ffmpeg -y -v error -i "$img" -vf "scale=2304:1296:flags=lanczos" -frames:v 1 "$up"
  fi

  # skip if already built & verified (resumable)
  if [ -s "$clip" ] && [ "$(frame_count "$clip")" = "$frames" ] && dur_ok "$clip" "$target" 0.05; then
    echo "clip_${ci}.ts frames=$frames dur=$(dur_of "$clip") zoom=$zoom img=$(basename "$img") [cached]" >> "$SEG/clip_report.txt"
    continue
  fi

  lastf=$((frames - 1))
  if [ "$zoom" = "in" ]; then
    zexpr="min(1+0.045*on/${lastf},1.045)"
  else
    zexpr="max(1.045-0.045*on/${lastf},1.0)"
  fi

  ffmpeg -y -v error -loop 1 -framerate $FPS -i "$up" \
    -vf "zoompan=z='${zexpr}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1920x1080:fps=${FPS},format=yuv420p" \
    -frames:v "$frames" -r $FPS "${X264[@]}" -an "$clip" || true

  if [ "$(frame_count "$clip")" != "$frames" ] || ! dur_ok "$clip" "$target" 0.05; then
    warn "clip_${ci}.ts zoompan mismatch (frames $(frame_count "$clip")/$frames, dur $(dur_of "$clip") vs $target) -> static fallback"
    ffmpeg -y -v error -loop 1 -framerate $FPS -i "$img" \
      -vf "scale=1920:1080:flags=lanczos,format=yuv420p" \
      -frames:v "$frames" -r $FPS "${X264[@]}" -an "$clip"
    FALLBACKS="$FALLBACKS clip_${ci}"
  fi

  got=$(frame_count "$clip")
  if [ "$got" != "$frames" ] || ! dur_ok "$clip" "$target" 0.05; then
    echo "FATAL: clip_${ci}.ts still wrong after fallback (frames=$got dur=$(dur_of "$clip") target=$target)"; exit 1
  fi
  echo "clip_${ci}.ts frames=$got dur=$(dur_of "$clip") zoom=$zoom img=$(basename "$img")" >> "$SEG/clip_report.txt"
done
log "all $NCLIPS clips verified (fallbacks:${FALLBACKS:- none})"

# ----------------------------------------------------------------------------
# STEP 3: concat video (concat demuxer, stream copy)
# ----------------------------------------------------------------------------
: > "$SEG/concat_video.txt"
for i in $(seq 0 $((NCLIPS - 1))); do
  echo "file '$ROOT/$SEG/clip_$(printf '%02d' "$i").ts'" >> "$SEG/concat_video.txt"
done
ffmpeg -y -v error -f concat -safe 0 -i "$SEG/concat_video.txt" -c copy "$SEG/video_all.ts"
if [ "$(frame_count "$SEG/video_all.ts")" != "$TOTAL_FRAMES" ]; then
  warn "video concat frame count wrong -> re-encoding concat"
  ffmpeg -y -v error -f concat -safe 0 -i "$SEG/concat_video.txt" \
    "${X264[@]}" -r $FPS -an "$SEG/video_all.ts"
fi
VFRAMES=$(frame_count "$SEG/video_all.ts")
[ "$VFRAMES" = "$TOTAL_FRAMES" ] || { echo "FATAL: video_all.ts has $VFRAMES frames (want $TOTAL_FRAMES)"; exit 1; }
log "video_all.ts: $VFRAMES frames, $(dur_of "$SEG/video_all.ts")s"

# ----------------------------------------------------------------------------
# STEP 4: per-beat audio padded to the frame-snapped beat duration
# ----------------------------------------------------------------------------
mapfile -t BEAT_LINES < <(python3 -c 'import json
p = json.load(open("segments/plan.json"))
for b in p["beats"]:
    print("{}|{}|{}".format(b["id"], b["pad_dur"], b["frames"]))')
for _bl in "${BEAT_LINES[@]}"; do
  IFS='|' read -r bid pad frames <<< "$_bl"
  [ -z "${bid:-}" ] && continue
  src="audio/${bid}.wav"
  padf="$SEG/${bid}_pad.wav"

  srcd=$(dur_of "$src")
  if awk -v s="$srcd" -v p="$pad" 'BEGIN{exit (s>p)?0:1}'; then
    warn "$bid: source wav (${srcd}s) longer than pad target (${pad}s) - narration would be clipped"
  fi

  if [ ! -s "$padf" ] || ! dur_ok "$padf" "$pad" 0.002; then
    ffmpeg -y -v error -i "$src" -af apad -t "$pad" -ar 48000 -ac 1 -c:a pcm_s16le "$padf"
  fi
  dur_ok "$padf" "$pad" 0.002 || { echo "FATAL: $padf duration $(dur_of "$padf") != $pad"; exit 1; }
done

: > "$SEG/concat_audio.txt"
for b in $(python3 -c 'import json
p = json.load(open("segments/plan.json"))
print(" ".join(x["id"] for x in p["beats"]))'); do
  echo "file '$ROOT/$SEG/${b}_pad.wav'" >> "$SEG/concat_audio.txt"
done
ffmpeg -y -v error -f concat -safe 0 -i "$SEG/concat_audio.txt" -c copy "$SEG/narration_raw.wav"
dur_ok "$SEG/narration_raw.wav" "$TOTAL_DUR" 0.01 || {
  warn "audio concat demuxer imprecise -> filter concat"
  args=(); for b in $(python3 -c 'import json;print(" ".join(x["id"] for x in json.load(open("segments/plan.json"))["beats"]))'); do args+=("-i" "segments/${b}_pad.wav"); done
  python3 -c 'import json;print("concat=n={}:v=0:a=1".format(len(json.load(open("segments/plan.json"))["beats"])))' > "$SEG/af.txt"
  ffmpeg -y -v error "${args[@]}" -filter_complex_script "$SEG/af.txt" -ar 48000 -ac 1 -c:a pcm_s16le "$SEG/narration_raw.wav"
}
dur_ok "$SEG/narration_raw.wav" "$TOTAL_DUR" 0.01 || { echo "FATAL: narration_raw duration $(dur_of "$SEG/narration_raw.wav") != $TOTAL_DUR"; exit 1; }
log "narration_raw.wav: $(dur_of "$SEG/narration_raw.wav")s"

# ----------------------------------------------------------------------------
# STEP 5: loudness normalization (-16 LUFS), exact length re-pinned
# ----------------------------------------------------------------------------
ffmpeg -y -v error -i "$SEG/narration_raw.wav" \
  -af "loudnorm=I=-16:TP=-1.5:LRA=11,apad" -t "$TOTAL_DUR" \
  -ar 48000 -ac 1 -c:a pcm_s16le "$SEG/narration_master.wav"
dur_ok "$SEG/narration_master.wav" "$TOTAL_DUR" 0.005 || { echo "FATAL: narration_master duration $(dur_of "$SEG/narration_master.wav") != $TOTAL_DUR"; exit 1; }
log "narration_master.wav: $(dur_of "$SEG/narration_master.wav")s"

# ----------------------------------------------------------------------------
# STEP 6: final mux (video re-encode only for global fades) + faststart
# ----------------------------------------------------------------------------
ffmpeg -y -v error -i "$SEG/video_all.ts" -i "$SEG/narration_master.wav" \
  -filter_complex "[0:v]fps=${FPS},fade=t=in:st=0:d=0.4,fade=t=out:st=${VFADE_ST}:d=0.8[v];[1:a]afade=t=in:st=0:d=0.05,afade=t=out:st=${AFADE_ST}:d=0.6[a]" \
  -map "[v]" -map "[a]" \
  "${X264[@]}" -r $FPS \
  -c:a aac -b:a 192k -ar 48000 -ac 2 \
  -movflags +faststart "$FINAL"

cp -f "$FINAL" "$FINAL_COPY"

# ----------------------------------------------------------------------------
# STEP 7: verification report
# ============================================================================
echo
echo "================ VERIFICATION ================"
python3 - "$FINAL" "$FINAL_COPY" "$PLAN" "$TOTAL_FRAMES" <<'PYEOF'
import json, os, subprocess, sys

final, final_copy, plan_path, total_frames = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4])
plan = json.load(open(plan_path))


def probe(path, count=False):
    cmd = ["ffprobe", "-v", "error", "-of", "json", "-show_format", "-show_streams"]
    if count:
        cmd.append("-count_frames")
    cmd.append(path)
    return json.loads(subprocess.check_output(cmd, stdin=subprocess.DEVNULL))


d = probe(final, count=True)
fmt = d["format"]
v = [s for s in d["streams"] if s["codec_type"] == "video"][0]
a = [s for s in d["streams"] if s["codec_type"] == "audio"][0]
num, den = v["avg_frame_rate"].split("/")
fps = float(num) / float(den)

print("--- final file ---")
for p in (final, final_copy):
    print("{:8.2f} MB  {}".format(os.path.getsize(p) / 1048576.0, p))
print("container duration : {} s".format(fmt["duration"]))
print("overall bitrate    : {} kbps".format(int(fmt["bit_rate"]) // 1000))
print("video              : {} {}x{} @ {}/{} fps, pix_fmt {}".format(
    v["codec_name"], v["width"], v["height"], num, den, v["pix_fmt"]))
print("video stream       : {} s, {} frames decoded".format(v["duration"], v["nb_read_frames"]))
print("audio              : {} {} Hz {}ch {} kbps".format(
    a["codec_name"], a["sample_rate"], a["channels"], int(a["bit_rate"]) // 1000))
print("audio stream       : {} s".format(a["duration"]))

print("--- sync by construction ---")
vf = int(v["nb_read_frames"])
vd = float(v["duration"])
ad = float(a["duration"])
print("video frames : {} (planned {})".format(vf, total_frames))
print("video length : {:.3f}s | audio length: {:.3f}s | delta: {:.3f}s".format(vd, ad, abs(vd - ad)))
print("duration < 175s : {}".format(float(fmt["duration"]) < 175))

print("--- volume (volumedetect on final audio) ---")
r = subprocess.run(["ffmpeg", "-v", "info", "-i", final, "-map", "0:a",
                    "-af", "volumedetect", "-f", "null", "-"],
                   capture_output=True, text=True, stdin=subprocess.DEVNULL)
for line in r.stderr.splitlines():
    if "mean_volume" in line or "max_volume" in line:
        print(" " + line.split("]")[-1].strip())

print("--- per-beat segments ---")
print("{:<18}{:>7}{:>8}{:>8}{:>10}{:>10}  images".format("beat", "narr", "D_tgt", "frames", "realized", "pad_wav"))
t = 0.0
for b in plan["beats"]:
    pad = float(probe("segments/{}_pad.wav".format(b["id"]))["format"]["duration"])
    t += b["dur"]
    print("{:<18}{:>7.2f}{:>8.2f}{:>8}{:>10.4f}{:>10.4f}  {} img (ends @{:.3f}s)".format(
        b["id"], b["narr"], b["D_target"], b["frames"], b["dur"], pad, len(b["images"]), t))
print("{:<18}{:>7}{:>8}{:>8}{:>10.4f}".format("TOTAL", "", plan["total_dur"], plan["total_frames"], plan["total_dur"]))

print("--- notes / fallbacks ---")
print(open("segments/notes.log").read().strip() or "none")

ok = (vf == total_frames) and abs(vd - ad) <= 0.05 and float(fmt["duration"]) < 175
if not ok:
    print("VERIFICATION FAILED")
    sys.exit(1)
print("VERIFICATION PASSED")
PYEOF
echo "================ BUILD OK ================"
