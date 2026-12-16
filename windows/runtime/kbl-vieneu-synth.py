#!/usr/bin/env python3
"""
Local Vietnamese Neural TTS & Zero-Shot Voice Cloning Synthesizer for KBL Worker.
Engine: VieNeu-TTS (v3-Turbo ONNX) + faster-whisper word-boundary alignment.
100% offline/local, 0 VND cost, strict canonical word-boundary guarantee.
"""
import json
import os
import re
import subprocess
import sys
import tempfile
import unicodedata

os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")
os.environ.setdefault("TOKENIZERS_PARALLELISM", "false")
os.environ.setdefault("PYTHONIOENCODING", "utf-8")

ESPEAK_DIR = r"C:\Program Files\eSpeak NG"
if os.path.isdir(ESPEAK_DIR) and ESPEAK_DIR not in os.environ.get("PATH", ""):
    os.environ["PATH"] = ESPEAK_DIR + os.pathsep + os.environ.get("PATH", "")

import numpy as np
import soundfile as sf

VOICE_DIR = os.environ.get("KBL_VOICE_CLONE_DIR", r"D:\KBL\VoiceClone")
CUSTOM_NAMES = (
    "giong-chu-tiem.wav",
    "giong-chu-tiem.mp3",
    "giong-chu-tiem.m4a",
    "giong-chu-tiem.ogg",
    "giong-chu-tiem.flac",
)


def find_custom_voice():
    override = os.environ.get("KBL_VOICE_CLONE_FILE", "").strip()
    if override and os.path.isfile(override):
        return override
    for name in CUSTOM_NAMES:
        p = os.path.join(VOICE_DIR, name)
        if os.path.isfile(p) and os.path.getsize(p) > 4096:
            return p
    return None


def norm_key(s: str) -> str:
    s = unicodedata.normalize("NFD", str(s or "").lower())
    s = "".join(ch for ch in s if unicodedata.category(ch) != "Mn")
    s = s.replace("đ", "d")
    return re.sub(r"[^a-z0-9]+", "", s)


def split_clauses(text: str):
    """Split canonical text into spoken clauses while preserving 100% of original tokens."""
    tokens = re.sub(r"\s+", " ", text.strip()).split(" ")
    clauses = []
    cur = []
    for tok in tokens:
        cur.append(tok)
        end_sent = bool(re.search(r"[.!?…]+$", tok)) and not re.match(r"^\d[\d.,]*$", tok)
        end_comma = bool(re.search(r"[,;:]+$", tok))
        if end_sent or (end_comma and len(cur) >= 7) or len(cur) >= 18:
            clauses.append({
                "tokens": cur,
                "pause_ms": 150 if end_sent else (85 if end_comma else 45),
            })
            cur = []
    if cur:
        clauses.append({"tokens": cur, "pause_ms": 0})
    return clauses


def spoken_preprocess(clause_text: str) -> str:
    """Make Vietnamese gold prices, times & symbols sound completely natural in TTS."""
    s = clause_text
    # 08:00 -> 8 giờ, 08:30 -> 8 giờ 30 phút
    def repl_time(m):
        hh, mm = int(m.group(1)), int(m.group(2))
        return f"{hh} giờ" if mm == 0 else f"{hh} giờ {mm} phút"
    s = re.sub(r"\b(\d{1,2}):(\d{2})(?::\d{2})?\b", repl_time, s)
    # 999.9 -> 999 phẩy 9 (natural Vietnamese gold purity reading)
    s = re.sub(r"\b999\.9\b", "chín chín chín phẩy chín", s)
    s = re.sub(r"\bUSD/oz\b", "đô la mỗi ao", s, flags=re.IGNORECASE)
    s = re.sub(r"\bVND/chỉ\b", "đồng mỗi chỉ", s, flags=re.IGNORECASE)
    s = re.sub(r"\bđồng/chỉ\b", "đồng mỗi chỉ", s, flags=re.IGNORECASE)
    s = re.sub(r"\bđ/chỉ\b", "đồng mỗi chỉ", s, flags=re.IGNORECASE)
    # Strip dot/colon separators in pure SKU codes like KBL-KR4KN4 -> read cleanly
    s = re.sub(r"\bKBL-([A-Z0-9]{4,10})\b", lambda m: "K B L " + " ".join(m.group(1)), s)
    return s


def trim_silence(wav: np.ndarray, sr: int, thresh: float = 0.008) -> np.ndarray:
    if wav.size == 0:
        return wav
    mono = wav if wav.ndim == 1 else wav.mean(axis=1)
    idx = np.where(np.abs(mono) > thresh)[0]
    if idx.size == 0:
        return mono[: min(len(mono), int(sr * 0.2))]
    pad = int(sr * 0.03)
    start = max(0, int(idx[0]) - pad)
    end = min(len(mono), int(idx[-1]) + pad)
    return mono[start:end].astype(np.float32)


def token_weight(tok: str) -> float:
    clean = re.sub(r"[^\w\d]", "", tok)
    digits = len(re.findall(r"\d", tok))
    # Formatted Vietnamese prices like 15.200.000 take ~5-6 syllables to speak
    if digits >= 6:
        return max(12.0, digits * 1.9)
    if digits >= 3:
        return max(6.0, digits * 1.8)
    base = max(2.0, float(len(clean)))
    if re.search(r"[.!?;:,]$", tok):
        base += 1.5
    return base


def interpolate_tokens(tokens, start_ms: float, end_ms: float):
    if not tokens:
        return []
    weights = [token_weight(t) for t in tokens]
    total_w = sum(weights) or 1.0
    span = max(float(len(tokens)) * 45.0, end_ms - start_ms)
    out = []
    cur = start_ms
    for i, (tok, w) in enumerate(zip(tokens, weights)):
        nxt = end_ms if i == len(tokens) - 1 else cur + span * (w / total_w)
        out.append({"part": tok, "start": cur, "end": max(cur + 35.0, nxt)})
        cur = nxt
    return out


def align_clause_words(tokens, c_start_ms: float, c_end_ms: float, whisper_words):
    """Monotonically align Whisper word anchors inside [c_start_ms, c_end_ms] to canonical tokens."""
    local_w = [
        w for w in whisper_words
        if w["end_ms"] > c_start_ms - 60 and w["start_ms"] < c_end_ms + 60 and w["key"]
    ]
    if not local_w:
        return interpolate_tokens(tokens, c_start_ms, c_end_ms)

    # Greedy bounded lookahead monotonic matching for exact/prefix keys
    anchors = {}
    w_idx = 0
    for t_idx, tok in enumerate(tokens):
        tk = norm_key(tok)
        if not tk or re.fullmatch(r"\d+", tk):
            # Numbers often expand into multi-word Vietnamese speech; let neighboring word anchors bracket them.
            continue
        best = None
        for k in range(w_idx, min(len(local_w), w_idx + 6)):
            wk = local_w[k]["key"]
            if wk == tk or (len(tk) >= 3 and (wk.startswith(tk) or tk.startswith(wk))):
                best = k
                break
        if best is not None:
            s_ms = max(c_start_ms, min(c_end_ms - 40.0, local_w[best]["start_ms"]))
            e_ms = max(s_ms + 40.0, min(c_end_ms, local_w[best]["end_ms"]))
            anchors[t_idx] = (s_ms, e_ms)
            w_idx = best + 1

    if not anchors:
        return interpolate_tokens(tokens, c_start_ms, c_end_ms)

    # Fill anchored + interpolated spans cleanly
    out = [None] * len(tokens)
    sorted_idx = sorted(anchors.keys())
    prev_t = -1
    prev_ms = c_start_ms
    for idx in sorted_idx:
        a_start, a_end = anchors[idx]
        if a_start < prev_ms:
            a_start = prev_ms
        if a_end <= a_start + 35.0:
            a_end = min(c_end_ms, a_start + 45.0)
        if idx > prev_t + 1:
            gap_tokens = tokens[prev_t + 1 : idx]
            gap_end = max(prev_ms + 35.0 * len(gap_tokens), a_start)
            for offset, row in enumerate(interpolate_tokens(gap_tokens, prev_ms, gap_end)):
                out[prev_t + 1 + offset] = row
        out[idx] = {"part": tokens[idx], "start": a_start, "end": a_end}
        prev_t = idx
        prev_ms = a_end

    if prev_t < len(tokens) - 1:
        tail_tokens = tokens[prev_t + 1 :]
        for offset, row in enumerate(interpolate_tokens(tail_tokens, prev_ms, max(prev_ms + 35.0 * len(tail_tokens), c_end_ms))):
            out[prev_t + 1 + offset] = row

    return out


def enforce_monotonic(rows, duration_ms: float):
    """Guarantee strict kbl-bulletin-captions.js compatibility: 0 <= start < end <= duration_ms."""
    n = len(rows)
    if n == 0:
        return []
    # Clamp & ensure strictly positive durations
    min_step = min(35.0, max(10.0, (duration_ms - 20.0) / max(1, n)))
    cleaned = []
    last = 0.0
    for i, r in enumerate(rows):
        remain = n - i
        max_end = max(last + min_step, duration_ms - (remain - 1) * min_step)
        s = max(last, float(r["start"]))
        if s > max_end - min_step:
            s = max(last, max_end - min_step)
        e = max(s + min_step, min(max_end, float(r["end"])))
        cleaned.append({"part": r["part"], "start": int(round(s)), "end": int(round(e))})
        last = e
    if cleaned and cleaned[-1]["end"] > int(duration_ms):
        cleaned[-1]["end"] = int(duration_ms)
    return cleaned


def run_whisper_words(wav_path: str, initial_prompt: str):
    try:
        import soxr
        from faster_whisper import WhisperModel
        wav, sr = sf.read(wav_path, dtype="float32")
        if wav.ndim > 1:
            wav = wav.mean(axis=1)
        if sr != 16000:
            wav = soxr.resample(wav, sr, 16000).astype(np.float32)
        model = WhisperModel("base", device="cpu", compute_type="int8")
        segments, _ = model.transcribe(
            wav,
            language="vi",
            word_timestamps=True,
            initial_prompt=initial_prompt[:400],
            vad_filter=False,
        )
        words = []
        for seg in segments:
            for w in (seg.words or []):
                txt = str(w.word or "").strip()
                if not txt:
                    continue
                words.append({
                    "text": txt,
                    "key": norm_key(txt),
                    "start_ms": float(w.start) * 1000.0,
                    "end_ms": float(w.end) * 1000.0,
                })
        return words
    except Exception as ex:
        sys.stderr.write(f"[kbl-vieneu] Whisper refine skipped: {ex}\n")
        return []


def main():
    if len(sys.argv) < 3:
        sys.stderr.write("Usage: kbl-vieneu-synth.py <spec.json> <output.mp3>\n")
        sys.exit(2)
    spec_path = sys.argv[1]
    out_mp3 = sys.argv[2]
    with open(spec_path, "r", encoding="utf-8") as f:
        spec = json.load(f)

    text = re.sub(r"\s+", " ", str(spec.get("text", "")).strip())
    if not text:
        raise ValueError("Empty script text")
    kind = str(spec.get("kind", "gold")).lower()
    ffmpeg = str(spec.get("ffmpeg", "ffmpeg"))
    rate = float(spec.get("rate", 1.0))

    from vieneu import Vieneu

    tts = Vieneu()
    sr = int(getattr(tts, "sample_rate", 24000) or 24000)
    custom_ref = find_custom_voice()
    preset_voice = spec.get("voice") or ("Thục Đoan" if kind == "guide" else "Thùy Dung")

    clauses = split_clauses(text)
    chunks = []
    clause_spans = []
    cursor_samples = 0

    for cl in clauses:
        raw_clause = " ".join(cl["tokens"])
        spoken = spoken_preprocess(raw_clause)
        if custom_ref:
            wav = tts.infer(text=spoken, ref_audio=custom_ref, denoise=True)
        else:
            wav = tts.infer(text=spoken, voice=preset_voice)
        wav = trim_silence(np.asarray(wav, dtype=np.float32), sr)
        if wav.size < int(sr * 0.12):
            wav = np.zeros(int(sr * 0.25), dtype=np.float32)
        c_start_ms = (cursor_samples / sr) * 1000.0
        chunks.append(wav)
        cursor_samples += wav.size
        c_end_ms = (cursor_samples / sr) * 1000.0
        clause_spans.append((cl["tokens"], c_start_ms, c_end_ms))
        if cl["pause_ms"] > 0:
            pause = np.zeros(int(sr * (cl["pause_ms"] / 1000.0)), dtype=np.float32)
            chunks.append(pause)
            cursor_samples += pause.size

    # Tail cushion 180ms
    chunks.append(np.zeros(int(sr * 0.18), dtype=np.float32))
    full_wav = np.concatenate(chunks)
    peak = float(np.max(np.abs(full_wav))) if full_wav.size else 0.0
    if peak > 1e-4:
        full_wav = np.clip(full_wav * (0.90 / peak), -0.98, 0.98)

    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tf:
        wav_path = tf.name
    try:
        sf.write(wav_path, full_wav, sr)
        tempo = max(0.92, min(1.10, rate))
        if abs(tempo - 1.0) >= 0.02:
            # Apply gentle tempo adjustment with FFmpeg atempo and scale clause spans accordingly
            scaled_wav = wav_path + ".tempo.wav"
            subprocess.run(
                [ffmpeg, "-y", "-nostdin", "-i", wav_path, "-af", f"atempo={tempo:.3f}", scaled_wav],
                check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
            )
            os.replace(scaled_wav, wav_path)
            clause_spans = [(toks, s / tempo, e / tempo) for (toks, s, e) in clause_spans]
            info = sf.info(wav_path)
            duration_ms = (info.frames / info.samplerate) * 1000.0
        else:
            duration_ms = (full_wav.size / sr) * 1000.0

        whisper_words = run_whisper_words(wav_path, text)
        aligned_rows = []
        for toks, c_start, c_end in clause_spans:
            aligned_rows.extend(align_clause_words(toks, c_start, c_end, whisper_words))
        final_rows = enforce_monotonic(aligned_rows, duration_ms)

        # Encode crisp 128k MP3
        subprocess.run(
            [
                ffmpeg, "-y", "-nostdin", "-i", wav_path,
                "-af", "highpass=f=75,acompressor=threshold=-18dB:ratio=2.2:attack=10:release=120",
                "-c:a", "libmp3lame", "-b:a", "128k", out_mp3,
            ],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
        with open(out_mp3 + ".json", "w", encoding="utf-8") as jf:
            json.dump(final_rows, jf, ensure_ascii=False)

        meta = {
            "engine": "vieneu-local",
            "voiceProfile": ("clone:" + os.path.basename(custom_ref)) if custom_ref else ("vieneu:" + preset_voice),
            "whisperAnchored": len(whisper_words),
            "tokens": len(final_rows),
            "durationMs": int(round(duration_ms)),
        }
        print(json.dumps(meta, ensure_ascii=False))
    finally:
        try:
            os.remove(wav_path)
        except OSError:
            pass


if __name__ == "__main__":
    main()
