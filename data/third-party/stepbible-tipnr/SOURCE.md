# STEPBible TIPNR: every proper name, with every reference

CC BY 4.0. "STEPBible.org (Tyndale House, Cambridge)". https://www.STEPBible.org

- **File:** `tipnr.txt.gz`, the download below gzipped (`gzip -9 -n`), otherwise unmodified.
- **Source:** https://github.com/STEPBible/STEPBible-Data, `Proper Nouns/TIPNR - Translators Individualised Proper Names with all References - STEPBible.org CC BY.txt`
- **Downloaded:** 2026-12-06
- **SHA-256 (uncompressed):** `d595b9163d32a400bb0ef96b27a6de58335a63da840b82531fe9f5e1d16a318c`
- **SHA-256 (`tipnr.txt.gz`):** `062a269d51fcd1d3265d0162e644f322b3e58f16d4a4a61d602343f4a4f0321b`
- **License:** Creative Commons Attribution 4.0 (https://creativecommons.org/licenses/by/4.0/). Attribution
  to STEPBible.org is required; it is given in `THIRD_PARTY_LICENSES.md` and `content/sources.json`, and
  will be on the Credits page and wherever the X-ray shows this data.
- **Imported by:** `scripts/import-names.ts` (`npm run import:names`) → `data/names/`.
- **Changes we make:** psalm titles (TIPNR's verse 0) are counted in verse 1, where the BSB prints them;
  references only in the Septuagint are dropped; names filed under an ancestor that also name a people
  (Israel, Judah, the tribes, Edom) are split into the man and the people (see `EPONYMS` in the script);
  names such as `Moriah_Mount` are written as "Mount Moriah".
