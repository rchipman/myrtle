---
kind: guide
summary: Which kind of doc to write, where it goes, what it is named, and the template for each.
---

# Writing docs

Laid down by the kit (`tfl-docs`); the source is `~/Dev/studio/kit/templates/docs/`. Don't edit the copy in a
product: change the kit and run `node ~/Dev/studio/kit/install.mjs <repo>` again.

Every doc is one **kind**. The hub's Docs page gives each kind an icon, and its reader puts what matters for that
kind at the top: a review's verdict and finding counts, a plan's status and progress, a decisions log's latest
entries. It reads that from the shapes in these templates, so start from one.

## The kinds

| Kind | For | Template | Home and name |
| --- | --- | --- | --- |
| Brief | What something is, for someone new to it: a product, a feature area, a sheet of accounts | `brief.md` | Company `product/<id>/brief.md`; a repo area's `README.md` |
| Guide | Rules to follow: design rules, writing style, patterns | `guide.md` | Repo `docs/design-system/RULES.md`, `docs/STYLE_GUIDE.md` |
| Decisions | Choices made, the alternatives and why | `decisions.md` | Repo `docs/DECISIONS.md`, one dated line an entry |
| How it's built | How a part works, naming the files it explains | `tech.md` | Repo `docs/tech/<part>.md` (checked by `check-tech-docs`) |
| Plan | What will be built and when it is done | `plan.md` | Repo `docs/plans/<topic>.md`; cross-product in the company folder |
| Review | A read of work against a bar: findings by severity | `review.md` | Company `product/<id>/reports/<yyyy-mm-dd>-<topic>-review.md` |
| Check | A list worked through, item by item | `check.md` | Beside the work it checks, `<topic>-check.md` |
| Research | A question, its answer, the sources | `research.md` | Company `product/<id>/research/<topic>.md` |
| Report | Numbers or events over a period | `report.md` | Company `product/<id>/reports/<yyyy-mm-dd>-<topic>.md` |
| Notes | Working notes, not settled | `notes.md` | Beside what they are for, `NOTES.md` |
| Prompt | A brief an agent runs from | `prompt.md` | Beside the work, under `agents/` |

Where each home is, and what never goes in docs (status, art), is `~/Dev/studio/docs/where-docs-live.md`.

## Rules for every kind

- **Frontmatter first**: `kind`, a one-sentence `summary`, and the kind's own fields (in its template). The summary
  is what the Docs page and the reader show before anything else: write it for Rob reading on a phone.
- **One `#` title**, in sentence case, saying what the doc is ("Attic: security review, 2026-12-18").
- **The answer first.** A review's verdict, a research doc's answer, a plan's goal come before the detail.
- **Dated names for one-day docs** (reviews, reports): `yyyy-mm-dd-<topic>.md`. Lasting docs (guides, decisions,
  plans, briefs) are not dated; they are kept current instead.
- **Plain words**, short paragraphs, tables for anything compared. No status lines that will go stale: where a
  product stands is its status.yaml.
