"""
Times every word of the KJV against Michael Armenta's complete reading for
LibriVox (public domain), for read-along in the KJV view.

  <venv>/bin/python -I scripts/audio/align_librivox.py <OSIS> [<OSIS> ...]

The reading comes in 127 parts of about an hour, each several chapters
(archive.org/details/bible_kjv_complete_2001_librivox). The reader streams
the part from archive.org (Rob, 2026-12-07: no hosting) and plays only the
chapter's stretch of it, so each chapter's timings carry the part's url and
where the chapter starts and ends in it. Times are milliseconds into the
part, not into the chapter.

An hour is too long to align in one go, so the script hears the part in
short pieces, then finds each chapter in turn in a window after the last
one. A "*" token either side soaks up what the text does not have: the
LibriVox notice, "Chapter 15", the closing notice.

Each part is downloaded to a temporary folder and deleted once timed;
chapters that already have timings are skipped. A chapter split across two
parts (Deuteronomy 25) is left out for now.

Needs torch, torchaudio and soundfile (a scratch venv) and ffmpeg.
"""

import json
import os
import re
import subprocess
import sys
import tempfile
import urllib.request

import soundfile as sf
import torch
import torchaudio

ROOT = os.getcwd()
ITEM = "https://archive.org/download/bible_kjv_complete_2001_librivox"

# The parts: number, book, first and last chapter (from the item's titles).
PARTS = """
1 Gen 1 14; 2 Gen 15 24; 3 Gen 25 32; 4 Gen 33 43; 5 Gen 44 50
6 Exod 1 10; 7 Exod 11 22; 8 Exod 23 33; 9 Exod 34 40
10 Lev 1 11; 11 Lev 12 22; 12 Lev 23 27
13 Num 1 9; 14 Num 10 20; 15 Num 21 30; 16 Num 31 36
17 Deut 1 11; 18 Deut 12 25; 19 Deut 25 34
26 Ruth 1 4
31 2Sam 1 11; 32 2Sam 12 18; 33 2Sam 19 24
52 Ps 1 32; 53 Ps 33 57; 54 Ps 58 80; 55 Ps 81 106; 56 Ps 107 137; 57 Ps 138 150
62 Isa 1 15; 63 Isa 16 32; 64 Isa 33 44; 65 Isa 45 59; 66 Isa 60 66
67 Jer 1 11; 68 Jer 12 24; 69 Jer 25 35; 70 Jer 36 48; 71 Jer 49 52
77 Dan 1 8; 78 Dan 9 12
83 Jonah 1 4
89 Zech 1 14
91 Matt 1 12; 92 Matt 13 22; 93 Matt 23 28
94 Mark 1 9; 95 Mark 10 16
96 Luke 1 8; 97 Luke 9 16; 98 Luke 17 24
99 John 1 8; 100 John 9 18; 101 John 19 21
105 Rom 1 16
"""
parts = []
for p in re.split(r"[;\n]", PARTS):
    if p.strip():
        n, osis, a, b = p.split()
        parts.append((int(n), osis, int(a), int(b)))
# a chapter in two parts: not yet
split = {
    (osis, ch)
    for (_, osis, a, b) in parts
    for ch in (a, b)
    if sum(1 for (_, o, x, y) in parts if o == osis and x <= ch <= y) > 1
}

WORD = re.compile(r"[A-Za-z0-9’']+(?:-[A-Za-z0-9’']+)*")


def utf16(s: str, i: int) -> int:
    return len(s[:i].encode("utf-16-le")) // 2


def spoken(w: str) -> str:
    return re.sub(r"[^a-z']", "", w.lower().replace("’", "'").replace("-", ""))


bundle = torchaudio.pipelines.MMS_FA
model = bundle.get_model(with_star=True)
dictionary = bundle.get_dict(star="*")
RATE = bundle.sample_rate


def emissions(waveform: torch.Tensor) -> torch.Tensor:
    """The model's view of a long reading, heard 30 s at a time with a
    second either side for context."""
    chunk, ctx = 30 * RATE, RATE
    n = waveform.size(1)
    out = []
    with torch.inference_mode():
        for s in range(0, n, chunk):
            a, b = max(0, s - ctx), min(n, s + chunk + ctx)
            em, _ = model(waveform[:, a:b])
            per = em.size(1) / (b - a)  # frames per sample
            lo = round((s - a) * per)
            hi = lo + round((min(n, s + chunk) - s) * per)
            out.append(em[:, lo:hi])
    return torch.cat(out, dim=1)


def chapter_words(osis: str, ch: int):
    data = json.load(open(os.path.join(ROOT, "data/bible/kjv", osis, f"{ch}.json")))
    words = []
    for v in data["verses"]:
        t = v.get("text") or ""
        if v.get("omitted"):
            continue
        for m in WORD.finditer(t):
            s = spoken(m.group())
            if s:
                words.append((v["v"], utf16(t, m.start()), utf16(t, m.end()), s))
    return words


def align_part(n: int, osis: str, first: int, last: int):
    todo = [
        ch
        for ch in range(first, last + 1)
        if (osis, ch) not in split
        and not os.path.exists(os.path.join(ROOT, "data/audio/kjv", osis, f"{ch}.json"))
    ]
    if not todo:
        return
    url = f"{ITEM}/bible_{n:03d}_kjv_128kb.mp3"
    with tempfile.TemporaryDirectory() as tmp:
        mp3, wav = os.path.join(tmp, "p.mp3"), os.path.join(tmp, "p.wav")
        req = urllib.request.Request(url, headers={"User-Agent": "myrtle-align"})
        with urllib.request.urlopen(req) as r, open(mp3, "wb") as f:
            while block := r.read(1 << 20):
                f.write(block)
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-i", mp3, "-ac", "1", "-ar", str(RATE), wav],
            check=True,
        )
        data, _ = sf.read(wav, dtype="float32")
    waveform = torch.from_numpy(data).unsqueeze(0)
    emission = emissions(waveform)
    total = emission.size(1)
    ms = 1000 * waveform.size(1) / total / RATE  # per frame

    at = 0  # frame where the next chapter's search starts
    extra = 60  # seconds of what is not this chapter's text: notices
    for ch in range(first, last + 1):
        if (osis, ch) in split:
            # the end of a chapter begun in the last part: the next
            # chapter's leading "*" takes it, given room
            extra = 400
            continue
        words = chapter_words(osis, ch)
        # about 3 words a second; give it half again
        window = min(total, at + round((len(words) / 3 * 1.5 + extra) * 1000 / ms))
        extra = 60
        tokens = [[dictionary[c] for c in w] for w in ["*"] + [w[3] for w in words] + ["*"]]
        flat = torch.tensor([[t for w in tokens for t in w]], dtype=torch.int32)
        ali, scores = torchaudio.functional.forced_align(
            emission[:, at:window], flat, blank=0
        )
        spans = torchaudio.functional.merge_tokens(ali[0], scores[0].exp())
        times, i = [], 0
        for w in tokens:
            s = spans[i : i + len(w)]
            i += len(w)
            times.append((s[0].start + at, s[-1].end + at))
        times = times[1:-1]
        # "Chapter 6. And ...": the star can leave the heading on the first
        # word; a first word held over a second starts just before it ends
        if times and (times[0][1] - times[0][0]) * ms > 1000:
            times[0] = (times[0][1] - round(400 / ms), times[0][1])
        end_frame = times[-1][1]
        if ch in todo:
            by_verse: dict[int, list] = {}
            for (v, a, b, _), (s, e) in zip(words, times):
                by_verse.setdefault(v, []).append([a, b, round(s * ms), round(e * ms)])
            verses = [
                {"v": v, "start": ws[0][2], "end": ws[-1][3], "words": ws}
                for v, ws in sorted(by_verse.items())
            ]
            start = max(0, verses[0]["start"] - 400)
            end = verses[-1]["end"] + 600
            result = {
                "src": url,
                "narrator": "Michael Armenta",
                "source": "LibriVox (public domain)",
                "start": start,
                "end": end,
                "duration": end - start,
                "verses": verses,
            }
            out = os.path.join(ROOT, "data/audio/kjv", osis, f"{ch}.json")
            os.makedirs(os.path.dirname(out), exist_ok=True)
            with open(out, "w") as f:
                json.dump(result, f, separators=(",", ":"))
                f.write("\n")
            lengths = [w[3] - w[2] for ws in by_verse.values() for w in ws]
            long = sum(1 for x in lengths if x > 2500)
            short = sum(1 for x in lengths if x < 40)
            flag = "  CHECK" if long or short > len(lengths) * 0.05 else ""
            print(
                f"{osis} {ch}: {len(words)} words, {start / 1000:.0f}–{end / 1000:.0f}s "
                f"of part {n}; {long} over 2.5s, {short} under 40ms{flag}",
                flush=True,
            )
        at = end_frame


for osis in sys.argv[1:]:
    for n, o, a, b in parts:
        if o == osis:
            align_part(n, o, a, b)
