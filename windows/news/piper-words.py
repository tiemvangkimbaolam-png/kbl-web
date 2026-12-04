"""Synthesize Vietnamese audio locally and derive word times from Piper sample counts."""

import json
import re
import sys
import wave
from pathlib import Path

import numpy as np
from piper import PiperVoice, SynthesisConfig


def columns(voice, tokens):
    phonemes, ends = [], []
    for index, token in enumerate(tokens):
        if index:
            phonemes.append(" ")
        parts = voice.phonemize(token)
        symbols = [symbol for part in parts for symbol in [*part, " "]]
        phonemes.extend(symbols[:-1] or [" "])
        ends.append(len(phonemes))
    return phonemes, ends


def synthesize(model, request, target, metadata):
    voice = PiperVoice.load(model, include_alignments=True)
    rate = voice.config.sample_rate
    voice_config = SynthesisConfig(length_scale=1.0 / request["rate"], noise_scale=0.5, noise_w_scale=0.33)
    words, cursor = [], 0
    with wave.open(str(target), "wb") as audio:
        audio.setparams((1, 2, rate, 0, "NONE", "not compressed"))
        for sentence in re.split(r"(?<=[.!?…])\s+", request["text"]):
            all_tokens = sentence.split()
            for i in range(0, len(all_tokens), 28):
                tokens = all_tokens[i:i + 28]
                phonemes, ends = columns(voice, tokens)
                ids = voice.phonemes_to_ids(phonemes)
                result = voice.phoneme_ids_to_audio(ids, voice_config, include_alignments=True)
                if not isinstance(result, tuple):
                    raise ValueError("Model Piper does not expose sample alignments")
                pcm, samples = result
                if len(ids) != len(samples) or int(np.sum(samples)) != len(pcm):
                    raise ValueError("Piper sample alignments do not match produced audio")

                pad = len(voice.config.phoneme_id_map.get("_", []))
                position = len(voice.config.phoneme_id_map.get("^", [])) + pad
                first = position
                splits = []
                for j, phoneme in enumerate(phonemes, start=1):
                    position += len(voice.config.phoneme_id_map.get(phoneme, [])) + pad
                    if j in ends:
                        splits.append(position)
                for token, last in zip(tokens, splits, strict=True):
                    start = cursor + int(np.sum(samples[:first]))
                    end = cursor + int(np.sum(samples[:last]))
                    if start >= end:
                        raise ValueError("Piper word does not have aligned samples")
                    words.append({"text": token, "start": start / rate, "end": end / rate})
                    first = last
                audio.writeframes((np.clip(pcm, -1, 1) * 32767).astype("<i2").tobytes())
                cursor += len(pcm)
            silence = rate // 8
            audio.writeframes(bytes(silence * 2))
            cursor += silence
    metadata.write_text(json.dumps({"timings": words, "duration": cursor / rate}, ensure_ascii=False), encoding="utf-8")


if __name__ == "__main__":
    model, request, target, metadata = map(Path, sys.argv[1:])
    synthesize(model, json.loads(request.read_text(encoding="utf-8")), target, metadata)
