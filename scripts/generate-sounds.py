"""Synthesizes the small UI sounds (tap, right, wrong, lesson end).
The meditation bell, rain and fire are real CC0 recordings: see
scripts/prepare-real-sounds.py and assets/sounds/CREDITS.md.

Run: uv run --no-project scripts/generate-sounds.py [name ...]
Writes WAV files to a temp dir and converts them to AAC (.m4a) in assets/sounds with macOS `afconvert`.
"""

import math
import struct
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

RATE = 44100
OUT = Path(__file__).resolve().parent.parent / "assets" / "sounds"


def write_wav(path: Path, samples: list[float], level: float = 0.89) -> None:
    peak = max(1e-9, max(abs(s) for s in samples))
    scale = level / peak
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(b"".join(struct.pack("<h", int(s * scale * 32767)) for s in samples))


def soft(freqs: list[tuple[float, float, float]], seconds: float, attack: float) -> list[float]:
    """Decaying sines with a slow, rounded (raised-cosine) attack: no clicks, no sharp highs."""
    n = int(seconds * RATE)
    out = []
    for i in range(n):
        t = i / RATE
        a = 0.5 - 0.5 * math.cos(math.pi * min(1.0, t / attack))
        s = sum(amp * math.exp(-t / d) * math.sin(2 * math.pi * f * t) for f, amp, d in freqs)
        out.append(s * a * min(1.0, (n - i) / (0.08 * RATE)))
    return out


# UI sounds chosen by ear on 2026-12-02 (kalimba, drop, sigh, soft bowl).
def tap() -> list[float]:
    """A tiny soft drop for taps."""
    return soft([(320.0, 1.0, 0.035), (640.0, 0.08, 0.02)], 0.14, 0.008)


def correct() -> list[float]:
    """One soft kalimba-like note."""
    return soft([(659.3, 1.0, 0.45), (1318.5, 0.05, 0.12)], 1.1, 0.012)


def gentle() -> list[float]:
    """A low sigh for a wrong answer (no buzz)."""
    return soft([(293.7, 1.0, 0.3)], 0.7, 0.03)


def complete() -> list[float]:
    """Soft singing bowl for the end of a lesson."""
    return soft([(330.0, 1.0, 1.6), (494.0, 0.45, 1.2), (660.0, 0.15, 0.8)], 3.0, 0.05)


# name -> (generator, peak level). UI sounds are kept low on purpose.
SOUNDS = {
    "ui-tap": (tap, 0.24),
    "ui-correct": (correct, 0.14),
    "ui-gentle": (gentle, 0.09),
    "ui-complete": (complete, 0.22),
}


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    only = set(sys.argv[1:])
    with tempfile.TemporaryDirectory() as tmp:
        for name, (make, level, *rest) in SOUNDS.items():
            bitrate = rest[0] if rest else 96000
            if only and name not in only:
                continue
            wav = Path(tmp) / f"{name}.wav"
            write_wav(wav, make(), level)
            target = OUT / f"{name}.m4a"
            subprocess.run(["afconvert", "-f", "m4af", "-d", "aac", "-b", str(bitrate), str(wav), str(target)], check=True)
            print(f"wrote {target}", file=sys.stderr)


if __name__ == "__main__":
    main()
