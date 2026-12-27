"""
Times every word of a path's narration clips (narration-reads-prompt), so a
Path stop read aloud can light each word as it is heard (narration-captions,
path-narration-follow-along).

  node ~/Dev/studio/kit/heavy.mjs run myrtle align-narration -- \\
    <venv>/bin/python -I scripts/audio/align-narration.py <path> [--only k1,k2] [--check] [--mps]

Always through heavy.mjs: it loads torch (about 3 GB), one at a time on the Mac.

--only times just those clips and keeps the rest of the timings file.
--trim-at k=ms[,k=ms] cuts those clips at ms (where the words begin, after
the pause that follows a lead remnant), then times them again.

The venv is align.py's (torch, torchaudio, soundfile; not a project
dependency): "$MYRTLE_DATA/align-venv" by default. Uses the same Meta MMS
forced aligner: the words are known, so it finds when each is said.

A clip whose first word starts late spoke something before it: the
direction narrate.mjs sends ("Say warmly:"; this TTS model speaks any
direction, and Rob heard the old style note read out, 2026-12-20). Such a
clip is trimmed just before its first word, faded in again, and timed
again, and it is named in the output. Run it after every fetch.

--mps runs the model on a Mac's GPU, for a run of hundreds of clips.

--check prints what the item's Done when asks for and exits 1 on a miss:
the fit of clip length against words (its fixed overhead), clips that still
open with the lead (heard_lead: the model reads the first 3 s letter by
letter), clips with no timings, and clip edges louder than -50 dB RMS in
their first or last 30 ms. A clip it names: find where its words begin and
cut it there with --trim-at. Timing alone missed 7 of 687 the first time.

Reads data/audio/narration/<path>.json ({key: {src, hash, ms, text}}) and
the clips under public/. Writes data/audio/narration/<path>.words.json:
{key: [[from, to, start, end], ...]}, from/to UTF-16 offsets into the clip's
text and start/end in milliseconds from the start of the clip file.
"""

import difflib
import hashlib
import json
import math
import os
import re
import subprocess
import sys
import tempfile
from collections import deque
from concurrent.futures import ThreadPoolExecutor

import soundfile as sf
import torch
import torchaudio

ROOT = os.getcwd()
WORD = re.compile(r"[A-Za-z0-9’']+(?:[-,:][A-Za-z0-9’']+)*")
# a clip's first word starts by about 300 ms (its 120 ms pad, a breath);
# past this, the narrator said something first. "Say warmly:" puts it at
# 1.5 to 2 s (narrate.mjs LEAD; 5 probes, 2026-12-20)
LATE_MS = 600
# what narrate.mjs sends before each line (its LEAD), aligned to find it
LEAD = "Say warmly"
PAD_MS = 120


def utf16(s: str, i: int) -> int:
    return len(s[:i].encode("utf-16-le")) // 2


def spoken(w: str) -> str:
    return re.sub(r"[^a-z']", "", w.lower().replace("’", "'").replace("-", ""))


bundle = torchaudio.pipelines.MMS_FA
GPU = "--mps" in sys.argv


def on_device(net):
    """The model, on the GPU with --mps; its answer always comes back on the
    CPU, where the aligning is done."""
    if not GPU:
        return net
    net = net.to("mps")

    def run(w):
        out = net(w.to("mps"))[0].cpu()
        torch.mps.empty_cache()
        return out, None

    return run


model = on_device(bundle.get_model(with_star=True))
dictionary = bundle.get_dict(star="*")


def load(mp3: str):
    with tempfile.TemporaryDirectory() as tmp:
        wav = os.path.join(tmp, "a.wav")
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-i", mp3, "-ac", "1", "-ar", "16000", wav],
            check=True,
        )
        data, _ = sf.read(wav, dtype="float32")
    return torch.from_numpy(data).unsqueeze(0)


def words_of(text: str):
    """(from, to, tokens) per word. A number is said as words the text does
    not spell ("1965"), so it is matched by the wildcard."""
    out = []
    for m in WORD.finditer(text):
        w = m.group()
        s = "*" if re.search(r"\d", w) else spoken(w)
        if s:
            out.append((utf16(text, m.start()), utf16(text, m.end()), s))
    return out


def align(mp3: str, text: str, lead: str = ""):
    """Each word's [from, to, start, end]. With a lead, it is aligned too
    (and left out of the result): a lead never spoken is squeezed into the
    first ~200 ms, one spoken pushes the first word past LATE_MS. The
    wildcard alone misses it when the first word is long ("Elijah")."""
    waveform = load(mp3)
    with torch.inference_mode():
        emission, _ = model(waveform)
    words = words_of(text)
    said = [spoken(w) for w in lead.split() if spoken(w)]
    transcript = ["*"] + said + [w[2] for w in words] + ["*"]
    tokens = [[dictionary[c] for c in w] for w in transcript]
    flat = torch.tensor([[t for w in tokens for t in w]], dtype=torch.int32)
    alignment, scores = torchaudio.functional.forced_align(emission, flat, blank=0)
    spans = torchaudio.functional.merge_tokens(alignment[0], scores[0].exp())
    ms_per_frame = 1000 * waveform.size(1) / emission.size(1) / bundle.sample_rate
    times, i = [], 0
    for w in tokens:
        s = spans[i : i + len(w)]
        i += len(w)
        times.append((round(s[0].start * ms_per_frame), round(s[-1].end * ms_per_frame)))
    times = times[1 + len(said) : -1]
    return [[a, b, s, e] for (a, b, _), (s, e) in zip(words, times)]


def fit_words(timed, length_ms: int):
    """No word runs into the silent pad, and every word keeps a time of its
    own: fitWords in narration-clip.mjs, the same rule."""
    last = length_ms - PAD_MS
    late = next((i for i, t in enumerate(timed) if t[2] >= last), len(timed))
    for t in timed[:late]:
        t[3] = min(t[3], last)
    n = len(timed) - late
    if n:
        prev = timed[late - 1] if late else None
        start = max(
            prev[2] + 1 if prev else 0,
            min(prev[3] if prev else 0, last - 250 * n),
        )
        step = max(1, (last - start) / n)
        for i, t in enumerate(timed[late:]):
            t[2] = round(start + i * step)
            t[3] = round(start + (i + 1) * step)
    return timed


plain = None


def ahead(paths, n=8):
    """Each path with its decoded clip, a few decoded ahead of the model:
    ffmpeg, not the model, was most of a check's time over 6,000 clips."""
    with ThreadPoolExecutor(4) as pool:
        waiting = deque()
        for p in paths:
            waiting.append(pool.submit(load, p))
            if len(waiting) >= n:
                yield waiting.popleft().result()
        while waiting:
            yield waiting.popleft().result()


def opening(mp3: str, wave=None) -> str:
    """The clip's first 3 s read letter by letter with the aligner's model
    (no wildcard, greedy): "saywarmlybacktotheroad..." for a clip that still
    has its lead, "backtotheroad..." for a clean one."""
    global plain
    plain = plain or (on_device(bundle.get_model(with_star=False)), bundle.get_dict())
    m, d = plain
    letters = {i: c for c, i in d.items()}
    w = (load(mp3) if wave is None else wave)[:, : bundle.sample_rate * 3]
    with torch.inference_mode():
        em, _ = m(w)
    out, prev = [], None
    for i in em[0].argmax(-1).tolist():
        if i != prev and i != 0:
            out.append(letters.get(i, ""))
        prev = i
    return re.sub(r"[^a-z]", "", "".join(out))


def letters_of(text: str) -> str:
    return re.sub(r"[^a-z]", "", text.lower())


def heard_lead(mp3: str, text: str, read=None) -> bool:
    """Does the clip open with the lead? Timing alone can't tell: a short
    first word ("A new king") times late on its own."""
    said = (opening(mp3) if read is None else read)[:14]
    own = letters_of(text)[:18]
    if re.search(r"warm|sayw", own):
        # its own words hold it ("What did God say would...", "a swarm of
        # bees"): only a clip that opens on the lead has it
        return said.startswith("sayw") and not own.startswith("sayw")
    if re.search(r"warm|sayw", said):
        return True
    # misspelled: "saymarmlyhebeat", "saymwormlywhatdid"
    like = lambda w: difflib.SequenceMatcher(None, w[:10], "saywarmly").ratio()
    return like(said) >= 0.7 and like(own) < 0.5


# "Verse 5" takes 0.6 s or more; its number alone, about 0.3
NUMBERED_MS = 450


def clipped(read: str, text: str, timed=None) -> bool:
    """Was the first word cut off? Find where the rest of the words begin in
    what the model reads (opening), and see that enough was said before it for the
    first word: "Hello and welcome" read as "oandwelcome" is cut; names read
    by ear ("feroorders" for "Pharaoh orders") are not. The model writes
    nothing for a number, nor for the word before it ("Verse 12 says" reads
    "says"), so there the time spent before the third word tells."""
    if timed and len(timed) > 2 and re.search(r"\d", text.split()[1]):
        return timed[2][2] - PAD_MS < NUMBERED_MS
    words = [letters_of(w) for w in text.split()]
    words = [w for w in words if w]
    if len(words) < 2 or len(words[0]) < 3:
        return False
    said, rest = read[:40], "".join(words[1:])[:8]
    m = difflib.SequenceMatcher(None, said, rest).find_longest_match(
        0, len(said), 0, len(rest)
    )
    if m.size < 4:
        return False  # can't place the rest: say nothing
    # and the first sound isn't the first word's ("Psalms" read short as
    # "soms" shifts the match, but it still opens on its "t" of "The")
    return m.a - m.b < 0.5 * len(words[0]) and said[:1] != words[0][:1]


def trim(mp3: str, start_ms: int):
    """Cut everything before start_ms, fade in again, pad as narrate.mjs does."""
    with tempfile.TemporaryDirectory() as tmp:
        out = os.path.join(tmp, "t.mp3")
        subprocess.run(
            [
                "ffmpeg", "-v", "error", "-y", "-ss", f"{start_ms / 1000:.3f}",
                "-i", mp3, "-af",
                f"afade=t=in:d=0.03,adelay={PAD_MS}:all=1",
                "-ar", "24000", "-ac", "1", "-b:a", "48k", out,
            ],
            check=True,
        )
        os.replace(out, mp3)


def duration_ms(mp3: str) -> int:
    r = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "csv=p=0", mp3],
        check=True, capture_output=True, text=True,
    )
    return round(float(r.stdout) * 1000)


def edge_db(wave):
    w = wave[0]
    n = int(0.03 * bundle.sample_rate)

    def db(x):
        rms = math.sqrt(float((x**2).mean()) or 1e-12)
        return 20 * math.log10(max(rms, 1e-12))

    return db(w[:n]), db(w[-n:])


def main():
    args = sys.argv[1:]
    if not args:
        sys.exit("usage: align-narration.py <path> [--check]")
    path_id, check = args[0], "--check" in args
    mfile = os.path.join(ROOT, "data/audio/narration", f"{path_id}.json")
    wfile = os.path.join(ROOT, "data/audio/narration", f"{path_id}.words.json")
    manifest = json.load(open(mfile))
    clip = lambda k: os.path.join(ROOT, "public", manifest[k]["src"].lstrip("/"))

    if check:
        timed = json.load(open(wfile)) if os.path.exists(wfile) else {}
        miss, late, cut, loud = [], [], [], []
        waves = ahead([clip(k) for k in manifest])
        for i, ((k, v), wave) in enumerate(zip(manifest.items(), waves)):
            if i % 500 == 0:
                print(f"{i}/{len(manifest)} {k}", flush=True)
            if not timed.get(k):
                miss.append(k)
            read = opening(clip(k), wave)
            if heard_lead(clip(k), v["text"], read):
                late.append(k)
            elif clipped(read, v["text"], timed.get(k)):
                cut.append(f"{k} (reads {read[:16]})")
            a, b = edge_db(wave)
            if a > -50 or b > -50:
                loud.append(f"{k} ({a:.0f}/{b:.0f} dB)")
        xs = [len(v["text"].split()) for v in manifest.values()]
        ys = [v["ms"] for v in manifest.values()]
        n, sx, sy = len(xs), sum(xs), sum(ys)
        sxx, sxy = sum(x * x for x in xs), sum(x * y for x, y in zip(xs, ys))
        slope = (n * sxy - sx * sy) / (n * sxx - sx * sx)
        overhead = (sy - slope * sx) / n
        print(f"{n} clips: {overhead / 1000:.2f} s fixed + {1000 / slope:.2f} words a second")
        print(
            f"no timings: {len(miss)}  speaks first: {len(late)}  "
            f"start cut off: {len(cut)}  loud edges: {len(loud)}"
        )
        for k in (miss + late + cut + loud)[:40]:
            print("  ", k)
        bad = miss or late or cut or loud or overhead > 2000
        sys.exit(1 if bad else 0)

    # --trim-at key=ms[,key=ms]: cut a clip the check flags where you heard
    # its words begin (a lead remnant the aligner can't place, before a
    # pause), then time it again
    cuts = {}
    if "--trim-at" in args:
        for kv in args[args.index("--trim-at") + 1].split(","):
            k, ms = kv.split("=")
            cuts[k] = int(ms)
    only = args[args.index("--only") + 1].split(",") if "--only" in args else None
    only = list(cuts) if cuts else only
    out = json.load(open(wfile)) if only and os.path.exists(wfile) else {}
    trimmed, still, changed = [], [], False
    for i, (k, v) in enumerate(sorted(manifest.items())):
        if only and k not in only:
            continue
        mp3 = clip(k)
        # trim only a clip the model hears the lead in: on a clean clip the
        # lead, aligned anyway, can push the first word late and cut it
        if k in cuts:
            cut = cuts[k]  # asked for: cut where told, however early
        elif heard_lead(mp3, v["text"]):
            ws = align(mp3, v["text"], LEAD)
            cut = ws[0][2] - 150 if ws and ws[0][2] > LATE_MS else None
        else:
            cut = None
        if cut is not None:
            trim(mp3, max(0, cut))
            trimmed.append(k)
        # measured every time, so a run stopped after a trim heals on the next
        ms = duration_ms(mp3)
        if v["ms"] != ms:
            v["ms"], changed = ms, True
        # the player's URL for these bytes (clip-versions.mjs): a trimmed clip
        # is never served from a cache beside its new timings
        with open(mp3, "rb") as f:
            data = f.read()
        ver = hashlib.sha1(b"blob %d\0" % len(data) + data).hexdigest()[:12]
        if v.get("v") != ver:
            v["v"], changed = ver, True
        out[k] = fit_words(align(mp3, v["text"]), ms)
        if heard_lead(mp3, v["text"]):
            still.append(k)
        if i % 50 == 0:
            print(f"{i}/{len(manifest)} {k}", flush=True)
    with open(wfile, "w") as f:
        json.dump(out, f, separators=(",", ":"))
        f.write("\n")
    if changed:
        with open(mfile, "w") as f:
            json.dump(manifest, f, indent=1, ensure_ascii=False)
            f.write("\n")
    print(f"timed {len(out)} clips into {wfile}; trimmed {len(trimmed)}")
    for k in trimmed:
        print("  trimmed", k)
    for k in still:
        print("  still opens with the lead, cut it with --trim-at:", k)
    sys.exit(1 if still else 0)


main()
