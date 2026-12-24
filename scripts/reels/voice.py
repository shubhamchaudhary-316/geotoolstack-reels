"""
Kai's voice for one reel.

Chatterbox (MIT, Resemble AI), its built-in voice, with lively settings. They are fixed so every reel sounds the same.
Each scene is voiced on its own, trimmed of silence, then joined with short
pauses, so scene boundaries in the video match the audio exactly.

  python scripts/reels/voice.py <script.json> <out dir> [--device cpu|cuda]

Writes <out>/voice.wav (mono, 24 kHz, about -20 dBFS RMS) and <out>/voice.json:
where each scene sits in voice.wav, plus how long the voicing took.
"""
import argparse
import json
import pathlib
import time

import numpy as np
import soundfile as sf

EXAGGERATION = 0.7
CFG_WEIGHT = 0.35
SEED = 7  # same seed every reel: steadier delivery from reel to reel
LEAD_IN = 0.12  # silence before the first word, seconds
GAP_AFTER_HOOK = 0.25
GAP = 0.45  # pause between scenes
TARGET_RMS_DBFS = -20.0


def trim(wav, sr, top_db=40):
    import librosa

    _, (a, b) = librosa.effects.trim(wav, top_db=top_db, frame_length=1024, hop_length=256)
    pad = int(0.04 * sr)
    return wav[max(0, a - pad) : min(len(wav), b + pad)]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("script")
    ap.add_argument("out")
    ap.add_argument("--device", default="cpu")
    args = ap.parse_args()
    out = pathlib.Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    scenes = json.loads(pathlib.Path(args.script).read_text())["scenes"]

    import torch
    from chatterbox.tts import ChatterboxTTS

    t0 = time.time()
    model = ChatterboxTTS.from_pretrained(device=args.device)
    load_s = time.time() - t0
    sr = model.sr

    parts, meta, gen_s = [], [], 0.0
    cursor = LEAD_IN
    for i, scene in enumerate(scenes):
        torch.manual_seed(SEED + i)
        t1 = time.time()
        wav = model.generate(scene["say"], exaggeration=EXAGGERATION, cfg_weight=CFG_WEIGHT)
        took = time.time() - t1
        gen_s += took
        wav = trim(wav.squeeze(0).cpu().numpy().astype(np.float32), sr)
        dur = len(wav) / sr
        sf.write(out / f"scene-{i}.wav", wav, sr)
        meta.append({"kind": scene["kind"], "file": f"scene-{i}.wav", "start": round(cursor, 3), "seconds": round(dur, 3), "voicingSeconds": round(took, 1)})
        print(f"scene {i} {scene['kind']}: {dur:.2f} s of audio in {took:.1f} s", flush=True)
        parts.append(wav)
        cursor += dur + (GAP_AFTER_HOOK if i == 0 else GAP)

    # Join: lead-in, scene, gap, scene, ... (no gap after the last scene).
    total = int(round((cursor - (GAP_AFTER_HOOK if len(scenes) == 1 else GAP)) * sr)) + 1
    voice = np.zeros(total, dtype=np.float32)
    for m, wav in zip(meta, parts):
        a = int(round(m["start"] * sr))
        voice[a : a + len(wav)] += wav[: max(0, total - a)]
    rms = float(np.sqrt(np.mean(voice[voice != 0] ** 2)) or 1e-9)
    voice *= 10 ** (TARGET_RMS_DBFS / 20) / rms
    peak = float(np.abs(voice).max())
    if peak > 0.97:
        voice *= 0.97 / peak
    sf.write(out / "voice.wav", voice, sr)

    audio_s = sum(m["seconds"] for m in meta)
    info = {
        "engine": "chatterbox-tts",
        "settings": {"exaggeration": EXAGGERATION, "cfg_weight": CFG_WEIGHT, "seed": SEED},
        "device": args.device,
        "torchThreads": torch.get_num_threads(),
        "sampleRate": sr,
        "seconds": round(len(voice) / sr, 3),
        "scenes": meta,
        "modelLoadSeconds": round(load_s, 1),
        "voicingSeconds": round(gen_s, 1),
        "audioSeconds": round(audio_s, 2),
        "voicingSecondsPer30sAudio": round(gen_s / audio_s * 30, 1),
    }
    (out / "voice.json").write_text(json.dumps(info, indent=2) + "\n")
    print(json.dumps({k: info[k] for k in ("device", "torchThreads", "modelLoadSeconds", "voicingSeconds", "audioSeconds", "voicingSecondsPer30sAudio")}), flush=True)


if __name__ == "__main__":
    main()
