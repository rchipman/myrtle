"""
Times every word of a BSB chapter against Bob Souer's public-domain reading
(openbible.com/audio/souer), for read-along: the reader highlights each word
as it is spoken and the panel follows the verse.

  <venv>/bin/python -I scripts/audio/align.py <chapter.mp3> <OSIS> <chapter> <url>

Needs torch, torchaudio and soundfile (a scratch venv; not a project
dependency) and ffmpeg. Uses Meta's MMS forced-alignment model
(torchaudio.pipelines.MMS_FA): the text is known, so it finds when each
letter is said rather than guessing words.

The reader streams the reading from openbible.com (Rob, 2026-12-07: no
hosting), so the timings are for exactly the file it serves: align the file
downloaded from <url> and pass the url too.

Writes:
  data/audio/bsb/<OSIS>/<chapter>.json    {src, duration, verses: [{v, start,
      end, words: [[from, to, start, end], ...]}]}, where from/to are UTF-16
      offsets into the verse's BSB text and times are milliseconds.
"""

import json
import os
import re
import subprocess
import sys
import tempfile

import soundfile as sf
import torch
import torchaudio

ROOT = os.getcwd()
mp3, osis, chapter, url = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]

verses = [
    v
    for v in json.load(open(os.path.join(ROOT, "data/bible/bsb", osis, f"{chapter}.json")))[
        "verses"
    ]
    if v.get("text") and not v.get("omitted")
]

# The words, each with its place in its verse. "morning—the" is two words.
WORD = re.compile(r"[A-Za-z0-9’']+(?:-[A-Za-z0-9’']+)*")


def utf16(s: str, i: int) -> int:
    """A Python index as a JavaScript (UTF-16) offset."""
    return len(s[:i].encode("utf-16-le")) // 2


def spoken(w: str) -> str:
    """What the aligner can match: lower-case letters and apostrophes."""
    return re.sub(r"[^a-z']", "", w.lower().replace("’", "'").replace("-", ""))


words = []  # (verse, from, to, spoken form)
for v in verses:
    t = v["text"]
    for m in WORD.finditer(t):
        s = spoken(m.group())
        if s:
            words.append((v["v"], utf16(t, m.start()), utf16(t, m.end()), s))

with tempfile.TemporaryDirectory() as tmp:
    wav = os.path.join(tmp, "a.wav")
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-i", mp3, "-ac", "1", "-ar", "16000", wav],
        check=True,
    )
    data, rate = sf.read(wav, dtype="float32")
waveform = torch.from_numpy(data).unsqueeze(0)

bundle = torchaudio.pipelines.MMS_FA
model = bundle.get_model(with_star=True)
dictionary = bundle.get_dict(star="*")
with torch.inference_mode():
    emission, _ = model(waveform)

# "*" soaks up what the text does not have: the "Genesis chapter 1" the
# narrator reads first, and any section heading.
transcript = ["*"] + [w[3] for w in words] + ["*"]
tokens = [[dictionary[c] for c in w] for w in transcript]
flat = torch.tensor([[t for w in tokens for t in w]], dtype=torch.int32)
alignment, scores = torchaudio.functional.forced_align(emission, flat, blank=0)
spans = torchaudio.functional.merge_tokens(alignment[0], scores[0].exp())

ms_per_frame = 1000 * waveform.size(1) / emission.size(1) / bundle.sample_rate
out_words, i = [], 0
for w in tokens:
    s = spans[i : i + len(w)]
    i += len(w)
    out_words.append((round(s[0].start * ms_per_frame), round(s[-1].end * ms_per_frame)))
out_words = out_words[1:-1]  # drop the stars

by_verse: dict[int, list] = {}
for (v, a, b, _), (start, end) in zip(words, out_words):
    by_verse.setdefault(v, []).append([a, b, start, end])

duration = round(1000 * waveform.size(1) / bundle.sample_rate)
result = {
    "src": url,
    "narrator": "Bob Souer",
    "source": "openbible.com/audio/souer (public domain)",
    "duration": duration,
    "verses": [
        {"v": v, "start": ws[0][2], "end": ws[-1][3], "words": ws}
        for v, ws in sorted(by_verse.items())
    ],
}
out = os.path.join(ROOT, "data/audio/bsb", osis, f"{chapter}.json")
os.makedirs(os.path.dirname(out), exist_ok=True)
json.dump(result, open(out, "w"), separators=(",", ":"))
open(out, "a").write("\n")

lengths = [w[3] - w[2] for ws in by_verse.values() for w in ws]
print(
    f"{osis} {chapter}: {len(words)} words over {duration / 1000:.0f}s; "
    f"word length {min(lengths)}–{max(lengths)} ms, "
    f"verse 1 at {result['verses'][0]['start']} ms"
)
