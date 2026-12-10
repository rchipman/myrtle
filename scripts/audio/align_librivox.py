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
parts (none so far: Deuteronomy 25 looked like one from the part titles,
but it is all in part 18, which runs to 4130 s) is timed over the end of the one joined to the start
of the next, a "*" between verses taking the notices at the join; its
timings list both stretches as "pieces", on one clock that runs through
them, and the reader hands over from one file to the next.

Exodus 22 is not in the recording: part 7, titled "Ch. 11 - 22", ends
with 21:36 and part 8 opens with 23:1 (heard 2026-12-07), so it has no KJV
timings: there the KJV text shows without its player (the BSB still
plays). 2 Chronicles 4 and 8 and Job 14 are skipped the same way
(part 44 runs 3:17 straight into 5:1 and 7:22 into 9:1; part 50 runs
13:28 into 15:1, heard 2026-12-10).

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
6 Exod 1 10; 7 Exod 11 21; 8 Exod 23 33; 9 Exod 34 40
10 Lev 1 11; 11 Lev 12 22; 12 Lev 23 27
13 Num 1 9; 14 Num 10 20; 15 Num 21 30; 16 Num 31 36
17 Deut 1 11; 18 Deut 12 25; 19 Deut 26 34
26 Ruth 1 4
20 Josh 1 10; 21 Josh 11 21; 22 Josh 22 24
23 Judg 1 8; 24 Judg 9 18; 25 Judg 19 21
27 1Sam 1 9; 28 1Sam 10 17; 29 1Sam 18 25; 30 1Sam 26 31
31 2Sam 1 11; 32 2Sam 12 18; 33 2Sam 19 24
34 1Kgs 1 7; 35 1Kgs 8 14; 36 1Kgs 15 21; 37 1Kgs 22 22
38 2Kgs 1 8; 39 2Kgs 9 17; 40 2Kgs 18 25
41 1Chr 1 9; 42 1Chr 10 22; 43 1Chr 23 29
44 2Chr 1 16; 45 2Chr 17 28; 46 2Chr 29 36
47 Ezra 1 10; 48 Neh 1 13; 49 Esth 1 10; 50 Job 1 22; 51 Job 23 42
52 Ps 1 32; 53 Ps 33 57; 54 Ps 58 80; 55 Ps 81 106; 56 Ps 107 137; 57 Ps 138 150
58 Prov 1 18; 59 Prov 19 31; 60 Eccl 1 12; 61 Song 1 8
62 Isa 1 15; 63 Isa 16 32; 64 Isa 33 44; 65 Isa 45 59; 66 Isa 60 66
67 Jer 1 11; 68 Jer 12 24; 69 Jer 25 35; 70 Jer 36 48; 71 Jer 49 52
72 Lam 1 5
73 Ezek 1 14; 74 Ezek 15 24; 75 Ezek 25 36; 76 Ezek 37 48
77 Dan 1 8; 78 Dan 9 12
79 Hos 1 14; 80 Joel 1 3; 81 Amos 1 9; 82 Obad 1 1
83 Jonah 1 4
84 Mic 1 7; 85 Nah 1 3; 86 Hab 1 3; 87 Zeph 1 3; 88 Hag 1 2
89 Zech 1 14
90 Mal 1 4
91 Matt 1 12; 92 Matt 13 22; 93 Matt 23 28
94 Mark 1 9; 95 Mark 10 16
96 Luke 1 8; 97 Luke 9 16; 98 Luke 17 24
99 John 1 8; 100 John 9 18; 101 John 19 21
102 Acts 1 10; 103 Acts 11 20; 104 Acts 21 28
105 Rom 1 16
106 1Cor 1 16; 107 2Cor 1 13; 108 Gal 1 6; 109 Eph 1 6; 110 Phil 1 4; 111 Col 1 4
112 1Thess 1 5; 113 2Thess 1 3; 114 1Tim 1 6; 115 2Tim 1 4; 116 Titus 1 3; 117 Phlm 1 1
118 Heb 1 13; 119 Jas 1 5; 120 1Pet 1 5; 121 2Pet 1 3; 122 1John 1 5; 123 2John 1 1; 124 3John 1 1
125 Jude 1 1; 126 Rev 1 17; 127 Rev 18 22
"""
parts = []
for p in re.split(r"[;\n]", PARTS):
    if p.strip():
        n, osis, a, b = p.split()
        parts.append((int(n), osis, int(a), int(b)))
# chapters the reader skipped (heard 2026-12-10 by decoding the speech at
# each chapter start): Armenta's reading has none of them, so OTHER below
# times another LibriVox reader's reading of each, with a note saying so
missing = {("2Chr", 4), ("2Chr", 8), ("Job", 14)}
# a chapter begun at the end of one part and finished in the next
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


def align(emission: torch.Tensor, words, between: bool = False):
    """Frames [start, end) of each word in the stretch of emission. With
    `between`, a "*" between verses can take what the text does not have
    there (the notices where one part ends and the next begins)."""
    tokens, mine = [["*"]], []
    for i, w in enumerate(words):
        if between and i and w[0] != words[i - 1][0]:
            tokens.append(["*"])
        mine.append(len(tokens))
        tokens.append(list(w[3]))
    tokens.append(["*"])
    ids = [[dictionary[c] for c in w] for w in tokens]
    flat = torch.tensor([[t for w in ids for t in w]], dtype=torch.int32)
    ali, scores = torchaudio.functional.forced_align(emission, flat, blank=0)
    spans = torchaudio.functional.merge_tokens(ali[0], scores[0].exp())
    times, i = [], 0
    for w in ids:
        s = spans[i : i + len(w)]
        i += len(w)
        times.append((s[0].start, s[-1].end))
    return [times[j] for j in mine]


def by_verse(words, times):
    out: dict[int, list] = {}
    for (v, a, b, _), (s, e) in zip(words, times):
        out.setdefault(v, []).append([a, b, round(s), round(e)])
    return [
        {"v": v, "start": ws[0][2], "end": ws[-1][3], "words": ws}
        for v, ws in sorted(out.items())
    ]


def report(osis, ch, n_words, verses, where):
    lengths = [w[3] - w[2] for v in verses for w in v["words"]]
    long = sum(1 for x in lengths if x > 2500)
    short = sum(1 for x in lengths if x < 40)
    flag = "  CHECK" if long or short > len(lengths) * 0.05 else ""
    print(
        f"{osis} {ch}: {n_words} words, {where}; "
        f"{long} over 2.5s, {short} under 40ms{flag}",
        flush=True,
    )


def write(osis, ch, result):
    out = os.path.join(ROOT, "data/audio/kjv", osis, f"{ch}.json")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "w") as f:
        json.dump(result, f, separators=(",", ":"))
        f.write("\n")


def done(osis, ch):
    return os.path.exists(os.path.join(ROOT, "data/audio/kjv", osis, f"{ch}.json"))


# the end of the last part, for a chapter it leaves unfinished:
# (osis, ch) -> (url, emission tail, frame where the tail begins, ms a frame)
carry: dict = {}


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
    todo = [ch for ch in range(first, last + 1) if not done(osis, ch)]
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
        if (osis, ch) in missing:
            continue
        words = chapter_words(osis, ch)
        if ch == last and (osis, ch) in split:
            # begun here, finished in the next part: keep what is left
            carry[(osis, ch)] = (url, emission[:, at:], at, ms)
            continue
        # about 3 words a second; give it half again
        span = round((len(words) / 3 * 1.5 + extra) * 1000 / ms)
        extra = 60
        head = carry.pop((osis, ch), None) if ch == first else None
        if not head and ch == first and (osis, ch) in split:
            # timed already, its first part not heard this run: the next
            # chapter's leading "*" takes the rest of it, given room
            extra = 400
            continue
        if head:
            # the rest of it opens this part: time it over the two joined
            url0, tail, tail_at, ms0 = head
            joined = torch.cat([tail, emission[:, : min(total, span)]], dim=1)
            times = align(joined, words, between=True)
            cut = tail.size(1)
            here = [(s, e) for s, e in times if s >= cut]
            there = [(s, e) for s, e in times if s < cut]
            if not here or not there:
                print(f"{osis} {ch}: not found across the join  CHECK", flush=True)
                at = 0
                continue
            # each piece in its own file's ms; one clock runs through both
            s0 = max(0, round((there[0][0] + tail_at) * ms0) - 400)
            e0 = round((there[-1][1] + tail_at) * ms0) + 600
            s1 = max(0, round((here[0][0] - cut) * ms) - 400)
            e1 = round((here[-1][1] - cut) * ms) + 600
            at1 = e0  # the second piece follows on the clock
            clock = [
                (
                    (s + tail_at) * ms0,
                    (e + tail_at) * ms0,
                )
                if s < cut
                else (
                    at1 + (s - cut) * ms - s1,
                    at1 + (e - cut) * ms - s1,
                )
                for s, e in times
            ]
            end = at1 + (e1 - s1)
            if ch in todo:
                verses = by_verse(words, clock)
                write(
                    osis,
                    ch,
                    {
                        "src": url0,
                        "narrator": "Michael Armenta",
                        "source": "LibriVox (public domain)",
                        "start": s0,
                        "end": end,
                        "duration": end - s0,
                        "pieces": [
                            {"src": url0, "start": s0, "end": e0, "at": s0},
                            {"src": url, "start": s1, "end": e1, "at": at1},
                        ],
                        "verses": verses,
                    },
                )
                report(
                    osis,
                    ch,
                    len(words),
                    verses,
                    f"{s0 / 1000:.0f}s on in part {n - 1}, to "
                    f"{e1 / 1000:.0f}s in part {n}",
                )
            at = here[-1][1] - cut
            continue
        window = min(total, at + span)
        times = [(s + at, e + at) for s, e in align(emission[:, at:window], words)]
        # "Chapter 6. And ...": the star can leave the heading on the first
        # word; a first word held over a second starts just before it ends
        if times and (times[0][1] - times[0][0]) * ms > 1000:
            times[0] = (times[0][1] - round(400 / ms), times[0][1])
        if ch in todo:
            verses = by_verse(words, [(s * ms, e * ms) for s, e in times])
            start = max(0, verses[0]["start"] - 400)
            end = verses[-1]["end"] + 600
            write(
                osis,
                ch,
                {
                    "src": url,
                    "narrator": "Michael Armenta",
                    "source": "LibriVox (public domain)",
                    "start": start,
                    "end": end,
                    "duration": end - start,
                    "verses": verses,
                },
            )
            report(
                osis,
                ch,
                len(words),
                verses,
                f"{start / 1000:.0f}–{end / 1000:.0f}s of part {n}",
            )
        at = times[-1][1]


# Stand-ins for the chapters Armenta skips: another public-domain LibriVox
# KJV reading of just that chapter (Rob, 2026-12-10: "lets put a note on those
# chapters indicating that we had to swap in a different reader"). The file
# may hold more than the chapter (Exodus 17-22): the "*" at either end of the
# alignment takes the rest.
OTHER = {
    ("Exod", 22): ("https://archive.org/download/bible_kjv_01_02_03_0908_librivox/bible_02d_kjv_64kb.mp3", "Darren L. Slider"),
    ("2Chr", 4): ("https://archive.org/download/2chronicleskjv_1403_librivox/2chronicles_04_kjv_64kb.mp3", "Joy Chan"),
    ("2Chr", 8): ("https://archive.org/download/2chronicleskjv_1403_librivox/2chronicles_08_kjv_64kb.mp3", "Joy Chan"),
    ("Job", 14): ("https://archive.org/download/bible_kjv_18_job_version_2_1507_librivox/bookofjob_14_kjv_64kb.mp3", "Peter Tucker"),
}


def align_other(osis: str, ch: int):
    url, narrator = OTHER[(osis, ch)]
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
    ms = 1000 * waveform.size(1) / emission.size(1) / RATE
    words = chapter_words(osis, ch)
    times = align(emission, words)
    if times and (times[0][1] - times[0][0]) * ms > 1000:
        times[0] = (times[0][1] - round(400 / ms), times[0][1])
    times = [(s * ms, e * ms) for s, e in times]
    verses = by_verse(words, times)
    start = max(0, verses[0]["start"] - 400)
    end = min(round(waveform.size(1) * 1000 / RATE), verses[-1]["end"] + 600)
    write(
        osis,
        ch,
        {
            "src": url,
            "narrator": narrator,
            "source": "LibriVox (public domain)",
            "note": f"Michael Armenta's reading skips this chapter, so {narrator} reads it here.",
            "start": start,
            "end": end,
            "duration": end - start,
            "verses": verses,
        },
    )
    report(osis, ch, len(words), verses, f"{start / 1000:.0f}–{end / 1000:.0f}s, {narrator}")


for osis, ch in OTHER:
    if osis in sys.argv[1:] and not done(osis, ch):
        align_other(osis, ch)

for osis in sys.argv[1:]:
    for n, o, a, b in parts:
        if o == osis:
            align_part(n, o, a, b)
