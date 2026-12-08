"""
Level a sound bed so every clip sits at the same loudness (Rob, 2026-12-08:
"compress and normalize the sounds so the volumes are consistent").

Two passes of ffmpeg's loudnorm (EBU R128): the first measures, the second
brings the clip to TARGET_I LUFS with its swings held to TARGET_LRA and its
peaks under TARGET_TP, then encodes it as the beds are kept (96k mp3,
44.1 kHz). Optionally cuts it to a length with fades at both ends.

    python3 -I scripts/audio/level_bed.py IN OUT [--cut SECONDS]

Run it on the original download, not on a file already levelled: each pass
through mp3 loses a little. The per-clip "gain" in data/audio/beds.json is
then a matter of taste (a storm a touch louder), no longer a repair.
"""

import json
import re
import subprocess
import sys

TARGET_I = -16.0  # LUFS, the same for music and the sound of the scene
TARGET_LRA = 7.0  # LU: a loop with wide swings is gently compressed
TARGET_TP = -1.5  # dBTP
FADE = 2.0  # seconds, at each end when cut


def main() -> None:
    args = sys.argv[1:]
    cut = None
    if "--cut" in args:
        i = args.index("--cut")
        cut = float(args[i + 1])
        del args[i : i + 2]
    if len(args) != 2:
        sys.exit(__doc__)
    src, out = args

    trim = []
    fades = ""
    if cut:
        trim = ["-t", str(cut)]
        fades = f",afade=t=in:d={FADE},afade=t=out:st={cut - FADE}:d={FADE}"

    norm = f"loudnorm=I={TARGET_I}:LRA={TARGET_LRA}:TP={TARGET_TP}"
    first = subprocess.run(
        ["ffmpeg", "-hide_banner", "-nostats", *trim, "-i", src, "-af",
         f"{norm}:print_format=json", "-f", "null", "-"],
        capture_output=True, text=True, check=True,
    ).stderr
    m = json.loads(re.findall(r"\{[^{}]*\}", first)[-1])
    measured = (
        f":measured_I={m['input_i']}:measured_LRA={m['input_lra']}"
        f":measured_TP={m['input_tp']}:measured_thresh={m['input_thresh']}"
        f":offset={m['target_offset']}"
    )
    subprocess.run(
        ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *trim, "-i", src,
         "-af", f"{norm}{measured}{fades}", "-ar", "44100", "-b:a", "96k",
         "-map_metadata", "-1", out],
        check=True,
    )
    print(f"{out}: {m['input_i']} LUFS -> {TARGET_I}")


if __name__ == "__main__":
    main()
