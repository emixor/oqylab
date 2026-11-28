#!/usr/bin/env python3
"""Verify Russian TTS audio via faster-whisper (numpy input, no PyAV)."""
import subprocess, sys, json
import numpy as np
from faster_whisper import WhisperModel

def load_audio(path: str) -> np.ndarray:
    """Decode any audio to mono float32 16kHz via ffmpeg."""
    out = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", "16000", "-"],
        capture_output=True, check=True).stdout
    return np.frombuffer(out, dtype=np.float32)

def transcribe(model, path: str):
    audio = load_audio(path)
    segs, info = model.transcribe(audio, language="ru", beam_size=5, vad_filter=False)
    text = " ".join(s.text.strip() for s in segs)
    return text, info

if __name__ == "__main__":
    model = WhisperModel("small", device="cpu", compute_type="int8")
    for path in sys.argv[1:]:
        try:
            text, info = transcribe(model, path)
            print(f"=== {path} ===")
            print(text)
            print()
        except Exception as e:
            print(f"=== {path} === ERROR: {e}")
