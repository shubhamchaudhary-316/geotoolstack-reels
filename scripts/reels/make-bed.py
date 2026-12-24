"""
Placeholder music bed and a whoosh for the reels.

Instead of downloading a
CC0 track, this synthesises one from scratch (soft pad + plucked arpeggio,
92 BPM, C – Am – F – G), so there is no licence or provenance question at all:
it's ours, and we release it as CC0. Same for the whoosh played on scene cuts.
Deterministic: the same length gives the same file.

  python scripts/reels/make-bed.py <seconds> <bed.wav> <whoosh.wav>

The bed is mixed at about -40 dBFS RMS, 20 dB under the voice (voice.py puts
the voice at -20 dBFS RMS); the final loudnorm pass brings the mix to -14 LUFS.
"""
import sys
import wave

import numpy as np

SR = 44100
BPM = 92
BED_RMS_DBFS = -40.0
NOTE = {"F2": 87.31, "G2": 98.0, "A2": 110.0, "B2": 123.47, "C3": 130.81, "D3": 146.83, "E3": 164.81, "G3": 196.0, "B3": 246.94}
CHORDS = [  # two bars each
    ["C3", "E3", "G3", "B3"],
    ["A2", "C3", "E3", "G3"],
    ["F2", "A2", "C3", "E3"],
    ["G2", "B2", "D3", "E3"],
]


def onepole(x, a):
    y = np.empty_like(x)
    acc = 0.0
    for i, v in enumerate(x):
        acc += a * (v - acc)
        y[i] = acc
    return y


def bed(seconds):
    n = int(seconds * SR)
    t = np.arange(n) / SR
    beat = 60 / BPM
    chord_len = 8 * beat
    pad = np.zeros(n)
    pluck = np.zeros(n)
    c = 0
    start = 0.0
    while start < seconds:
        notes = [NOTE[x] for x in CHORDS[c % len(CHORDS)]]
        a, b = int(start * SR), min(n, int((start + chord_len + 1.0) * SR))
        tt = t[a:b] - start
        env = np.minimum(1, tt / 0.9) * np.clip((chord_len + 1.0 - tt) / 1.0, 0, 1)
        for f in notes:
            for detune in (-0.12, 0.0, 0.12):  # cents-ish spread for warmth
                ff = f * (1 + detune / 100)
                pad[a:b] += env * (np.sin(2 * np.pi * ff * tt) + 0.25 * np.sin(4 * np.pi * ff * tt)) / 3
        # eighth-note arpeggio an octave up
        for k in range(16):
            s = start + k * beat / 2
            if s >= seconds:
                break
            f = notes[[0, 1, 2, 3, 2, 1, 2, 3][k % 8]] * 2
            a2, b2 = int(s * SR), min(n, int((s + 1.2) * SR))
            tp = t[a2:b2] - s
            pluck[a2:b2] += np.sin(2 * np.pi * f * tp) * np.exp(-tp / 0.22) * (0.9 if k % 2 == 0 else 0.6)
        start += chord_len
        c += 1
    pad = onepole(pad, 0.08)
    left = pad + 0.55 * pluck
    d = int(0.011 * SR)
    right = pad + 0.55 * np.concatenate([np.zeros(d), pluck[:-d]])
    mix = np.stack([left, right], axis=1)
    fade = np.minimum(1, np.minimum(t / 1.0, (seconds - t) / 1.2))[:, None]
    mix *= np.clip(fade, 0, 1)
    rms = np.sqrt(np.mean(mix**2))
    return (mix * (10 ** (BED_RMS_DBFS / 20) / rms)).astype(np.float32)


def whoosh(seconds=0.45):
    n = int(seconds * SR)
    t = np.arange(n) / SR
    rng = np.random.default_rng(3)
    noise = rng.standard_normal(n)
    # the filter opens then closes: a soft swish
    sweep = 0.02 + 0.25 * np.sin(np.pi * t / seconds) ** 2
    y = np.empty(n)
    acc = 0.0
    for i in range(n):
        acc += sweep[i] * (noise[i] - acc)
        y[i] = acc
    y *= np.sin(np.pi * t / seconds) ** 1.5
    y = y / np.abs(y).max() * 10 ** (-22 / 20)
    return np.stack([y, y], axis=1).astype(np.float32)


def write_wav(path, x):
    """16-bit stereo WAV with the standard library, so this needs only numpy."""
    pcm = (np.clip(x, -1, 1) * 32767).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(x.shape[1])
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


if __name__ == "__main__":
    secs, bed_path, whoosh_path = float(sys.argv[1]), sys.argv[2], sys.argv[3]
    write_wav(bed_path, bed(secs))
    write_wav(whoosh_path, whoosh())
    print(f"bed {secs:.1f} s -> {bed_path}; whoosh -> {whoosh_path}")
