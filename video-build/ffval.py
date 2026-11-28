#!/usr/bin/env python3
"""Robust ffprobe value extractor for build_video.sh.

Avoids the MPEG-TS quirk where `-show_entries stream=...` prints every entry
twice (the stream appears both inside [PROGRAM] and at top level): we parse
ffprobe's JSON output instead.

Usage: ffval.py <file> <mode>
  fdur          container duration (format.duration), e.g. "13.466667"
  vframes       exact decoded frame count of first video stream (-count_frames)
  vdims         "WxH" of first video stream
  vkey:<key>    value of <key> in first video stream
  akey:<key>    value of <key> in first audio stream
Prints -1 on any failure (never raises).
"""
import json
import subprocess
import sys


def probe(path, count_frames=False):
    cmd = ["ffprobe", "-v", "error", "-of", "json", "-show_format", "-show_streams"]
    if count_frames:
        cmd.append("-count_frames")
    cmd.append(path)
    out = subprocess.run(cmd, capture_output=True, text=True, timeout=600,
                         stdin=subprocess.DEVNULL)
    if out.returncode != 0:
        raise RuntimeError(out.stderr.strip())
    return json.loads(out.stdout)


def first_video(d):
    for s in d.get("streams", []):
        if s.get("codec_type") == "video":
            return s
    raise KeyError("no video stream")


def first_audio(d):
    for s in d.get("streams", []):
        if s.get("codec_type") == "audio":
            return s
    raise KeyError("no audio stream")


def main():
    path, mode = sys.argv[1], sys.argv[2]
    try:
        if mode == "vframes":
            print(int(first_video(probe(path, True))["nb_read_frames"]))
        elif mode == "fdur":
            print(probe(path)["format"]["duration"])
        elif mode == "vdims":
            v = first_video(probe(path))
            print("{}x{}".format(v["width"], v["height"]))
        elif mode.startswith("vkey:") or mode.startswith("akey:"):
            s = (first_video if mode.startswith("vkey:") else first_audio)(probe(path))
            print(s[mode[5:]])
        else:
            raise ValueError("bad mode: " + mode)
    except Exception:
        print(-1)


if __name__ == "__main__":
    main()
