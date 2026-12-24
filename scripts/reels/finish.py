"""
Finish and check one rendered reel.

  python scripts/reels/finish.py <raw.mp4> <out dir>

1. One ffmpeg loudnorm pass to -14 LUFS (video stream copied, not re-encoded).
2. ffprobe checks: 1080×1920, 30 fps, 22–45 s, audio present; the measured
   loudness must land within 1 LU of -14.
3. A 6-frame contact sheet (evenly spaced) and a cover frame.

Writes <out>/reel.mp4, contact.jpg, cover.jpg and check.json. Exits 1 if a
check fails, so a bad reel never reaches R2.
"""
import json
import pathlib
import re
import subprocess
import sys

TARGET_LUFS = -14.0


def run(*args):
    return subprocess.run(args, check=True, capture_output=True, text=True)


def loudness(path):
    err = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    summary = err[err.rfind("Summary:") :]
    i = float(re.search(r"I:\s+(-?[\d.]+) LUFS", summary).group(1))
    peak = re.search(r"Peak:\s+(-?[\d.]+|-inf) dBFS", summary)
    return i, float(peak.group(1)) if peak and peak.group(1) != "-inf" else None


def main():
    raw, out = sys.argv[1], pathlib.Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    reel = str(out / "reel.mp4")

    before, _ = loudness(raw)
    run("ffmpeg", "-loglevel", "error", "-y", "-i", raw, "-c:v", "copy", "-af", f"loudnorm=I={TARGET_LUFS}:TP=-1.5:LRA=11", "-ar", "48000", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", reel)
    after, true_peak = loudness(reel)

    probe = json.loads(run("ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", reel).stdout)
    v = next(s for s in probe["streams"] if s["codec_type"] == "video")
    audio = [s for s in probe["streams"] if s["codec_type"] == "audio"]
    dur = float(probe["format"]["duration"])
    num, den = (int(x) for x in v["r_frame_rate"].split("/"))
    fps = num / den
    checks = {
        "size 1080x1920": (v["width"], v["height"]) == (1080, 1920),
        "30 fps": abs(fps - 30) < 0.01,
        "length 22-45 s": 22 <= dur <= 45,
        "audio present": bool(audio),
        "loudness -14 LUFS (±1)": abs(after - TARGET_LUFS) <= 1.0,
        "h264": v["codec_name"] == "h264",
    }

    # Contact sheet: 6 evenly spaced frames, 3 across, 2 down. Cover: 1 s in (the hook).
    frames = []
    for k in range(6):
        f = str(out / f"sheet-{k}.jpg")
        run("ffmpeg", "-loglevel", "error", "-y", "-ss", f"{(k + 0.5) * dur / 6:.3f}", "-i", reel, "-frames:v", "1", "-vf", "scale=360:640", f)
        frames.append(f)
    run("ffmpeg", "-loglevel", "error", "-y", "-i", str(out / "sheet-%d.jpg"), "-vf", "tile=3x2:padding=8:color=white", "-frames:v", "1", str(out / "contact.jpg"))
    for f in frames:
        pathlib.Path(f).unlink()
    run("ffmpeg", "-loglevel", "error", "-y", "-ss", "1.0", "-i", reel, "-frames:v", "1", "-q:v", "2", str(out / "cover.jpg"))

    report = {
        "file": "reel.mp4",
        "width": v["width"],
        "height": v["height"],
        "fps": round(fps, 3),
        "seconds": round(dur, 2),
        "audioStreams": len(audio),
        "loudnessBeforeLUFS": before,
        "loudnessLUFS": after,
        "samplePeakDBFS": true_peak,
        "bytes": int(probe["format"]["size"]),
        "checks": checks,
        "passed": all(checks.values()),
    }
    (out / "check.json").write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps(report, indent=2))
    if not report["passed"]:
        print("::error::reel failed: " + ", ".join(k for k, ok in checks.items() if not ok))
        sys.exit(1)


if __name__ == "__main__":
    main()
