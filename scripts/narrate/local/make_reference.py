"""Makes a synthetic pt-BR male reference voice with Kokoro (Apache 2.0).

Chatterbox takes its timbre and accent from a short reference clip. A
synthetic Kokoro voice gives a native Brazilian accent without cloning
any real person.

Usage: python make_reference.py <out_dir>
"""

import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro import KPipeline

TEXT = (
    "Respire com calma. Hoje vamos conhecer uma história antiga, contada sem pressa, "
    "como quem conversa ao pé do fogo. Cada capítulo é um convite para ouvir com atenção, "
    "com o coração tranquilo e a mente aberta."
)
VOICES = ["pm_alex", "pm_santa"]


def main() -> None:
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    pipeline = KPipeline(lang_code="p")
    for voice in VOICES:
        chunks = [audio for _, _, audio in pipeline(TEXT, voice=voice, speed=0.9)]
        audio = np.concatenate([np.asarray(c) for c in chunks])
        target = out / f"kokoro-{voice}.wav"
        sf.write(target, audio, 24000, subtype="PCM_16")
        print(f"reference: {target} ({len(audio) / 24000:.1f} s)", flush=True)


if __name__ == "__main__":
    main()
