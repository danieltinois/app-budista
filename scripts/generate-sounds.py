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


def rain(seconds: float = 24.0, seed: int = 33) -> list[float]:
    """Rain on a window (chosen by ear on 2026-12-02): a warm pink-noise bed
    plus individual droplets, each a short sine whose pitch glides down."""
    rnd = random.Random(seed)
    n = int(seconds * RATE)
    drops_per_s, big_per_s, bed_gain, drop_gain, cutoff = 28, 10, 0.7, 0.32, 1000
    b0 = b1 = b2 = b3 = b4 = b5 = b6 = 0.0
    lp1 = lp2 = 0.0
    a = 1 - math.exp(-2 * math.pi * cutoff / RATE)
    drops: list[list[float]] = []  # amp, freq, decay (samples), age, phase, glide
    out = []
    p_small = drops_per_s / RATE
    p_big = big_per_s / RATE
    for i in range(n):
        w = rnd.uniform(-1, 1)
        # pink noise (Paul Kellet) through two one-pole low-passes: soft, no hiss
        b0 = 0.99886 * b0 + w * 0.0555179
        b1 = 0.99332 * b1 + w * 0.0750759
        b2 = 0.96900 * b2 + w * 0.1538520
        b3 = 0.86650 * b3 + w * 0.3104856
        b4 = 0.55000 * b4 + w * 0.5329522
        b5 = -0.7616 * b5 - w * 0.0168980
        pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11
        b6 = w * 0.115926
        lp1 += a * (pink - lp1)
        lp2 += a * (lp1 - lp2)
        slow = 0.85 + 0.15 * math.sin(2 * math.pi * 0.07 * i / RATE) * math.sin(2 * math.pi * 0.031 * i / RATE)
        if rnd.random() < p_small:
            drops.append([rnd.uniform(0.15, 0.6), rnd.uniform(1400, 3800), rnd.uniform(0.003, 0.009) * RATE, 0, 0.0, rnd.uniform(0.35, 0.6)])
        if rnd.random() < p_big:
            drops.append([rnd.uniform(0.4, 1.0), rnd.uniform(420, 900), rnd.uniform(0.012, 0.03) * RATE, 0, 0.0, rnd.uniform(0.5, 0.75)])
        d = 0.0
        alive = []
        for dr in drops:
            amp, f, dec, age, ph, glide = dr
            fi = f * (glide + (1 - glide) * math.exp(-age / dec))
            ph += 2 * math.pi * fi / RATE
            d += amp * math.exp(-age / dec) * math.sin(ph) * min(1.0, age / 12)
            dr[3] = age + 1
            dr[4] = ph
            if age < dec * 6:
                alive.append(dr)
        drops = alive
        out.append(bed_gain * lp2 * slow + drop_gain * d)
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
    "bell": (bell, 0.89),
    "rain": (rain, 0.6, 128000),
    "fire": (fire, 0.89),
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
