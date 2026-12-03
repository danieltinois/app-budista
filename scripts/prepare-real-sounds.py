"""Turns real CC0 recordings (BigSoundBank) into the meditation sounds.

Download the MP3 sources first (see assets/sounds/CREDITS.md), then run:
    uv run --no-project scripts/prepare-real-sounds.py <downloads-dir> [out-dir]

Loops (rain, fire) get a seamless equal-power crossfade and RMS normalization;
the bell is cut at the strike and faded out. Output is AAC (.m4a) via afconvert.
"""

import math
import struct
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def read_mono(source: Path, tmp: Path) -> tuple[list[float], int]:
    wav = tmp / (source.stem + ".wav")
    subprocess.run(["afconvert", "-f", "WAVE", "-d", "LEI16", str(source), str(wav)], check=True)
    with wave.open(str(wav)) as w:
        rate, channels, n = w.getframerate(), w.getnchannels(), w.getnframes()
        raw = struct.unpack(f"<{n * channels}h", w.readframes(n))
    mono = [sum(raw[i * channels : (i + 1) * channels]) / (channels * 32768) for i in range(n)]
    return mono, rate


def write(samples: list[float], rate: int, out: Path, tmp: Path, bitrate: int = 128000) -> None:
    wav = tmp / (out.stem + "-out.wav")
    with wave.open(str(wav), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(b"".join(struct.pack("<h", int(max(-1.0, min(1.0, s)) * 32767)) for s in samples))
    subprocess.run(["afconvert", "-f", "m4af", "-d", "aac", "-b", str(bitrate), str(wav), str(out)], check=True)


def rms(samples: list[float]) -> float:
    return math.sqrt(sum(s * s for s in samples) / max(1, len(samples)))


def normalize(samples: list[float], target_rms: float, peak: float = 0.9) -> list[float]:
    gain = target_rms / max(1e-9, rms(samples))
    top = max(abs(s) for s in samples) * gain
    if top > peak:
        gain *= peak / top
    return [s * gain for s in samples]


def loop(samples: list[float], rate: int, start: float, seconds: float, fade: float = 2.5) -> list[float]:
    """Takes `seconds` from `start` and blends the following `fade` seconds into the head."""
    a = int(start * rate)
    n = int(seconds * rate)
    k = int(fade * rate)
    body = samples[a : a + n]
    tail = samples[a + n : a + n + k]
    out = list(body)
    for i in range(k):
        t = i / k
        out[i] = body[i] * math.sin(t * math.pi / 2) + tail[i] * math.cos(t * math.pi / 2)
    return out


def lowpass(samples: list[float], rate: int, cutoff: float) -> list[float]:
    """Two one-pole low-pass stages (12 dB/oct): muffles without coloring the body."""
    a = 1 - math.exp(-2 * math.pi * cutoff / rate)
    s1 = s2 = 0.0
    out = []
    for x in samples:
        s1 += a * (x - s1)
        s2 += a * (s1 - s2)
        out.append(s2)
    return out


def bell(samples: list[float], rate: int, seconds: float = 14.0, fade: float = 4.0) -> list[float]:
    """Starts just before the strike and fades out smoothly."""
    threshold = 0.2 * max(abs(s) for s in samples)
    onset = next(i for i, s in enumerate(samples) if abs(s) > threshold)
    start = max(0, onset - int(0.02 * rate))
    cut = samples[start : start + int(seconds * rate)]
    f = int(fade * rate)
    for i in range(f):
        cut[-f + i] *= math.cos((i / f) * math.pi / 2)
    return cut


# name -> (source file, kind, options)
SOUNDS = {
    # Chosen by ear on 2026-12-03: rain on glass (#1295), muffled so it stays in the background.
    "rain": ("1295.mp3", "loop", {"start": 15.0, "seconds": 40.0, "muffle": 1800.0, "level": 0.065}),
    "fire": ("2856.mp3", "loop", {"start": 15.0, "seconds": 40.0}),
    "bell": ("1110.mp3", "bell", {}),
}


def main() -> None:
    src = Path(sys.argv[1])
    out_dir = Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT / "assets" / "sounds"
    only = set(sys.argv[3:])
    out_dir.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as t:
        tmp = Path(t)
        for name, (source, kind, opts) in SOUNDS.items():
            if only and name not in only:
                continue
            samples, rate = read_mono(src / source, tmp)
            if kind == "loop":
                opts = dict(opts)
                muffle = opts.pop("muffle", None)
                level = opts.pop("level", 0.08)
                looped = loop(samples, rate, **opts)
                if muffle:
                    looped = lowpass(looped, rate, muffle)
                result = normalize(looped, target_rms=level)
            else:
                result = normalize(bell(samples, rate), target_rms=0.12, peak=0.8)
            write(result, rate, out_dir / f"{name}.m4a", tmp)
            print(f"wrote {out_dir / name}.m4a", file=sys.stderr)


if __name__ == "__main__":
    main()
