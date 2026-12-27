"""
Listens to a narration's clips for words said wrong, left out or added
(questions-read-aloud-land): each clip is read letter by letter with the
aligner's own model (Meta MMS, no wildcard, greedy) and laid against its text.

  <venv>/bin/python -I scripts/audio/listen.py <path> [--limit n] [--only k1,k2] [--mps]
  ... --report        (no model: judge the letters already read)

The venv is align.py's ("$MYRTLE_DATA/align-venv"); one process at a time.
Letters read are kept in $MYRTLE_DATA/listen/<path>.jsonl by clip hash, so a
run that stops goes on where it was, and a rerun reads only new clips.

It is a poor speller, so a word is not judged alone, and it often writes
nothing at all for a number ("chapter 8, verse 1"). Named are:
  left out / added   a run of 6 letters or more in one and not in the other;
                     left out only where the clip has no time for it
  unheard            left out by the model, though the clip has time for it:
                     said, most likely, but not checked by this
  unlike             a clip whose letters match its text far less than most
The report also keeps each word's takes as heard (takes), to compare a name's.
What it names is to be checked by ear or by a second read; it is a list of
where to look, not of faults.
"""

import collections
import difflib
import json
import os
import re
import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor

ROOT = os.getcwd()
DATA = os.environ.get("MYRTLE_DATA") or os.path.expanduser(
    "~/Library/Application Support/myrtle"
)
WORD = re.compile(r"[A-Za-z0-9’']+(?:[-,:][A-Za-z0-9’']+)*")
RATE = 16000
QUICK_MS = 35  # a letter's time, at the fastest the narrator talks
RUN = 6  # letters in a row said and not written, or written and not said

ONES = """zero one two three four five six seven eight nine ten eleven twelve
thirteen fourteen fifteen sixteen seventeen eighteen nineteen""".split()
TENS = "zero ten twenty thirty forty fifty sixty seventy eighty ninety".split()


def number(n: int) -> str:
    if n < 20:
        return ONES[n]
    if n < 100:
        return TENS[n // 10] + (ONES[n % 10] if n % 10 else "")
    if n < 1000:
        rest = "and" + number(n % 100) if n % 100 else ""
        return ONES[n // 100] + "hundred" + rest
    rest = n % 1000
    return number(n // 1000) + "thousand" + (number(rest) if rest else "")


def letters(word: str) -> str:
    """The word as the model would spell it; a number in words."""
    w = re.sub(r"(?<=\d),(?=\d{3})", "", word)
    w = re.sub(r"\d+", lambda m: number(int(m.group())), w)
    return re.sub(r"[^a-z]", "", w.lower())


def decode(mp3: str):
    import numpy as np

    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", mp3, "-ac", "1", "-ar", str(RATE),
         "-f", "f32le", "-"],
        check=True, capture_output=True,
    ).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def listen(todo, cache):
    """Reads each (key, hash, mp3), letters with the ms each begins at."""
    import torch
    import torchaudio

    bundle = torchaudio.pipelines.MMS_FA
    device = "mps" if "--mps" in sys.argv else "cpu"
    model = bundle.get_model(with_star=False).eval().to(device)
    letter = {i: c for c, i in bundle.get_dict().items()}
    t0, heard_s = time.time(), 0.0
    with ThreadPoolExecutor(4) as pool, open(cache, "a") as f:
        # a few decoded ahead of the model, never the lot
        for at in range(0, len(todo), 32):
            part = todo[at : at + 32]
            for (k, h, _), w in zip(part, pool.map(decode, [p for *_, p in part])):
                with torch.inference_mode():
                    em, _ = model(torch.from_numpy(w).unsqueeze(0).to(device))
                    ids = em[0].argmax(-1).cpu().tolist()
                step = 1000 * len(w) / RATE / len(ids)
                out, times, prev = [], [], None
                for i, c in enumerate(ids):
                    if c != prev and c != 0 and letter.get(c, "").isalpha():
                        out.append(letter[c])
                        times.append(round(i * step))
                    prev = c
                heard_s += len(w) / RATE
                f.write(json.dumps({"k": k, "h": h, "s": "".join(out), "t": times},
                                   separators=(",", ":")) + "\n")
            f.flush()
            if device == "mps":
                torch.mps.empty_cache()
            if at % 320 == 0:
                took = time.time() - t0
                print(f"{at + len(part)}/{len(todo)}, {heard_s / took:.0f}x real time",
                      flush=True)


def judge(text: str, said: str, times, ms: int):
    """How alike, the runs in one and not the other, and each word as heard."""
    words = [(m.group(), letters(m.group())) for m in WORD.finditer(text)]
    own = "".join(w for _, w in words)
    m = difflib.SequenceMatcher(None, own, said, autojunk=False)
    ops = m.get_opcodes()
    # a letter or three that match by chance inside a number it wrote nothing
    # for would split the run, and its time with it
    joined = []
    for i, (op, a, b, c, d) in enumerate(ops):
        chance = op == "equal" and b - a < 4 and 0 < i < len(ops) - 1
        if joined and (chance or op != "equal") and joined[-1][0] != "equal":
            joined[-1] = ["run", joined[-1][1], b, joined[-1][3], d]
        else:
            joined.append([op, a, b, c, d])
    runs = []
    for op, a, b, c, d in joined:
        if op == "equal":
            continue
        if (b - a) - (d - c) >= RUN:
            # from the letter before it to the one after
            until = times[d] if d < len(times) else ms
            since = times[c - 1] if c and c <= len(times) else 0
            quick = until - since < QUICK_MS * (b - a)
            runs.append(("left out" if quick else "unheard",
                         own[max(0, a - 6) : a], own[a:b], said[c:d], c))
        if (d - c) - (b - a) >= RUN:
            runs.append(("added", own[max(0, a - 6) : a], own[a:b], said[c:d], c))
    # where each written letter falls in what was heard
    to = [0] * (len(own) + 1)
    for op, a, b, c, d in ops:
        for i in range(a, b):
            to[i] = c + (i - a if op == "equal" else (i - a) * (d - c) // (b - a))
    to[len(own)] = len(said)
    heard, i = [], 0
    for w, l in words:
        heard.append((w, l, said[to[i] : to[i + len(l)]]))
        i += len(l)
    return m.ratio(), runs, heard


def main():
    path = sys.argv[1]
    opt = lambda f: sys.argv[sys.argv.index(f) + 1] if f in sys.argv else None
    manifest = json.load(open(f"{ROOT}/data/audio/narration/{path}.json"))
    os.makedirs(f"{DATA}/listen", exist_ok=True)
    cache = f"{DATA}/listen/{path}.jsonl"
    # a clip is known by its hash and length: a trim keeps the hash
    sign = lambda v: f"{v['hash']}-{v.get('v')}-{v['ms']}"
    read = {}
    if os.path.exists(cache):
        for line in open(cache):
            r = json.loads(line)
            read[r["k"]] = r
    keys = sorted(manifest)
    if opt("--only"):
        keys = opt("--only").split(",")
    if opt("--limit"):
        n = int(opt("--limit"))
        keys = keys[:: max(1, len(keys) // n)][:n]
    todo = [
        (k, sign(manifest[k]), f"{ROOT}/public{manifest[k]['src']}")
        for k in keys
        if read.get(k, {}).get("h") != sign(manifest[k])
    ]
    if todo and "--report" not in sys.argv:
        listen(todo, cache)
        for line in open(cache):
            r = json.loads(line)
            read[r["k"]] = r

    ratios, runs, takes = {}, [], collections.defaultdict(list)
    unread = [k for k in keys if read.get(k, {}).get("h") != sign(manifest[k])]
    for k in keys:
        if k in unread:
            continue
        r = read[k]
        ratio, found, heard = judge(manifest[k]["text"], r["s"], r["t"], manifest[k]["ms"])
        ratios[k] = ratio
        for kind, before, own, said, at in found:
            ms = r["t"][min(at, len(r["t"]) - 1)] if r["t"] else 0
            runs.append((k, kind, before, own, said, ms))
        for w, l, h in heard:
            takes[w].append((k, l, h))
    out = f"{DATA}/listen/{path}.report.json"
    with open(out, "w") as f:
        json.dump({"ratios": ratios, "runs": runs, "takes": takes}, f)
    vals = sorted(ratios.values())
    if not vals:
        sys.exit("nothing read")
    print(f"{len(vals)} clips read, {len(unread)} not; "
          f"alike: median {vals[len(vals) // 2]:.3f}, 1% {vals[len(vals) // 100]:.3f}")
    kinds = collections.Counter(r[1] for r in runs)
    print(f"runs of {RUN}+ letters: {dict(kinds)}; full report {out}")
    print("least alike:")
    for k in sorted(ratios, key=ratios.get)[:25]:
        print(f"  {ratios[k]:.2f} {k}")


main()
