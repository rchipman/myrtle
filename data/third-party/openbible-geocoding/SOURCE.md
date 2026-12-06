# OpenBible.info Bible Geocoding Data: ancient places

CC BY 4.0. OpenBible.info (Stephen Smith). https://www.openbible.info/geo/

- **File:** `ancient.jsonl.gz`, `data/ancient.jsonl` gzipped (`gzip -9 -n`), otherwise unmodified.
- **Source:** https://github.com/openbibleinfo/Bible-Geocoding-Data (`data/ancient.jsonl`)
- **Downloaded:** 2026-12-06
- **SHA-256 (uncompressed):** `b8187aa4737e8517ccc090f765d2be11da4c548cd2a59d3cdcb62e952cb8c0f2`
- **SHA-256 (`ancient.jsonl.gz`):** `a3af04f8c17e27f4afd3980383b9d5ba48522dc1f88f9da54fa5e0b17b747e9c`
- **License:** Creative Commons Attribution 4.0. Credited on the Atlas and in `content/sources.json`.
- **Imported by:** `scripts/import-names.ts` → `data/names/entities.json` (`location` on places). Entries
  are matched to TIPNR by the TIPNR keys OpenBible links to (or, for older keys, by name and verse). The
  best identification's time-weighted score, out of 1000, becomes Myrtle's confidence: 900 and over
  certain, 500 and over likely, above 0 uncertain. Places OpenBible doesn't identify keep TIPNR's map
  point, marked uncertain. Hand-written places in `content/places/` keep their own values.
