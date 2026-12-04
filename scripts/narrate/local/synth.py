"""Local narration with Chatterbox Multilingual (MIT).

Usage: python synth.py jobs.json
jobs.json: {"voice": {...voice.json...}, "jobs": [{"text": "...", "out": "/abs/path.wav"}, ...]}

Long paragraphs are split into sentences (the model is steadier on short
inputs) and joined with a short breath of silence. Output: 16-bit mono WAV
at the model's sample rate.
"""

import json
import re
import sys
import wave
from pathlib import Path

import torch
from chatterbox.mtl_tts import ChatterboxMultilingualTTS

SENTENCE = re.compile(r"(?<=[.!?…;:])\s+")
BREATH_S = 0.25


def device() -> str:
    if torch.backends.mps.is_available():
        return "mps"
    return "cpu"


def sentences(text: str) -> list[str]:
    parts = [p.strip() for p in SENTENCE.split(text) if p.strip()]
    return parts or [text]


def write_wav(path: Path, audio: torch.Tensor, rate: int) -> None:
    samples = (
        audio.squeeze().clamp(-1, 1).mul(32767).to(torch.int16).cpu().numpy().tobytes()
    )
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(samples)


def main() -> None:
    spec = json.loads(Path(sys.argv[1]).read_text())
    voice = spec["voice"]
    model = ChatterboxMultilingualTTS.from_pretrained(device=device())
    rate = model.sr
    silence = torch.zeros(1, int(BREATH_S * rate))
    for job in spec["jobs"]:
        pieces = []
        for sentence in sentences(job["text"]):
            wav = model.generate(
                sentence,
                language_id=voice.get("language", "pt"),
                audio_prompt_path=voice.get("audioPrompt") or None,
                exaggeration=voice.get("exaggeration", 0.5),
                cfg_weight=voice.get("cfgWeight", 0.5),
                temperature=voice.get("temperature", 0.8),
            )
            pieces += [wav.cpu(), silence]
        write_wav(Path(job["out"]), torch.cat(pieces[:-1], dim=1), rate)
        print(f"ok {job['out']}", flush=True)


if __name__ == "__main__":
    main()
