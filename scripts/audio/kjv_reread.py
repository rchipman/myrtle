"""
Re-times a stretch of a KJV chapter where Michael Armenta stumbled and read a
phrase again. The aligner times the first reading and loads the whole repeat
onto one word, so the highlight sits on that word for several seconds (the
log flags the chapter CHECK). This times the words to the second reading
instead, a "*" before them taking the false start, so the highlight waits
while he goes back and then follows the reading he finished.

  <venv>/bin/python -I scripts/audio/kjv_reread.py <OSIS> <ch> <v>:<i> <v>:<j>

Words i of verse v to j of verse v (0-based, inclusive) are re-timed over the
stretch they span now. The last word must come after the repeat, so the
second reading is the only one it can follow (e.g. the verse's last word, or
the next verse's first). Streams just that stretch from archive.org.
"""

import json
import os
import subprocess
import sys

import numpy as np
import torch

sys.argv, args = sys.argv[:1], sys.argv[1:]
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import align_librivox as al  # noqa: E402  (its own run loop sees no books)

osis, ch = args[0], int(args[1])
(va, ia), (vb, ib) = [tuple(int(x) for x in a.split(":")) for a in args[2:4]]
path = os.path.join(al.ROOT, "data/audio/kjv", osis, f"{ch}.json")
data = json.load(open(path))
words = al.chapter_words(osis, ch)
verses = {v["v"]: v for v in data["verses"]}

# the stretch, in chapter order: (verse, index within the verse)
picked = []
for v in sorted(verses):
    for i, _ in enumerate(verses[v]["words"]):
        if (va, ia) <= (v, i) <= (vb, ib):
            picked.append((v, i))
text = {}
for w in words:
    text.setdefault(w[0], []).append(w)
s0 = verses[va]["words"][ia][2] - 200
e0 = verses[vb]["words"][ib][3] + 200

raw = subprocess.run(
    ["ffmpeg", "-v", "error", "-ss", str(s0 / 1000), "-t", str((e0 - s0) / 1000),
     "-i", data["src"], "-ac", "1", "-ar", str(al.RATE), "-f", "f32le", "-"],
    capture_output=True, check=True,
).stdout
wave = torch.from_numpy(np.frombuffer(raw, dtype=np.float32).copy()).unsqueeze(0)
emission = al.emissions(wave)
ms = 1000 * wave.size(1) / emission.size(1) / al.RATE

# a "*" before the words takes the false start; none after, so the words
# must run to the end of the stretch
tokens = [["*"]] + [list(text[v][i][3]) for v, i in picked]
ids = [[al.dictionary[c] for c in t] for t in tokens]
flat = torch.tensor([[t for w in ids for t in w]], dtype=torch.int32)
ali, scores = al.torchaudio.functional.forced_align(emission, flat, blank=0)
spans = al.torchaudio.functional.merge_tokens(ali[0], scores[0].exp())
k = len(ids[0])
for (v, i), t in zip(picked, ids[1:]):
    s = spans[k : k + len(t)]
    k += len(t)
    w = verses[v]["words"][i]
    w[2], w[3] = round(s0 + s[0].start * ms), round(s0 + s[-1].end * ms)
for v in {v for v, _ in picked}:
    verses[v]["start"] = verses[v]["words"][0][2]
    verses[v]["end"] = verses[v]["words"][-1][3]
al.write(osis, ch, data)
al.report(osis, ch, len(words), data["verses"], f"re-timed {va}:{ia}–{vb}:{ib}")
