/**
 * The Bible people a piece of prose names (elsewhere-bible-links): validate
 * checks that an event sheet's People rail lists everyone its text names,
 * since the rail reads only the sheet's people array.
 *
 * Only a name that can mean one person is matched, whole word and as
 * written, and not where it means something else:
 * - a book of the Bible cited by its name: "Luke 2:1", "1 Peter", "the
 *   book of Ezra";
 * - a modern person or a place sharing the first name: "Michael Ventris",
 *   "Solomon Islands" (followed by another capitalised word);
 * - a person whose name is also their people's or their land's (Judah);
 * - a name two entries share, or a place's name.
 * What is left that still means someone else, a sheet lists in notPeople.
 */

/** People whose name is also their tribe's, kingdom's or nation's. */
const EPONYMS = new Set([
  "Judah",
  "Israel",
  "Edom",
  "Moab",
  "Ammon",
  "Ephraim",
  "Manasseh",
  "Benjamin",
  "Dan",
  "Asher",
  "Gad",
  "Levi",
]);

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Whether one match of the name means the person, by what is around it. */
function meansPerson(before: string, after: string): boolean {
  if (/^\s*\d/.test(after)) return false; // "Luke 2:1"
  // "Peter Kuniholm", or another ruler of the name: "Shalmaneser III" for
  // the Shalmaneser entry (his own entry's name runs to the numeral)
  if (/^ [A-Z]/.test(after)) return false;
  // a numbered book ("1 Peter"), not a year ("In AD 50 Paul")
  if (/(^|[^\d])[123][ \u00a0]$/.test(before)) return false;
  if (/\b(book|Book|Gospel|gospel|letter|Letter) of $/.test(before))
    return false;
  return true;
}

/** Whether the text names the person at least once in their own sense. */
export function namesPerson(text: string, name: string): boolean {
  const re = new RegExp(`\\b${escape(name)}\\b`, "g");
  for (const m of text.matchAll(re)) {
    const at = m.index ?? 0;
    if (
      meansPerson(
        text.slice(Math.max(0, at - 12), at),
        text.slice(at + name.length),
      )
    )
      return true;
  }
  return false;
}

/**
 * The ids of the people the text names, of those it can tell apart.
 * `places` are the place names (a person sharing one is left out).
 */
export function namedPeople(
  text: string,
  people: { id: string; name: string }[],
  places: ReadonlySet<string>,
): { id: string; name: string }[] {
  const count = new Map<string, number>();
  for (const p of people) count.set(p.name, (count.get(p.name) ?? 0) + 1);
  // "Joseph" is the patriarch's entry, but the bare name may mean Joseph of
  // Nazareth too; another ruler's numeral ("Shalmaneser III") is told apart
  const extended = (name: string) =>
    people.some(
      (q) =>
        q.name.startsWith(`${name} `) &&
        !/^[IVX]+$/.test(q.name.slice(name.length + 1)),
    );
  return people.filter(
    (p) =>
      p.name.length >= 3 &&
      count.get(p.name) === 1 &&
      !extended(p.name) &&
      !places.has(p.name) &&
      !EPONYMS.has(p.name) &&
      namesPerson(text, p.name),
  );
}
