"""Synthesizes the app sounds (meditation bell, rain, fire and the small UI sounds)
so the app ships no third-party audio.

Run: uv run --no-project scripts/generate-sounds.py [name ...]
Writes WAV files to a temp dir and converts them to AAC (.m4a) in assets/sounds with macOS `afconvert`.
"""

import math
import random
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


def bell(seconds: float = 7.0) -> list[float]:
    """Singing-bowl style bell: inharmonic partials with slow decay and a soft attack."""
    partials = [(1.0, 1.0, 2.2), (2.71, 0.45, 1.6), (5.15, 0.22, 1.0), (8.43, 0.10, 0.6)]
    base = 392.0
    n = int(seconds * RATE)
    out = []
    for i in range(n):
        t = i / RATE
        attack = min(1.0, t / 0.008)
        s = 0.0
        for ratio, amp, decay in partials:
            f = base * ratio
            # a slightly detuned twin gives the gentle beating of a real bowl
            s += amp * math.exp(-t / decay) * (math.sin(2 * math.pi * f * t) + 0.6 * math.sin(2 * math.pi * (f + 1.3) * t))
        fade = min(1.0, (n - i) / (0.3 * RATE))
        out.append(s * attack * fade)
    return out


def seamless(samples: list[float], crossfade: float = 1.5) -> list[float]:
    """Crossfades the tail into the head so the loop has no click."""
    k = int(crossfade * RATE)
    body = samples[: len(samples) - k]
    tail = samples[len(samples) - k :]
    for i in range(k):
        a = i / k
        body[i] = body[i] * a + tail[i] * (1 - a)
    return body


def rain(seconds: float = 24.0, seed: int = 7) -> list[float]:
    rnd = random.Random(seed)
    n = int(seconds * RATE)
    out = []
    lp = 0.0
    hp_prev_in = 0.0
    hp = 0.0
    drops: list[list[float]] = []
    for _ in range(n):
        white = rnd.uniform(-1, 1)
        lp += 0.35 * (white - lp)  # soften the hiss
        hp = 0.97 * (hp + lp - hp_prev_in)  # remove rumble
        hp_prev_in = lp
        if rnd.random() < 0.0009:
            drops.append([rnd.uniform(0.3, 1.0), rnd.uniform(0.0015, 0.004) * RATE, 0.0])
        d = 0.0
        alive = []
        for drop in drops:
            amp, length, pos = drop
            d += amp * math.exp(-pos / (length / 4)) * rnd.uniform(-1, 1)
            drop[2] = pos + 1
            if pos < length:
                alive.append(drop)
        drops = alive
        out.append(0.6 * hp + 0.25 * d)
    return seamless(out)


def fire(seconds: float = 24.0, seed: int = 11) -> list[float]:
    rnd = random.Random(seed)
    n = int(seconds * RATE)
    out = []
    brown = 0.0
    lp = 0.0
    crackles: list[list[float]] = []
    for i in range(n):
        brown = 0.995 * brown + 0.04 * rnd.uniform(-1, 1)
        lp += 0.02 * (brown - lp)
        flicker = 0.75 + 0.25 * math.sin(2 * math.pi * 0.23 * i / RATE) * math.sin(2 * math.pi * 0.071 * i / RATE)
        if rnd.random() < 0.00035:
            crackles.append([rnd.uniform(0.2, 1.0), rnd.uniform(0.002, 0.012) * RATE, 0.0])
        c = 0.0
        alive = []
        for cr in crackles:
            amp, length, pos = cr
            c += amp * math.exp(-pos / (length / 5)) * rnd.uniform(-1, 1)
            cr[2] = pos + 1
            if pos < length:
                alive.append(cr)
        crackles = alive
        out.append(2.2 * lp * flicker + 0.35 * c)
    return seamless(out)


def tone(freqs: list[tuple[float, float, float]], seconds: float, attack: float = 0.004) -> list[float]:
    """Sum of decaying sines: (frequency, amplitude, decay seconds)."""
    n = int(seconds * RATE)
    out = []
    for i in range(n):
        t = i / RATE
        s = sum(a * math.exp(-t / d) * math.sin(2 * math.pi * f * t) for f, a, d in freqs)
        fade = min(1.0, (n - i) / (0.05 * RATE))
        out.append(s * min(1.0, t / attack) * fade)
    return out


def tap(seed: int = 3) -> list[float]:
    """Soft wooden 'toc' for buttons: a short knock with a tiny noise transient."""
    rnd = random.Random(seed)
    body = tone([(210.0, 1.0, 0.018), (520.0, 0.35, 0.010), (1180.0, 0.12, 0.006)], 0.09, attack=0.0015)
    return [s + 0.08 * rnd.uniform(-1, 1) * math.exp(-i / (0.003 * RATE)) for i, s in enumerate(body)]


def correct() -> list[float]:
    """Two gentle rising bell tones."""
    first = tone([(784.0, 1.0, 0.35), (1568.0, 0.25, 0.2)], 0.22)
    second = tone([(1046.5, 1.0, 0.5), (2093.0, 0.2, 0.25)], 0.7)
    return first + second


def gentle() -> list[float]:
    """Neutral, warm single tone for a wrong answer (no buzz)."""
    return tone([(392.0, 1.0, 0.25), (588.0, 0.3, 0.18)], 0.45, attack=0.01)


def complete() -> list[float]:
    """Short singing-bowl chord for the end of a lesson."""
    return tone([(330.0, 1.0, 1.4), (494.0, 0.6, 1.1), (660.0, 0.35, 0.8), (895.0, 0.15, 0.5)], 2.6, attack=0.01)


# name -> (generator, peak level). UI sounds are kept low on purpose.
SOUNDS = {
    "bell": (bell, 0.89),
    "rain": (rain, 0.89),
    "fire": (fire, 0.89),
    "ui-tap": (tap, 0.35),
    "ui-correct": (correct, 0.45),
    "ui-gentle": (gentle, 0.35),
    "ui-complete": (complete, 0.55),
}


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    only = set(sys.argv[1:])
    with tempfile.TemporaryDirectory() as tmp:
        for name, (make, level) in SOUNDS.items():
            if only and name not in only:
                continue
            wav = Path(tmp) / f"{name}.wav"
            write_wav(wav, make(), level)
            target = OUT / f"{name}.m4a"
            subprocess.run(["afconvert", "-f", "m4af", "-d", "aac", "-b", "96000", str(wav), str(target)], check=True)
            print(f"wrote {target}", file=sys.stderr)


if __name__ == "__main__":
    main()
