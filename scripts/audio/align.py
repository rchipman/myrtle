"""
Times every word of a BSB chapter against Bob Souer's public-domain reading
(openbible.com/audio/souer), for read-along: the reader highlights each word
as it is spoken and the panel follows the verse.

  <venv>/bin/python -I scripts/audio/align.py <OSIS> [<OSIS> ...]
  <venv>/bin/python -I scripts/audio/align.py --voice kjv-sophia Exod:22 2Chr:4

--voice times one of openbible.com's AI voices instead (VOICES below, the
ones offered in src/lib/content/narrators.ts), into data/audio/<voice>/.
A book can be narrowed to one chapter as <OSIS>:<chapter>.

Each chapter's reading is downloaded to a temporary folder, timed, and
deleted; chapters that already have timings are skipped.

Needs torch, torchaudio and soundfile (a scratch venv; not a project
dependency) and ffmpeg. Uses Meta's MMS forced-alignment model
(torchaudio.pipelines.MMS_FA): the text is known, so it finds when each
letter is said rather than guessing words.

The reader streams the reading from openbible.com (Rob, 2026-12-07: no
hosting), so the timings are for exactly the file it serves.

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
import urllib.request

import soundfile as sf
import torch
import torchaudio

ROOT = os.getcwd()
BASE = "https://openbible.com/audio/souer"
# openbible.com's AI voices (Rob, 2026-12-11): the folder under
# data/audio/ -> (version, folder on openbible.com, file suffix, name)
VOICES = {
    "bsb-sophia": ("bsb", "sophia", "_S", "Sophia"),
    "bsb-david": ("bsb", "david", "_D", "David"),
    "bsb-arabella": ("bsb", "arabella", "_A", "Arabella"),
    "bsb-frederick-surrey": ("bsb", "bsb_frederick_surrey", "_FS", "Frederick Surrey"),
    "kjv-sophia": ("kjv", "kjv_sophia", "_S", "Sophia"),
}
# openbible.com's file names: book number and its own short name
FILES = {
    "Gen": "01_Gen", "Exod": "02_Exo", "Lev": "03_Lev", "Num": "04_Num",
    "Deut": "05_Deu", "Josh": "06_Jos", "Judg": "07_Jdg", "Ruth": "08_Rut",
    "1Sam": "09_1Sa", "2Sam": "10_2Sa", "1Kgs": "11_1Ki", "2Kgs": "12_2Ki",
    "1Chr": "13_1Ch", "2Chr": "14_2Ch", "Ezra": "15_Ezr", "Neh": "16_Neh",
    "Esth": "17_Est", "Job": "18_Job", "Ps": "19_Psa", "Prov": "20_Pro",
    "Eccl": "21_Ecc", "Song": "22_Sng", "Isa": "23_Isa", "Jer": "24_Jer",
    "Lam": "25_Lam", "Ezek": "26_Ezk", "Dan": "27_Dan", "Hos": "28_Hos",
    "Joel": "29_Jol", "Amos": "30_Amo", "Obad": "31_Oba", "Jonah": "32_Jon",
    "Mic": "33_Mic", "Nah": "34_Nam", "Hab": "35_Hab", "Zeph": "36_Zep",
    "Hag": "37_Hag", "Zech": "38_Zec", "Mal": "39_Mal", "Matt": "40_Mat",
    "Mark": "41_Mrk", "Luke": "42_Luk", "John": "43_Jhn", "Acts": "44_Act",
    "Rom": "45_Rom", "1Cor": "46_1Co", "2Cor": "47_2Co", "Gal": "48_Gal",
    "Eph": "49_Eph", "Phil": "50_Php", "Col": "51_Col", "1Thess": "52_1Th",
    "2Thess": "53_2Th", "1Tim": "54_1Ti", "2Tim": "55_2Ti", "Titus": "56_Tts",
    "Phlm": "57_Phm", "Heb": "58_Heb", "Jas": "59_Jas", "1Pet": "60_1Pe",
    "2Pet": "61_2Pe", "1John": "62_1Jn", "2John": "63_2Jn", "3John": "64_3Jn",
    "Jude": "65_Jud", "Rev": "66_Rev",
}

# The words, each with its place in its verse. "morning—the" is two words.
WORD = re.compile(r"[A-Za-z0-9’']+(?:-[A-Za-z0-9’']+)*")


def utf16(s: str, i: int) -> int:
    """A Python index as a JavaScript (UTF-16) offset."""
    return len(s[:i].encode("utf-16-le")) // 2


def spoken(w: str) -> str:
    """What the aligner can match: lower-case letters and apostrophes."""
    return re.sub(r"[^a-z']", "", w.lower().replace("’", "'").replace("-", ""))


bundle = torchaudio.pipelines.MMS_FA
model = bundle.get_model(with_star=True)
dictionary = bundle.get_dict(star="*")


def align(
    mp3: str,
    osis: str,
    chapter: int,
    url: str,
    text: str = "bsb",
    out_dir: str = "bsb",
    narrator: str = "Bob Souer",
    source: str = "openbible.com/audio/souer (public domain)",
) -> str:
    verses = [
        v
        for v in json.load(
            open(os.path.join(ROOT, "data/bible", text, osis, f"{chapter}.json"))
        )["verses"]
        if v.get("text") and not v.get("omitted")
    ]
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
        data, _ = sf.read(wav, dtype="float32")
    waveform = torch.from_numpy(data).unsqueeze(0)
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
        out_words.append(
            (round(s[0].start * ms_per_frame), round(s[-1].end * ms_per_frame))
        )
    out_words = out_words[1:-1]  # drop the stars

    by_verse: dict[int, list] = {}
    for (v, a, b, _), (start, end) in zip(words, out_words):
        by_verse.setdefault(v, []).append([a, b, start, end])

    duration = round(1000 * waveform.size(1) / bundle.sample_rate)
    result = {
        "src": url,
        "narrator": narrator,
        "source": source,
        "duration": duration,
        "verses": [
            {"v": v, "start": ws[0][2], "end": ws[-1][3], "words": ws}
            for v, ws in sorted(by_verse.items())
        ],
    }
    out = os.path.join(ROOT, "data/audio", out_dir, osis, f"{chapter}.json")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "w") as f:
        json.dump(result, f, separators=(",", ":"))
        f.write("\n")

    # a word held for seconds, or a run of words squeezed into nothing, is
    # the aligner losing its place: worth a listen
    lengths = [w[3] - w[2] for ws in by_verse.values() for w in ws]
    long = sum(1 for n in lengths if n > 2500)
    short = sum(1 for n in lengths if n < 40)
    flag = "  CHECK" if long or short > len(lengths) * 0.05 else ""
    return (
        f"{osis} {chapter}: {len(words)} words over {duration / 1000:.0f}s; "
        f"{long} over 2.5s, {short} under 40ms{flag}"
    )


args = sys.argv[1:]
voice = None
if args[:1] == ["--voice"]:
    voice, args = args[1], args[2:]
    if voice not in VOICES:
        sys.exit(f"unknown voice {voice}: one of {', '.join(VOICES)}")
text, folder, suffix, name = VOICES[voice] if voice else ("bsb", "souer", "", "Bob Souer")
out_dir = voice or "bsb"
source = (
    "openbible.com (AI voice)" if voice else "openbible.com/audio/souer (public domain)"
)

for arg in args:
    osis, _, only = arg.partition(":")
    texts = os.path.join(ROOT, "data/bible", text, osis)
    chapters = (
        [int(only)]
        if only
        else sorted(int(f[:-5]) for f in os.listdir(texts) if f.endswith(".json"))
    )
    for ch in chapters:
        if os.path.exists(os.path.join(ROOT, "data/audio", out_dir, osis, f"{ch}.json")):
            continue
        url = (
            f"https://openbible.com/audio/{folder}/"
            f"{text.upper()}_{FILES[osis]}_{ch:03d}{suffix}.mp3"
        )
        with tempfile.TemporaryDirectory() as tmp:
            mp3 = os.path.join(tmp, "c.mp3")
            req = urllib.request.Request(url, headers={"User-Agent": "myrtle-align"})
            with urllib.request.urlopen(req) as r, open(mp3, "wb") as f:
                f.write(r.read())
            print(
                align(mp3, osis, ch, url, text, out_dir, name, source),
                flush=True,
            )
