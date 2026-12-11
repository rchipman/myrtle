"""One-time fix: idea quiz pages in Numbers, Deuteronomy and 2 Samuel.

The quiz check (docs/quiz-check on branch quiz-check/manual) found that every
page set on these books' idea quiz questions is one lower than the page that
holds the answer. The app counts pages from 1 (body, then deeper), so this
adds 1 to each set page. Two questions were further off; the check found the
answer on the page given in OVERRIDES, so those get that page instead.

Run once from the repo root: python3 scripts/fix/quiz-page-offset.py
It edits only the "page" lines, so the files keep their formatting.
"""

import json
import pathlib
import re
import sys

BOOKS = ["numbers", "deuteronomy", "2-samuel"]
OVERRIDES = {
    ("numbers", "a-star-out-of-jacob-quiz", "q4"): 4,
    ("2-samuel", "the-threshing-floor-quiz", "q3"): 3,
}
PAGE = re.compile(r'^(\s*"page": )(\d+)(,?)$')

changed = 0
for book in BOOKS:
    for path in sorted(pathlib.Path("content/books", book, "quizzes").glob("*.json")):
        quiz = json.loads(path.read_text())
        if not quiz.get("idea"):
            continue
        idea = json.loads(
            pathlib.Path("content/books", book, "ideas", quiz["idea"] + ".json").read_text()
        )
        pages = len(idea.get("body", [])) + len(idea.get("deeper", []))
        new = {}
        for q in quiz["questions"]:
            if "page" not in q:
                continue
            p = OVERRIDES.get((book, quiz["id"], q["id"]), q["page"] + 1)
            if not 1 <= p <= pages:
                sys.exit(f"{path}: {q['id']} page {p} is outside 1..{pages}")
            new[q["id"]] = p
        if not new:
            continue
        lines = path.read_text().split("\n")
        qid = None
        for i, line in enumerate(lines):
            m = re.match(r'^\s*"id": "([^"]+)",?$', line)
            if m:
                qid = m.group(1)
            m = PAGE.match(line)
            if m:
                lines[i] = f"{m.group(1)}{new.pop(qid)}{m.group(3)}"
                changed += 1
        if new:
            sys.exit(f"{path}: could not find page lines for {sorted(new)}")
        path.write_text("\n".join(lines))

print(f"changed {changed} pages")
