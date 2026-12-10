"""Build data/audio/narrator-samples.json: for every book, a short sample of
each public-domain reading we could offer, for the /narrators page where Rob
picks each book's default reader (Rob, 2026-12-10: "maybe we just let the
listener pick their favorite but identify a default").

BSB: every narrator folder on openbible.com/audio, chapter 1 of the book.
KJV: Michael Armenta's complete LibriVox reading (what we use now), every
other LibriVox KJV recording of the book, one sample per reader (group
readings split a book among volunteers), and openbible.com's two KJV
readings.

    python3 -I scripts/audio/narrator_samples.py [cache dir]

Reads the LibriVox catalog pages (cached in the cache dir) and checks each
openbible.com file exists. Nothing is downloaded but the pages and headers.
"""

import html
import json
import os
import re
import sys
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CACHE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, ".cache/librivox")
UA = {"User-Agent": "myrtle-narrator-samples"}

# openbible.com/audio folders: (folder, file suffix, label, note)
BSB = [
    ("souer", "", "Bob Souer", "what we use now"),
    ("hays", "_H", "Hays", ""),
    ("gilbert", "_G", "Gilbert", ""),
    ("david", "_D", "David", "may be a computer voice"),
    ("arabella", "_A", "Arabella", "may be a computer voice"),
    ("sophia", "_S", "Sophia", "may be a computer voice"),
    ("bsb_frederick_surrey", "_FS", "Frederick Surrey", "may be a computer voice"),
]
OB_KJV = [
    ("kjv", "", "openbible.com KJV", "passed over 2026-12-07: very dramatic, may be a computer voice"),
    ("kjv_sophia", "_S", "Sophia (KJV)", "may be a computer voice"),
]

# LibriVox KJV recordings (archive.org item -> catalog slug), from a search of
# archive.org's librivoxaudio collection, 2026-12-10. Multi-book recordings
# are split by their section titles.
LIBRIVOX = {
    "bible_kjv_01_02_03_0908_librivox": "bible-kjv-01-03-genesis-exodus-and-leviticus",
    "numbers_kjv_1108_librivox": "numbers-king-james-version",
    "deuteronomy_kjv_1110_librivox": "deuteronomy-king-james-version",
    "bible_kjv_joshua_jc_librivox": "joshua-king-james-version",
    "bible_judges_kjv_jc_librivox": "book-of-judges-kjv",
    "bible_ruth_tg_librivox": "ruth-kjv-by-king-james-version",
    "biblekjv_8ruth_dr_1502_librivox": "bible-kjv-book-8-ruth-dramatic-reading-by-king-james-version-kjv",
    "bible_1samuel_kjv_0903_librivox": "book-of-1-samuel-from-king-james-version",
    "bible_2samuel_kjv_jc_librivox": "book-of-2-samuel-kjv",
    "bible_kjv_11_1king_0909_librivox": "1-kings-by-king-james-version",
    "bible_kjv_2kings_jc_librivox": "2-kings-from-the-king-james-version",
    "1chronicles_jc_librivox": "1-chronicles-by-king-james-version",
    "bible_kjv_14_2chronicles_1110_librivox": "2-chronicles-by-king-james-version",
    "2chronicleskjv_1403_librivox": "2-chronicles-king-james-version-2",
    "ezra_kjv_sw_librivox": "ezra-king-james-version",
    "nehemiah_kjv_1110_librivox": "nehemiah-king-james-version-2",
    "bible_kjv_17_esther_dr_1502_librivox": "bible-kjv-17-esther-dramatic-reading-by-king-james-version-kjv",
    "job_kjv_1012_librivox": "job-king-james-version",
    "bible_kjv_18_job_version_2_1507_librivox": "bible-kjv-18-job-version-2-by-king-james-version-kjv",
    "job_1612_librivox": "bible-kjv-18-job-version-3-by-king-james-version-kjv",
    "psalms_kjv_1202_librivox": "the-book-of-psalms-king-james-version",
    "bible_kjv_19_psalms_1207_librivox": "psalms-kjv-v-2-by-king-james-version",
    "proverbs_kjv_mp_librivox": "proverbs-king-james-version",
    "ecclesiastes_kjv_1105_librivox": "ecclesiastes-by-king-james-version",
    "songofsolomon_kjv_1009_librivox": "song-of-solomon-king-james-version",
    "isaiah_kjv_1107_librivox": "isaiah-king-james-version",
    "jeremiah_kjv_1201_librivox": "jeremiah-king-james-version",
    "bible_kjv_25_lamentations_mp_0909_librivox": "bible-kjv-25-lamentations-0909-mp",
    "ezekiel_kjv_jr_librivox": "ezekiel-king-james-version",
    "daniel_kjv_1112_librivox": "daniel-king-james-version",
    "minor_prophets_tg_librivox": "the-minor-prophets-king-james-version",
    "joel_kjv_ss_librivox": "book-of-joel-kjv",
    "matthew_kjv_mp_librivox": "matthew-king-james-version",
    "mark_kjv_sw_librivox": "gospel-of-mark-king-james-version",
    "bible_kjv_nt_03_luke_0812_librivox": "bible-kjv-nt-03-luke",
    "biblent04_john_kjv_librivox": "john-by-king-james-version",
    "acts_kjv_1112_librivox": "acts-king-james-version",
    "acts_kjv_v2_1401_librivox": "bible-kjv-nt-05-acts-version-2-by-king-james-version-kjv",
    "romans_kjv_1103_librivox": "romans-king-james-version",
    "romans_kjv_1408_librivox": "romans-version-2-king-james-version",
    "1corinthians_kjv_1103_librivox": "1-corinthians-king-james-version",
    "2corinthians_kjv_1105_librivox": "2-corinthians-king-james-version",
    "galatians_kjv_1412_librivox": "bible-nt-09-galatians-by-king-james-version",
    "bible_4epistles_kjv_1104_librivox": "4-epistles-king-james-version",
    "ephesians_kjv_nt_librivox": "ephesians-kjv-by-king-james-version",
    "philippians_kjv_vm_librivox": "philippians-king-james-version",
    "bible_1thessalonians_kjv_1010_librivox": "1-thessalonian-by-king-james-version",
    "bible_2thessalonians_kjv_1011_librivox": "2-thessalonians-kjv-by-king-james-version",
    "bible_1timothy_kjv_1007_librivox": "1-timothy-by-king-james-version",
    "bible_2timothy_kjv_1009_librivox": "2-timothy-by-king-james-version",
    "bible_titus_kjv_1007_librivox": "bible-kjv-nt-17-titus",
    "bible_philemon_kjv_1007_librivox": "philemon-kjv-by-king-james-version",
    "hebrews_kjv_1111_librivox": "hebrews-king-james-version",
    "james_kjv": "book-of-james-kjv",
    "epistlesofpeter_kjv_1109_librivox": "the-epistles-of-peter-by-king-james-version",
    "bible_epistlesjohn_rt_librivox": "epistles-of-john-king-james-version",
    "1John_kjv_librivox": "bible-kjv-nt-23-john1-by-king-james-version",
    "jude_kjv": "book-of-jude-kjv-2",
    "revelation_mp_librivox": "revelation-king-james-version",
    "bible_kjvnt_27_revelation_1401_librivox": "bible-kjvnt-27-revelation-by-king-james-version-kjv",
}
# a recording of one book: its OSIS id
SINGLE = {
    "numbers_kjv_1108_librivox": "Num",
    "deuteronomy_kjv_1110_librivox": "Deut",
    "bible_kjv_joshua_jc_librivox": "Josh",
    "bible_judges_kjv_jc_librivox": "Judg",
    "bible_ruth_tg_librivox": "Ruth",
    "biblekjv_8ruth_dr_1502_librivox": "Ruth",
    "bible_1samuel_kjv_0903_librivox": "1Sam",
    "bible_2samuel_kjv_jc_librivox": "2Sam",
    "bible_kjv_11_1king_0909_librivox": "1Kgs",
    "bible_kjv_2kings_jc_librivox": "2Kgs",
    "1chronicles_jc_librivox": "1Chr",
    "bible_kjv_14_2chronicles_1110_librivox": "2Chr",
    "2chronicleskjv_1403_librivox": "2Chr",
    "ezra_kjv_sw_librivox": "Ezra",
    "nehemiah_kjv_1110_librivox": "Neh",
    "bible_kjv_17_esther_dr_1502_librivox": "Esth",
    "job_kjv_1012_librivox": "Job",
    "bible_kjv_18_job_version_2_1507_librivox": "Job",
    "job_1612_librivox": "Job",
    "psalms_kjv_1202_librivox": "Ps",
    "bible_kjv_19_psalms_1207_librivox": "Ps",
    "proverbs_kjv_mp_librivox": "Prov",
    "ecclesiastes_kjv_1105_librivox": "Eccl",
    "songofsolomon_kjv_1009_librivox": "Song",
    "isaiah_kjv_1107_librivox": "Isa",
    "jeremiah_kjv_1201_librivox": "Jer",
    "bible_kjv_25_lamentations_mp_0909_librivox": "Lam",
    "ezekiel_kjv_jr_librivox": "Ezek",
    "daniel_kjv_1112_librivox": "Dan",
    "joel_kjv_ss_librivox": "Joel",
    "matthew_kjv_mp_librivox": "Matt",
    "mark_kjv_sw_librivox": "Mark",
    "bible_kjv_nt_03_luke_0812_librivox": "Luke",
    "biblent04_john_kjv_librivox": "John",
    "acts_kjv_1112_librivox": "Acts",
    "acts_kjv_v2_1401_librivox": "Acts",
    "romans_kjv_1103_librivox": "Rom",
    "romans_kjv_1408_librivox": "Rom",
    "1corinthians_kjv_1103_librivox": "1Cor",
    "2corinthians_kjv_1105_librivox": "2Cor",
    "galatians_kjv_1412_librivox": "Gal",
    "ephesians_kjv_nt_librivox": "Eph",
    "philippians_kjv_vm_librivox": "Phil",
    "bible_1thessalonians_kjv_1010_librivox": "1Thess",
    "bible_2thessalonians_kjv_1011_librivox": "2Thess",
    "bible_1timothy_kjv_1007_librivox": "1Tim",
    "bible_2timothy_kjv_1009_librivox": "2Tim",
    "bible_titus_kjv_1007_librivox": "Titus",
    "bible_philemon_kjv_1007_librivox": "Phlm",
    "hebrews_kjv_1111_librivox": "Heb",
    "james_kjv": "Jas",
    "1John_kjv_librivox": "1John",
    "jude_kjv": "Jude",
    "revelation_mp_librivox": "Rev",
    "bible_kjvnt_27_revelation_1401_librivox": "Rev",
}
# section titles in multi-book recordings: name -> OSIS
NAMES = {
    "Genesis": "Gen", "Exodus": "Exod", "Leviticus": "Lev", "Galatians": "Gal",
    "Ephesians": "Eph", "Philippians": "Phil", "Colossians": "Col",
    "Hosea": "Hos", "Joel": "Joel", "Amos": "Amos", "Obadiah": "Obad",
    "Jonah": "Jonah", "Micah": "Mic", "Nahum": "Nah", "Habakkuk": "Hab",
    "Zephaniah": "Zeph", "Haggai": "Hag", "Zechariah": "Zech", "Malachi": "Mal",
    "1 Peter": "1Pet", "2 Peter": "2Pet", "1 John": "1John", "2 John": "2John",
    "3 John": "3John",
}
MULTI = {
    "bible_kjv_01_02_03_0908_librivox", "bible_4epistles_kjv_1104_librivox",
    "minor_prophets_tg_librivox", "epistlesofpeter_kjv_1109_librivox",
    "bible_epistlesjohn_rt_librivox",
}


def get(url: str) -> bytes:
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA)) as r:
        return r.read()


def exists(url: str) -> bool:
    try:
        req = urllib.request.Request(url, headers=UA, method="HEAD")
        with urllib.request.urlopen(req) as r:
            return r.status == 200
    except urllib.error.HTTPError:
        return False


def sections(item: str, slug: str):
    os.makedirs(CACHE, exist_ok=True)
    path = os.path.join(CACHE, f"{item}.html")
    if not os.path.exists(path):
        open(path, "wb").write(get(f"https://librivox.org/{slug}/"))
    page = open(path, encoding="utf-8", errors="ignore").read()
    title = re.search(r"<h1>([^<]*)", page)
    rows = []
    for tr in re.findall(r"<tr>(.*?)</tr>", page, re.S):
        url = re.search(r'href="(https?://www\.archive\.org/download/[^"]+_64kb\.mp3)"', tr)
        if not url:
            continue
        name = re.search(r'class="chapter-name">([^<]*)', tr)
        readers = [html.unescape(r) for r in re.findall(r'librivox\.org/reader/\d+">([^<]*)', tr)]
        rows.append({
            "src": url.group(1).replace("http://www.", "https://"),
            "title": html.unescape(name.group(1)).strip() if name else "",
            "readers": readers,
        })
    return html.unescape(title.group(1)).strip() if title else item, rows


def book_of(item: str, row_title: str):
    if item in MULTI:
        t = re.sub(r"^\d+\s*-\s*", "", row_title)
        for name in sorted(NAMES, key=len, reverse=True):
            if t.startswith(name):
                return NAMES[name]
        return None
    return SINGLE.get(item)


def main():
    src = open(os.path.join(ROOT, "src/lib/bible/books.ts")).read()
    order = re.findall(r'^\s*T\(\s*"([0-9A-Za-z]+)"', src, re.M)
    assert len(order) == 66, len(order)
    out = {o: {"osis": o, "bsb": [], "kjv": []} for o in order}

    # BSB and openbible.com KJV: chapter 1 of each book, named after Souer's
    # file for the same chapter
    checks = []
    for o in order:
        try:
            souer = json.load(open(os.path.join(ROOT, f"data/audio/bsb/{o}/1.json")))["src"]
        except FileNotFoundError:
            continue
        base = souer.rsplit("/", 1)[1][:-4]  # BSB_01_Gen_001
        for folder, suffix, label, note in BSB:
            url = f"https://openbible.com/audio/{folder}/{base}{suffix}.mp3"
            checks.append((o, "bsb", {"id": folder, "narrator": label, "note": note, "src": url, "at": 0}))
        for folder, suffix, label, note in OB_KJV:
            url = f"https://openbible.com/audio/{folder}/{base.replace('BSB', 'KJV')}{suffix}.mp3"
            checks.append((o, "kjv", {"id": folder, "narrator": label, "note": note, "src": url, "at": 0}))

    # Armenta, from his chapter 1 timing
    for o in order:
        p = os.path.join(ROOT, f"data/audio/kjv/{o}/1.json")
        if os.path.exists(p):
            a = json.load(open(p))
            out[o]["kjv"].append({
                "id": "armenta", "narrator": a["narrator"], "note": "what we use now",
                "src": a.get("pieces", [{}])[0].get("src", a["src"]),
                "at": round(a["start"] / 1000), "recording": "Bible, Complete (LibriVox)",
                "chapters": "1",
            })

    # every other LibriVox recording: a sample per reader per book, 25 s in
    # (after the LibriVox notice)
    for item, slug in LIBRIVOX.items():
        title, rows = sections(item, slug)
        seen = {}
        for r in rows:
            o = book_of(item, r["title"])
            if not o:
                print("no book for", item, r["title"], file=sys.stderr)
                continue
            who = ", ".join(r["readers"]) or (
                "a cast of readers" if "dramatic" in title.lower() else "reader not listed"
            )
            k = (o, who)
            if k in seen:
                seen[k]["chapters"] += "; " + r["title"]
                continue
            seen[k] = {
                "id": f"{item}:{who}", "narrator": who, "note": "",
                "src": r["src"], "at": 25, "recording": title,
                "item": f"https://archive.org/details/{item}",
                "chapters": r["title"],
            }
            out[o]["kjv"].append(seen[k])

    with ThreadPoolExecutor(16) as pool:
        ok = list(pool.map(lambda c: exists(c[2]["src"]), checks))
    for (o, tr, entry), good in zip(checks, ok):
        if good:
            out[o][tr].append(entry)
        else:
            print("missing", entry["src"], file=sys.stderr)

    dest = os.path.join(ROOT, "data/audio/narrator-samples.json")
    with open(dest, "w") as f:
        json.dump([out[o] for o in order], f, indent=1)
        f.write("\n")
    n_b = sum(len(b["bsb"]) for b in out.values())
    n_k = sum(len(b["kjv"]) for b in out.values())
    print(f"{len(out)} books, {n_b} BSB samples, {n_k} KJV samples -> {dest}")


main()
