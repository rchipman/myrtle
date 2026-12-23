"""
How the narrator says each Bible name across its clips (narration-names-audit,
Rob 2026-12-21: "the narrator says 'shee-nar' and 'shy-nar' for shinar").

  <venv>/bin/python -I scripts/audio/names-audit.py [--only path1,path2] [--limit n]
        [--names a,b] [--out file] [--refresh]   (1: read every take's letters)
  ... --bob                                      (2: Bob Souer's take of each name)
  ... --phonemes                                 (3: every take heard as sounds)
  ... --tryout                                   (the names-tryout.mjs clips)
then npm run audio:names-audit-report. --names and --out check a few names
into another file (after a re-voicing: content/pronounce.json respells the
names the narrator said two ways, and a clip's text then holds the respelling,
which is mapped back to the name here).

For each name and Bible word the narration says (every name in
data/names/links.json by our own spelling, plus a short list of Hebrew and
Greek words), cuts its span from every clip that says it, using the word
timings (data/audio/narration/<path>.words.json), and reads the span letter by
letter with the aligner's model (Meta MMS, no wildcard, greedy: the same read
that finds a clip's lead in align-narration.py). A name said two ways reads
two ways: "shinar" and "shynar". Bob Souer's BSB take of each name
(data/names/clips.json) is read the same way, to see which names the narrator
says unlike him.

The venv is align.py's ("$MYRTLE_DATA/align-venv"). Writes
data/audio/names-audit/audit.json:
  { names: { word: { ref, bob, takes: [{clip, at, read}], variants: [...] } },
    clips, took_s }
Takes keep where they came from (path/key, the word's start in ms) so the
listening page can cut each one out again. Reads of one clip are cached in
$MYRTLE_DATA/names-audit-cache.json: a rerun reads only new or changed clips.
"""

import difflib
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile
import time

import soundfile as sf
import torch
import torchaudio

ROOT = os.getcwd()
DATA = os.environ.get("MYRTLE_DATA") or os.path.expanduser(
    "~/Library/Application Support/myrtle"
)
CACHE = os.path.join(DATA, "names-audit-cache.json")
BOB = os.path.join(DATA, "names-audit-bob.json")
OUT = (
    sys.argv[sys.argv.index("--out") + 1]
    if "--out" in sys.argv
    else "data/audio/names-audit/audit.json"
)
NARR = "data/audio/narration"
WORD = re.compile(r"[A-Za-z0-9’']+(?:[-,:][A-Za-z0-9’']+)*")
PAD_MS = 15  # either side of a word (wider reads its neighbours)

# Hebrew and Greek words the narration says (Rob's examples), by the way the
# page spells them; a name needs no entry here
WORDS = """shalom yahweh jehovah messiah hallelujah hosanna selah amen maranatha
abba rabbi talitha cumi ephphatha eloi elohim adonai torah shema logos agape
hesed sabbath pharisees sadducees nazareth nazarene jubilee asherah baal
christ gospel israel""".split()

bundle = torchaudio.pipelines.MMS_FA
model = bundle.get_model(with_star=False).eval()
dictionary = bundle.get_dict()
LETTERS = {i: c for c, i in dictionary.items()}
DEVICE = "mps" if torch.backends.mps.is_available() else "cpu"
try:
    model = model.to(DEVICE)
except Exception:
    DEVICE = "cpu"
    model = model.to("cpu")


def utf16_slice(text: str, a: int, b: int) -> str:
    return text.encode("utf-16-le")[2 * a : 2 * b].decode("utf-16-le")


def load(path: str):
    with tempfile.TemporaryDirectory() as tmp:
        wav = os.path.join(tmp, "a.wav")
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-i", path, "-ac", "1", "-ar", "16000", wav],
            check=True,
        )
        data, _ = sf.read(wav, dtype="float32")
    return torch.from_numpy(data).unsqueeze(0)


def frames(waveform):
    """The model's best letter for each 20 ms frame."""
    with torch.inference_mode():
        em, _ = model(waveform.to(DEVICE))
    return em[0].argmax(-1).tolist(), 1000 * waveform.size(1) / em.size(1) / bundle.sample_rate


def read_span(ids, ms_per_frame, a_ms, b_ms):
    out, prev = [], None
    lo, hi = int(max(0, a_ms) / ms_per_frame), int(b_ms / ms_per_frame) + 1
    for i in ids[lo:hi]:
        if i != prev and i != 0:
            out.append(LETTERS.get(i, ""))
        prev = i
    return re.sub(r"[^a-z']", "", "".join(out))


def norm(w: str) -> str:
    w = w.lower().replace("’", "'")
    return re.sub(r"'s$", "", w)


# the respellings content/pronounce.json puts in a clip's text, back to the name
REV = {}
if os.path.exists("content/pronounce.json"):
    for _n, _v in json.load(open("content/pronounce.json"))["say"].items():
        REV[re.sub(r"'s$", "", _v["say"].lower())] = _n


def lexicon():
    """token -> link id (one of ours) for single-word names, plus WORDS."""
    links = json.load(open("data/names/links.json"))
    lex = {}
    for ours in links:
        name = None
        for d in ("people", "places"):
            f = f"content/{d}/{ours}.json"
            if os.path.exists(f):
                name = json.load(open(f)).get("name")
                break
        name = name or ours.replace("-", " ")
        toks = [norm(t) for t in re.split(r"[\s-]+", name) if t]
        if len(toks) == 1 and len(toks[0]) >= 3:
            lex.setdefault(toks[0], ours)
    for w in WORDS:
        lex.setdefault(w, None)
    return lex


def said_there(c):
    """The word(s) of the BSB verse Bob's clip spans, from the timed chapter
    and its text (data/audio/bsb, data/bible/bsb), lowercase letters."""
    m = re.match(r"(\w+) (\d+):(\d+)", c["ref"])
    if not m:
        return ""
    book, ch, v = m.group(1), m.group(2), int(m.group(3))
    try:
        timed = json.load(open(f"data/audio/bsb/{book}/{ch}.json"))
        text = json.load(open(f"data/bible/bsb/{book}/{ch}.json"))
        words = next(x for x in timed["verses"] if x["v"] == v)["words"]
        verse = next(x for x in text["verses"] if x["v"] == v)["text"]
    except (OSError, StopIteration, KeyError):
        return ""
    span = [w for w in words if w[2] < c["end"] and w[3] > c["start"]]
    return re.sub(r"[^a-z]", "", " ".join(verse[a:b] for a, b, _, _ in span).lower())


def bob():
    """Bob Souer's take of each audited name, read the same way, into OUT."""
    clips = json.load(open("data/names/clips.json"))
    out = json.load(open(OUT))
    cache = json.load(open(BOB)) if os.path.exists(BOB) else {}
    for w, n in out["names"].items():
        c = clips.get(n["ref"] or "")
        # Bob Souer's reading only: the KJV fallback is a LibriVox reader on
        # archive.org (slow to seek), a different voice
        if not c or "souer" not in c["src"]:
            continue
        k = f"{c['src']}@{c['start']}-{c['end']}"
        if k not in cache:
            with tempfile.TemporaryDirectory() as tmp:
                wav = os.path.join(tmp, "b.wav")
                r = subprocess.run(
                    ["ffmpeg", "-v", "error", "-y", "-ss", f"{c['start'] / 1000:.3f}",
                     "-to", f"{c['end'] / 1000:.3f}", "-i", c["src"], "-ac", "1",
                     "-ar", "16000", wav],
                    capture_output=True,
                )
                if r.returncode:
                    continue
                data, _ = sf.read(wav, dtype="float32")
            ids, mpf = frames(torch.from_numpy(data).unsqueeze(0))
            cache[k] = read_span(ids, mpf, 0, 1e9)
            json.dump(cache, open(BOB, "w"))
        # a clip name-clips.ts took under another spelling (Babel's is the
        # word Babylon) is not Bob saying this name
        said = said_there(c)
        if said and w not in said and difflib.SequenceMatcher(None, said, w).ratio() < 0.7:
            n.pop("bob", None)
            continue
        n["bob"] = {"read": cache[k], "src": c["src"], "start": c["start"], "end": c["end"], "ref": c["ref"]}
    json.dump(out, open(OUT, "w"), ensure_ascii=False)
    print(f"bob: {sum('bob' in n for n in out['names'].values())} of {len(out['names'])} names")


PHONEMES = "facebook/wav2vec2-xlsr-53-espeak-cv-ft"


def hearer():
    from transformers import Wav2Vec2ForCTC, Wav2Vec2Processor

    proc = Wav2Vec2Processor.from_pretrained(PHONEMES)
    pm = Wav2Vec2ForCTC.from_pretrained(PHONEMES).eval().to(DEVICE)

    def hear(wave):
        x = proc(wave[0].numpy(), sampling_rate=16000, return_tensors="pt")
        with torch.inference_mode():
            lg = pm(x.input_values.to(DEVICE)).logits
        return proc.batch_decode(lg.argmax(-1))[0]

    return hear


def tryout():
    """The names-tryout.mjs clips: each respelled name cut out of its line
    (the line's words are timed with the aligner) and heard as sounds, into
    data/audio/names-audit/tryout.json as clip.ph."""
    hear = hearer()
    star = bundle.get_model(with_star=True).eval().to(DEVICE)
    sdict = bundle.get_dict(star="*")
    f = "data/audio/names-audit/tryout.json"
    spec = json.load(open(f))
    for c in spec:
        wav = load(f"public/audio/names-tryout/{c['id']}.mp3")
        with torch.inference_mode():
            em, _ = star(wav.to(DEVICE))
        words = [m.group() for m in WORD.finditer(c["sent"])]
        spoken_w = [re.sub(r"[^a-z']", "", w.lower().replace("-", "")) for w in words]
        toks = ["*"] + spoken_w + ["*"]
        tokens = [[sdict[ch] for ch in w] for w in toks]
        flat = torch.tensor([[t for w in tokens for t in w]], dtype=torch.int32)
        ali, sc = torchaudio.functional.forced_align(em.cpu(), flat, blank=0)
        spans = torchaudio.functional.merge_tokens(ali[0], sc[0].exp())
        mpf = 1000 * wav.size(1) / em.size(1) / bundle.sample_rate
        i, times = 0, []
        for w in tokens:
            sp = spans[i : i + len(w)]
            i += len(w)
            times.append((sp[0].start * mpf, sp[-1].end * mpf))
        k = next(j for j, w in enumerate(words) if w.lower().replace("-", "") == c["say"].lower().replace("-", ""))
        a, b = times[k + 1]
        c["at"], c["to"] = round(a), round(b)
        c["ph"] = hear(wav[:, int(max(0, a - 30) * 16) : int((b + 30) * 16)])
        print(c["id"], c["say"], c["ph"])
    json.dump(spec, open(f, "w"), ensure_ascii=False, indent=1)


def phonemes():
    """Each take (and Bob's) read as sounds, not letters, with a phoneme
    recognizer (wav2vec2 XLSR-53, espeak phones): ʃ aɪ n ɑː for shy-nar, where
    the letter model reads "shinar" for shee-nar and shy-nar alike. Into OUT
    as takes[i].ph and bob.ph. Needs transformers in the venv."""
    import collections

    hear = hearer()
    out = json.load(open(OUT))
    by_clip = collections.defaultdict(list)
    for w, n in out["names"].items():
        n.pop("cands", None)
        for t in n["takes"]:
            t.pop("loss", None)
            by_clip[t["clip"]].append(t)
    t0 = time.time()
    for i, (ck, items) in enumerate(by_clip.items()):
        path, key = ck.split("/", 1)
        clip = json.load(open(f"{NARR}/{path}.json"))[key]
        wav = load(os.path.join("public", clip["src"].lstrip("/")))
        for t in items:
            a, b = int(max(0, t["at"] - 30) * 16), int((t["to"] + 30) * 16)
            t["ph"] = hear(wav[:, a:b])
        if i % 200 == 0:
            print(f"{i}/{len(by_clip)} clips, {time.time() - t0:.0f}s", flush=True)
    for w, n in out["names"].items():
        b = n.get("bob")
        if not b:
            continue
        b.pop("loss", None)
        with tempfile.TemporaryDirectory() as tmp:
            wv = os.path.join(tmp, "b.wav")
            r = subprocess.run(
                ["ffmpeg", "-v", "error", "-y", "-ss", f"{b['start'] / 1000:.3f}",
                 "-to", f"{b['end'] / 1000:.3f}", "-i", b["src"], "-ac", "1",
                 "-ar", "16000", wv],
                capture_output=True,
            )
            if r.returncode:
                continue
            data, _ = sf.read(wv, dtype="float32")
        b["ph"] = hear(torch.from_numpy(data).unsqueeze(0))
    json.dump(out, open(OUT, "w"), ensure_ascii=False)
    print(f"heard {len(by_clip)} clips, {time.time() - t0:.0f}s")


def main():
    if "--bob" in sys.argv:
        return bob()
    if "--tryout" in sys.argv:
        return tryout()
    if "--phonemes" in sys.argv:
        return phonemes()
    args = sys.argv[1:]
    only = args[args.index("--only") + 1].split(",") if "--only" in args else None
    limit = int(args[args.index("--limit") + 1]) if "--limit" in args else None
    refresh = "--refresh" in args
    cache = {} if refresh or not os.path.exists(CACHE) else json.load(open(CACHE))
    lex = lexicon()
    if "--names" in args:  # just these names (the check after a re-voicing)
        keep = args[args.index("--names") + 1].split(",")
        lex = {w: r for w, r in lex.items() if w in keep}
    t0 = time.time()
    names = {}
    clips = 0
    for f in sorted(os.listdir(NARR)):
        if not f.endswith(".words.json"):
            continue
        path = f[: -len(".words.json")]
        if only and path not in only:
            continue
        clipset = json.load(open(f"{NARR}/{path}.json"))
        timings = json.load(open(f"{NARR}/{f}"))
        for key, words in timings.items():
            clip = clipset.get(key)
            if not clip:
                continue
            text = clip["text"]
            hits = []
            for a, b, s, e in words:
                raw = utf16_slice(text, a, b)
                m = WORD.fullmatch(raw)
                if not m or not (raw[:1].isupper() or norm(raw) in WORDS or norm(raw) in REV):
                    continue
                w = REV.get(norm(raw), norm(raw))
                if w in lex and (lex[w] or w in WORDS):
                    hits.append((w, a, b, s, e))
            if not hits:
                continue
            if limit and clips >= limit:
                break
            mp3 = os.path.join("public", clip["src"].lstrip("/"))
            if not os.path.exists(mp3):
                continue
            ck = f"{path}/{key}"
            sig = hashlib.sha1(f"{clip['hash']}:{[(h[0], h[3], h[4]) for h in hits]}".encode()).hexdigest()[:12]
            if cache.get(ck, {}).get("sig") != sig:
                ids, mpf = frames(load(mp3))
                cache[ck] = {
                    "sig": sig,
                    "reads": [read_span(ids, mpf, h[3] - PAD_MS, h[4] + PAD_MS) for h in hits],
                }
                if clips % 25 == 0:
                    json.dump(cache, open(CACHE, "w"))
            clips += 1
            for h, r in zip(hits, cache[ck]["reads"]):
                n = names.setdefault(h[0], {"ref": lex[h[0]], "takes": []})
                n["takes"].append({"clip": ck, "at": h[3], "to": h[4], "read": r})
            if clips % 50 == 0:
                print(f"{clips} clips, {time.time() - t0:.0f}s", flush=True)
    json.dump(cache, open(CACHE, "w"))
    json.dump(
        {"names": names, "clips": clips, "took_s": round(time.time() - t0)},
        open(OUT, "w"),
        ensure_ascii=False,
    )
    print(f"{len(names)} names, {clips} clips, {time.time() - t0:.0f}s")


main()
