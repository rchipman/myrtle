import { INK } from "../passport/stamp";
import { FRAMES, type Arc, type Stop } from "../passport/arcs";

/**
 * Mock parts for the topic paths' passports (Rob, 2026-12-12: "im guessing
 * they wont all have 40 steps"). Each path's real steps, from content/paths,
 * in three parts so the book's leaves pair up; drawings borrowed from the
 * Whole Story's stamps until each path has its own. Places and labels are
 * draft.
 */

type Raw = [id: string, place: string, date: string, drawing: Stop["drawing"]];

function part(
  n: string,
  title: string,
  books: string,
  ink: string,
  stops: Raw[],
): Arc {
  return {
    n,
    title,
    books,
    ink,
    stops: stops.map(([id, place, date, drawing]) => ({
      id,
      place,
      date,
      drawing,
    })),
  };
}

/** Mark the first `got` steps stamped, and give each a frame unlike the one before. */
function reached(arcs: Arc[], got: number): Arc[] {
  let i = 0;
  return arcs.map((a) => ({
    ...a,
    stops: a.stops.map((x) => {
      const out = {
        ...x,
        got: i < got,
        frame: FRAMES[(i * 5) % FRAMES.length],
      };
      i++;
      return out;
    }),
  }));
}

const CHRISTMAS = [
  part("I", "The Promise", "Isaiah, Micah, Luke 1", INK.red, [
    ["a-child-is-promised", "JERUSALEM", "Isaiah's day", "letter"],
    ["immanuel-and-bethlehem", "BETHLEHEM", "Micah's day", "bethlehem"],
    ["a-silent-priest", "THE TEMPLE", "Herod's day", "menorah"],
    ["let-it-be", "NAZARETH", "Six months on", "lily"],
    ["two-mothers-and-a-song", "JUDEA", "Three months", "songbook"],
  ]),
  part("II", "The Birth", "Luke 1 and 2, Matthew 1", INK.gold, [
    ["his-name-is-john", "JUDEA", "John is born", "letter"],
    ["josephs-dream", "NAZARETH", "A dream", "wisdom"],
    ["no-room", "BETHLEHEM", "The birth", "manger"],
    ["shepherds-and-angels", "THE FIELDS", "That night", "tekoa"],
  ]),
  part("III", "The Light", "Luke 2, Matthew 2, John 1", INK.green, [
    ["simeon-and-anna", "THE TEMPLE", "Forty days on", "menorah"],
    ["wise-men-and-a-star", "THE EAST", "Later", "babylon"],
    ["egypt-then-nazareth", "EGYPT", "Herod's day", "egypt"],
    ["the-word-became-flesh", "THE WORD", "In the beginning", "letter"],
  ]),
];

const EXODUS = [
  part("I", "Out of Egypt", "Exodus", INK.blue, [
    ["slaves-in-egypt", "EGYPT", "Moses' day", "egypt"],
    ["the-burning-bush", "HOREB", "Moses' day", "horeb"],
    ["let-my-people-go", "EGYPT", "Ten plagues", "egypt"],
    ["through-the-sea", "THE SEA", "The crossing", "sea"],
    ["at-the-mountain", "SINAI", "Third month", "sinai"],
    ["a-tent-and-a-calf", "SINAI", "At the mountain", "menorah"],
    ["offerings-and-priests", "SINAI", "At the mountain", "carmel"],
  ]),
  part("II", "In the Wilderness", "Leviticus, Numbers", INK.bronze, [
    ["clean-and-holy", "SINAI", "At the mountain", "wisdom"],
    ["be-holy", "SINAI", "At the mountain", "mount"],
    ["feasts-and-freedom", "SINAI", "Year by year", "songbook"],
    ["breaking-camp", "THE WILDERNESS", "Second year", "moab"],
    ["twelve-spies", "KADESH", "Forty days", "jericho"],
    ["wilderness-years", "THE WILDERNESS", "Forty years", "uz"],
  ]),
  part("III", "At the Edge", "Numbers, Deuteronomy", INK.green, [
    ["the-seer-and-the-star", "MOAB", "The last year", "moab"],
    ["edge-of-the-promise", "THE JORDAN", "The last year", "sea"],
    ["remember-the-road", "MOAB", "Moses speaks", "letter"],
    ["hear-o-israel", "MOAB", "Moses speaks", "wisdom"],
    ["laws-for-the-land", "MOAB", "Moses speaks", "keys"],
    ["from-the-mountaintop", "NEBO", "Moses dies", "mount"],
  ]),
];

/** A reader done with Christmas and five steps into the Exodus. */
export const PATH_ARCS: Record<string, Arc[]> = {
  christmas: reached(CHRISTMAS, 13),
  "the-exodus": reached(EXODUS, 5),
};
