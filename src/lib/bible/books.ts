/**
 * The 66 books of the Protestant canon in English Bible order.
 * `osis` is the id used everywhere in Myrtle (OSIS book abbreviations, as emitted
 * by bible-passage-reference-parser); `usfm` is the 3-letter code in eBible files;
 * `bsb` is the book name as it appears in the BSB plain-text download.
 * `chapters` is checked against the imported text by src/lib/bible/books.test.ts.
 */
export type Testament = "OT" | "NT";
export type BookInfo = {
  osis: string;
  usfm: string;
  name: string;
  bsb: string;
  chapters: number;
  testament: Testament;
};

const T = (
  osis: string,
  usfm: string,
  name: string,
  chapters: number,
  testament: Testament,
  bsb = name,
): BookInfo => ({
  osis,
  usfm,
  name,
  bsb,
  chapters,
  testament,
});

export const BOOKS: readonly BookInfo[] = [
  T("Gen", "GEN", "Genesis", 50, "OT"),
  T("Exod", "EXO", "Exodus", 40, "OT"),
  T("Lev", "LEV", "Leviticus", 27, "OT"),
  T("Num", "NUM", "Numbers", 36, "OT"),
  T("Deut", "DEU", "Deuteronomy", 34, "OT"),
  T("Josh", "JOS", "Joshua", 24, "OT"),
  T("Judg", "JDG", "Judges", 21, "OT"),
  T("Ruth", "RUT", "Ruth", 4, "OT"),
  T("1Sam", "1SA", "1 Samuel", 31, "OT"),
  T("2Sam", "2SA", "2 Samuel", 24, "OT"),
  T("1Kgs", "1KI", "1 Kings", 22, "OT"),
  T("2Kgs", "2KI", "2 Kings", 25, "OT"),
  T("1Chr", "1CH", "1 Chronicles", 29, "OT"),
  T("2Chr", "2CH", "2 Chronicles", 36, "OT"),
  T("Ezra", "EZR", "Ezra", 10, "OT"),
  T("Neh", "NEH", "Nehemiah", 13, "OT"),
  T("Esth", "EST", "Esther", 10, "OT"),
  T("Job", "JOB", "Job", 42, "OT"),
  T("Ps", "PSA", "Psalms", 150, "OT", "Psalm"),
  T("Prov", "PRO", "Proverbs", 31, "OT"),
  T("Eccl", "ECC", "Ecclesiastes", 12, "OT"),
  T("Song", "SNG", "Song of Songs", 8, "OT", "Song of Solomon"),
  T("Isa", "ISA", "Isaiah", 66, "OT"),
  T("Jer", "JER", "Jeremiah", 52, "OT"),
  T("Lam", "LAM", "Lamentations", 5, "OT"),
  T("Ezek", "EZK", "Ezekiel", 48, "OT"),
  T("Dan", "DAN", "Daniel", 12, "OT"),
  T("Hos", "HOS", "Hosea", 14, "OT"),
  T("Joel", "JOL", "Joel", 3, "OT"),
  T("Amos", "AMO", "Amos", 9, "OT"),
  T("Obad", "OBA", "Obadiah", 1, "OT"),
  T("Jonah", "JON", "Jonah", 4, "OT"),
  T("Mic", "MIC", "Micah", 7, "OT"),
  T("Nah", "NAM", "Nahum", 3, "OT"),
  T("Hab", "HAB", "Habakkuk", 3, "OT"),
  T("Zeph", "ZEP", "Zephaniah", 3, "OT"),
  T("Hag", "HAG", "Haggai", 2, "OT"),
  T("Zech", "ZEC", "Zechariah", 14, "OT"),
  T("Mal", "MAL", "Malachi", 4, "OT"),
  T("Matt", "MAT", "Matthew", 28, "NT"),
  T("Mark", "MRK", "Mark", 16, "NT"),
  T("Luke", "LUK", "Luke", 24, "NT"),
  T("John", "JHN", "John", 21, "NT"),
  T("Acts", "ACT", "Acts", 28, "NT"),
  T("Rom", "ROM", "Romans", 16, "NT"),
  T("1Cor", "1CO", "1 Corinthians", 16, "NT"),
  T("2Cor", "2CO", "2 Corinthians", 13, "NT"),
  T("Gal", "GAL", "Galatians", 6, "NT"),
  T("Eph", "EPH", "Ephesians", 6, "NT"),
  T("Phil", "PHP", "Philippians", 4, "NT"),
  T("Col", "COL", "Colossians", 4, "NT"),
  T("1Thess", "1TH", "1 Thessalonians", 5, "NT"),
  T("2Thess", "2TH", "2 Thessalonians", 3, "NT"),
  T("1Tim", "1TI", "1 Timothy", 6, "NT"),
  T("2Tim", "2TI", "2 Timothy", 4, "NT"),
  T("Titus", "TIT", "Titus", 3, "NT"),
  T("Phlm", "PHM", "Philemon", 1, "NT"),
  T("Heb", "HEB", "Hebrews", 13, "NT"),
  T("Jas", "JAS", "James", 5, "NT"),
  T("1Pet", "1PE", "1 Peter", 5, "NT"),
  T("2Pet", "2PE", "2 Peter", 3, "NT"),
  T("1John", "1JN", "1 John", 5, "NT"),
  T("2John", "2JN", "2 John", 1, "NT"),
  T("3John", "3JN", "3 John", 1, "NT"),
  T("Jude", "JUD", "Jude", 1, "NT"),
  T("Rev", "REV", "Revelation", 22, "NT"),
];

export const BOOK_BY_OSIS: ReadonlyMap<string, BookInfo> = new Map(
  BOOKS.map((b) => [b.osis, b]),
);
export const bookIndex = (osis: string) =>
  BOOKS.findIndex((b) => b.osis === osis);

/** A book's slug in Myrtle's ids: "genesis", "1-samuel", "song-of-songs". */
export const bookSlug = (b: Pick<BookInfo, "name">) =>
  b.name.toLowerCase().replace(/ /g, "-");
