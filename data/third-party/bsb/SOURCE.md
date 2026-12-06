# Berean Standard Bible (BSB)

- **File:** `bsb.txt` — unmodified plain-text download, tab-separated (`Book C:V<TAB>text`).
- **Source:** https://bereanbible.com/bsb.txt (linked from https://berean.bible/downloads.htm)
- **Downloaded:** 2026-12-05
- **SHA-256:** `2ac3af1de52d4e68261cba91d85c320b7eadc6560e830d99e591767b8ff5ca96`
- **License:** dedicated to the public domain (April 30, 2023). Attribution "Berean Standard Bible" is
  appreciated, not required. Their terms ask that altered texts not use the Berean name, so Myrtle
  quotes it verbatim only (enforced by the quote validator).
- **Imported by:** `scripts/import-bible.ts` → `data/bible/bsb/`. The BSB omits 16 verses found in later
  manuscripts (e.g. Matthew 17:21); these are kept as empty `omitted` verses so numbering matches the KJV.

## BSB USFM edition (words of Jesus)

- **File:** `bsb_usfm.zip` — unmodified USFM download, one file per book (`MRK.usfm` …), files dated 19 Nov 2026.
- **Source:** https://bereanbible.com/bsb_usfm.zip (linked from https://berean.bible/downloads.htm)
- **Downloaded:** 2026-12-05
- **SHA-256:** `be31ef23eb38492de9e6e17983b7d46a1a4abe010bd1ff2ad3e338795d21233d`
- **License:** public domain, as `bsb.txt` above (same publisher, same dedication).
- **Used for:** the words of Jesus, and the BSB's section headings (`\s1`, and `\s2` where no `\s1` stands before the same verse) shown as eyebrows in the reader; the KJV view borrows them, since its verse numbers match.
  For the words of Jesus, its `\wj … \wj*` markers become `wj` character ranges on the
  `data/bible/bsb/` verses; the printed text still comes from `bsb.txt`. The import rebuilds each verse's
  plain text from the USFM and takes ranges only where it equals the `bsb.txt` verse exactly. On this
  download 1,991 verses are marked and 56 are skipped because the two texts differ slightly (spacing round
  a dash, a stray closing quotation mark); `npm run import:bible` lists them. The eBible.org `engbsb` USFM
  has no `\wj` markers, so it can't be used for this.
