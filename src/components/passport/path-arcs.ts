import type { PathInfo, PathProgress } from "@/lib/progress/path";
import { INK } from "./ink";
import { ARCS, FRAMES, arcsPad, type Arc, type Stop } from "./arcs";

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

const JESUS_OT = [
  part("I", "The Promise Begins", "Genesis to Deuteronomy", INK.violet, [
    ["the-first-promise", "EDEN", "Before history", "eden"],
    ["god-will-provide-the-lamb", "MORIAH", "Abraham's day", "moriah"],
    ["the-passover-lamb", "EGYPT", "The last night", "egypt"],
    ["in-the-wilderness", "THE WILDERNESS", "Forty years", "moab"],
    ["the-day-of-atonement", "SINAI", "Once a year", "menorah"],
    ["a-prophet-like-moses", "MOAB", "Moses speaks", "horeb"],
  ]),
  part("II", "Kings and Prophets", "Samuel, Psalms, Isaiah", INK.gold, [
    ["davids-son-on-davids-throne", "JERUSALEM", "David's day", "davidcity"],
    ["forsaken-and-pierced", "ZION", "A psalm of David", "songbook"],
    ["priest-and-king", "SALEM", "Abraham's day", "keys"],
    ["immanuel-from-bethlehem", "BETHLEHEM", "Isaiah and Micah", "bethlehem"],
    ["the-suffering-servant", "BABYLON", "Isaiah's word", "lily"],
  ]),
  part("III", "The One to Come", "Jeremiah to Luke", INK.red, [
    ["the-new-covenant", "JERUSALEM", "Jeremiah's day", "letter"],
    ["one-like-a-son-of-man", "BABYLON", "Daniel's day", "babylon"],
    ["three-days-in-the-fish", "JOPPA", "Jonah's day", "joppa"],
    ["the-king-on-a-donkey", "JERUSALEM", "Zechariah's word", "wisdom"],
    [
      "beginning-with-moses-and-the-prophets",
      "EMMAUS",
      "The third day",
      "tomb",
    ],
  ]),
];

const HOW_WE_GOT = [
  part("I", "Spoken and Written", "Moses to Josiah", INK.bronze, [
    ["before-writing", "SINAI", "Told by heart", "sinai"],
    ["writing-it-down", "JERUSALEM", "The kings' day", "letter"],
    ["scrolls-ink-and-letters", "THE SCRIBES", "Reed and ink", "wisdom"],
    ["a-book-found", "THE TEMPLE", "Josiah's day", "menorah"],
  ]),
  part("II", "Gathered", "Ezra to the Greek Bible", INK.blue, [
    ["read-and-explained", "WATER GATE", "Ezra's day", "watergate"],
    ["law-prophets-writings", "JERUSALEM", "Three parts", "songbook"],
    ["the-bible-in-greek", "ALEXANDRIA", "Before Jesus", "sea"],
  ]),
  part("III", "Copied and Kept", "The first churches on", INK.green, [
    ["letters-read-aloud", "THE CHURCHES", "Paul's day", "letter"],
    ["the-gospels-written-down", "THE GOSPELS", "AD 60s to 90s", "lily"],
    ["from-scroll-to-book", "THE CODEX", "Pages, not scrolls", "keys"],
    ["the-earliest-copies", "THE SANDS", "Found in Egypt", "egypt"],
  ]),
];

/** Each path's parts, nothing stamped yet (the Whole Story's are the passport mock's ARCS). */
const WOMEN = [
  part("I", "Mothers of the Promise", "Genesis, Exodus, Judges", INK.violet, [
    ["sarah-laughs", "MAMRE", "Abraham's day", "peniel"],
    ["miriam-sings", "THE RED SEA", "The crossing", "sea"],
    ["deborah-judges", "MOUNT TABOR", "The judges", "mount"],
  ]),
  part("II", "Faith in Hard Times", "Ruth, Samuel, Esther", INK.red, [
    ["ruth-chooses", "BETHLEHEM", "The judges", "bethlehem"],
    ["hannah-prays", "SHILOH", "Samuel's birth", "songbook"],
    ["esther-goes-in", "SUSA", "Persian rule", "susa"],
  ]),
  part("III", "Witnesses", "Luke, John, Acts", INK.gold, [
    ["mary-says-yes", "NAZARETH", "Herod's day", "lily"],
    ["the-woman-at-the-well", "SYCHAR", "Noon", "samaria"],
    ["mary-magdalene-sees", "JERUSALEM", "The third day", "tomb"],
    ["lydia-opens-her-home", "PHILIPPI", "Paul's road", "letter"],
    ["priscilla-teaches", "CORINTH", "Paul's road", "keys"],
  ]),
];

const LINE = [
  part("I", "A King from Bethlehem", "Ruth, 1 and 2 Samuel", INK.gold, [
    ["obed-is-born", "BETHLEHEM", "The judges", "bethlehem"],
    ["jesses-youngest", "BETHLEHEM", "Saul's day", "songbook"],
    ["king-of-all-israel", "HEBRON", "David crowned", "davidcity"],
    ["a-house-forever", "JERUSALEM", "David's reign", "elah"],
  ]),
  part("II", "A Lamp in Jerusalem", "Kings, Chronicles, Isaiah", INK.red, [
    ["solomon-on-the-throne", "GIHON", "Solomon crowned", "gibeon"],
    ["a-lamp-in-jerusalem", "SHECHEM", "The split", "samaria"],
    ["joash-hidden-in-the-temple", "THE TEMPLE", "Six years hidden", "menorah"],
    ["a-shoot-from-the-stump", "ZION", "Isaiah's day", "lily"],
    ["the-lamp-burns-low", "BABYLON", "The exile", "babylon"],
  ]),
  part("III", "The Son of David", "Haggai, Gospels, Revelation", INK.violet, [
    ["zerubbabel-the-signet", "SECOND TEMPLE", "The return", "watergate"],
    ["son-of-david-born", "BETHLEHEM", "Herod's day", "manger"],
    ["hosanna-to-the-son-of-david", "JERUSALEM", "Passover week", "davidcity"],
    ["the-root-of-david", "PATMOS", "John's vision", "patmos"],
  ]),
];

const PARABLES = [
  part("I", "By the Lake", "Mark 4, Matthew 13", INK.green, [
    ["the-sower", "THE LAKESHORE", "In Galilee", "tekoa"],
    ["weeds-and-wheat", "THE WHEAT FIELD", "In Galilee", "wisdom"],
    ["treasure-and-pearl", "THE HIDDEN TREASURE", "In Galilee", "keys"],
    ["who-is-my-neighbor", "JERICHO ROAD", "On the road", "jericho"],
  ]),
  part("II", "Lost and Found", "Luke 12 to 15, Matthew 18", INK.blue, [
    ["rich-toward-god", "THE BIGGER BARNS", "On the road", "songbook"],
    ["one-lost-sheep", "THE OPEN PASTURE", "On the road", "tekoa"],
    ["the-father-runs", "THE FATHER'S HOUSE", "On the road", "arch"],
    ["seventy-seven-times", "CAPERNAUM", "In Galilee", "fish"],
  ]),
  part("III", "The Last Days", "Luke 16 to 18, Matthew 20, 25", INK.gold, [
    ["the-eleventh-hour", "THE VINEYARD", "On the road", "lily"],
    ["a-great-chasm", "THE RICH MAN'S GATE", "On the road", "uz"],
    ["two-men-at-prayer", "THE TEMPLE", "On the road", "menorah"],
    ["well-done", "MOUNT OF OLIVES", "His last week", "mount"],
  ]),
];

const EASTER = [
  part("I", "Into the City", "Mark 11, Mark 14, John 12", INK.green, [
    ["hosanna", "THE MOUNT OF OLIVES", "Sunday", "mount"],
    ["the-temple-cleared", "THE TEMPLE", "Monday", "menorah"],
    ["a-beautiful-deed", "BETHANY", "Wednesday", "lily"],
  ]),
  part(
    "II",
    "The Longest Night",
    "Mark 14, Luke 22 to 23, John 13, 18",
    INK.violet,
    [
      ["the-upper-room", "THE UPPER ROOM", "Thursday evening", "songbook"],
      ["the-garden-at-night", "GETHSEMANE", "Thursday night", "wisdom"],
      ["trials-at-dawn", "THE PRAETORIUM", "Friday dawn", "keys"],
    ],
  ),
  part(
    "III",
    "Three Days",
    "Mark 15 to 16, Matt 27, Luke 23 to 24, John 19 to 20",
    INK.gold,
    [
      ["the-place-of-the-skull", "GOLGOTHA", "Friday", "golgotha"],
      ["the-sabbath-of-the-tomb", "THE TOMB", "Saturday", "tomb"],
      ["the-stone-rolled-away", "THE GARDEN", "Sunday dawn", "lily"],
      ["the-road-to-emmaus", "EMMAUS", "Sunday evening", "fish"],
    ],
  ),
];

const PAUL = [
  part("I", "The Call", "Acts 9 to 15", INK.bronze, [
    ["damascus-road-light", "DAMASCUS", "Three days blind", "flames"],
    ["barnabas-finds-saul", "ANTIOCH", "A whole year", "letter"],
    ["cyprus-and-galatia", "LYSTRA", "The next day", "arch"],
    [
      "the-question-at-jerusalem",
      "JERUSALEM",
      "After much discussion",
      "davidcity",
    ],
  ]),
  part("II", "Across the Sea", "Acts 16 to 20", INK.blue, [
    ["come-over-to-macedonia", "PHILIPPI", "About midnight", "keys"],
    ["the-world-upside-down", "ATHENS", "Three Sabbaths", "arch"],
    ["eighteen-months-in-corinth", "CORINTH", "A year and a half", "letter"],
    ["two-years-in-ephesus", "EPHESUS", "Two years", "flames"],
    ["a-letter-ahead-to-rome", "MILETUS", "Three months", "letter"],
  ]),
  part("III", "Bound for Rome", "Acts 21 to 28", INK.red, [
    ["bound-in-jerusalem", "CAESAREA", "After two years", "helmet"],
    ["the-grain-ship", "MALTA", "The fourteenth night", "joppa"],
    ["rome-at-last", "ROME", "Two full years", "arch"],
  ]),
];

const ELIJAH = [
  part("I", "The Drought", "1 Kings 17 and 18", INK.red, [
    ["ravens-and-a-widows-jar", "ZAREPHATH", "About 860 BC", "sea"],
    ["elijah-on-carmel", "CARMEL", "Third year", "carmel"],
  ]),
  part(
    "II",
    "The Run and the Reckoning",
    "1 Kings 19 and 21, 2 Kings 1",
    INK.bronze,
    [
      ["a-whisper-at-horeb", "HOREB", "Forty days", "horeb"],
      ["the-vineyard-at-jezreel", "JEZREEL", "Ahab's day", "keys"],
      ["elijah-and-the-god-of-ekron", "SAMARIA", "About 852 BC", "samaria"],
    ],
  ),
  part(
    "III",
    "The Chariot and the Return",
    "2 Kings 2, Malachi, Mark, James",
    INK.gold,
    [
      ["elijah-taken-up", "JERICHO", "About 850 BC", "flames"],
      ["elijah-comes-back", "THE MOUNTAIN", "Jesus' day", "mount"],
    ],
  ),
];

const PETER = [
  part("I", "The Fisherman", "Luke 5, Matthew 14 and 16, Mark 9", INK.blue, [
    ["put-out-into-deep-water", "GENNESARET", "About AD 28", "fish"],
    ["peter-walks-on-the-water", "GALILEE SEA", "Fourth watch", "sea"],
    ["you-are-the-rock", "CAESAREA", "About AD 29", "keys"],
    ["three-shelters-on-the-mountain", "HIGH MOUNTAIN", "Six days on", "mount"],
  ]),
  part("II", "Fallen and Restored", "Luke 22, John 21, Acts 2", INK.red, [
    ["the-lord-looked-at-peter", "HIGH PRIEST", "Before dawn", "flames"],
    ["do-you-love-me", "TIBERIAS", "After Easter", "fish"],
    ["peter-preaches-at-pentecost", "JERUSALEM", "Pentecost", "flames"],
  ]),
  part("III", "To the Nations", "Acts 3, 10, 12, 1 Peter", INK.gold, [
    ["at-the-beautiful-gate", "THE TEMPLE", "Early 30s", "arch"],
    ["the-sheet-from-heaven", "JOPPA", "Early days", "joppa"],
    ["out-of-herods-prison", "IRON GATE", "About AD 44", "letter"],
  ]),
];

const BETHEL = [
  part("I", "The House of God", "Genesis", INK.green, [
    ["a-dream-at-bethel", "BETHEL", "Jacob's day", "peniel"],
    ["israel-at-bethel", "EL-BETHEL", "Twenty years on", "moriah"],
  ]),
  part("II", "Judges and Prophet", "Judges, 1 Samuel", INK.bronze, [
    ["weeping-at-bethel", "BETHEL", "The judges", "flames"],
    ["samuels-circuit", "RAMAH", "Samuel's day", "songbook"],
  ]),
  part("III", "The King's Shrine", "1 Kings, Amos, Hosea, 2 Kings", INK.red, [
    ["calves-at-bethel", "BETHEL", "About 930 BC", "samaria"],
    ["amos-at-bethel", "BETH-AVEN", "About 760 BC", "tekoa"],
    ["josiah-at-bethel", "BETHEL", "About 622 BC", "keys"],
  ]),
];

const ARK = [
  part("I", "The Ark on the Move", "Exodus, Joshua", INK.gold, [
    ["make-an-ark", "SINAI", "At the mountain", "sinai"],
    ["the-jordan-stops", "JORDAN", "Forty years on", "sea"],
    ["around-jericho", "JERICHO", "Seven days", "jericho"],
  ]),
  part("II", "Lost and Sent Back", "1 and 2 Samuel", INK.red, [
    ["the-ark-is-captured", "SHILOH", "About 1050 BC", "flames"],
    ["dagon-on-his-face", "ASHDOD", "Seven months", "helmet"],
    ["uzzah-and-the-cart", "KIRIATH-JEARIM", "About 1000 BC", "ophrah"],
  ]),
  part("III", "A Home, Then Gone", "2 Samuel to Revelation", INK.violet, [
    ["david-dances", "CITY OF DAVID", "David's reign", "davidcity"],
    ["into-the-holy-of-holies", "THE TEMPLE", "About 960 BC", "menorah"],
    ["the-ark-disappears", "JERUSALEM", "587 or 586 BC", "babylon"],
  ]),
];

const JORDAN = [
  part("I", "The River of the Fathers", "Genesis", INK.green, [
    ["lot-sees-the-plain", "THE PLAIN", "About 2000 BC", "moriah"],
    ["jacob-crosses-with-a-staff", "THE JABBOK", "Jacob's day", "peniel"],
  ]),
  part("II", "Crossing into the Land", "Joshua to 2 Samuel", INK.blue, [
    ["the-waters-stand-in-a-heap", "OPPOSITE JERICHO", "On dry ground", "sea"],
    ["shibboleth-at-the-fords", "THE FORDS", "The judges", "jericho"],
    ["david-crosses-back", "GILGAL", "About 980 BC", "davidcity"],
  ]),
  part("III", "Prophets and the Son", "2 Kings, Mark", INK.gold, [
    ["the-cloak-strikes-the-water", "THE FAR BANK", "About 850 BC", "carmel"],
    ["naaman-dips-seven-times", "THE JORDAN", "The 800s BC", "samaria"],
    ["jesus-baptized-in-the-jordan", "BETHANY", "About AD 28", "lily"],
  ]),
];

const ABRAHAM = [
  part("I", "The Call", "Genesis 11 to 14", INK.green, [
    ["leave-your-country", "HARAN", "Early 2000s BC", "arch"],
    ["lot-chooses-the-plain", "THE PLAIN", "Abram's day", "peniel"],
    [
      "bread-and-wine-from-melchizedek",
      "SALEM",
      "After the rescue",
      "songbook",
    ],
  ]),
  part("II", "The Promise", "Genesis 15 to 18, 21", INK.gold, [
    ["count-the-stars", "THE STARS", "A night vision", "flames"],
    ["hagar-and-the-god-who-sees", "BEERSHEBA", "After Isaac's birth", "egypt"],
    ["laughter-in-the-tent", "MAMRE", "Ninety-nine", "lily"],
  ]),
  part(
    "III",
    "The Test and the Grave",
    "Genesis 22 to 25, Romans, Hebrews",
    INK.blue,
    [
      ["the-test-on-mount-moriah", "MORIAH", "Three days' walk", "moriah"],
      ["faith-counted-as-righteousness", "MACHPELAH", "A grave bought", "tomb"],
    ],
  ),
];

const JERUSALEM = [
  part("I", "Salem and Zion", "Genesis 14 and 22 to 1 Kings 8", INK.green, [
    ["a-priest-king-of-salem", "SALEM", "Abraham's day", "songbook"],
    ["a-house-on-moriah", "MORIAH", "Abraham to Solomon", "moriah"],
    ["david-takes-the-city", "ZION", "About 1000 BC", "tekoa"],
  ]),
  part("II", "The Temple and the Fall", "1 Kings to Lamentations", INK.gold, [
    ["solomons-temple", "THE TEMPLE", "Solomon's reign", "menorah"],
    ["sennacherib-at-the-gates", "THE SIEGE", "About 701 BC", "flames"],
    ["jerusalem-falls", "THE FALL", "587 or 586 BC", "arch"],
  ]),
  part("III", "The Wall and the City", "Nehemiah to Revelation", INK.blue, [
    ["the-wall-rebuilt", "THE WALL", "About 445 BC", "jericho"],
    ["a-house-of-prayer", "THE COURT", "Holy week", "mount"],
    ["the-new-jerusalem", "THE NEW CITY", "The end", "patmos"],
  ]),
];

const JOSEPH = [
  part("I", "The Pit and the Palace", "Genesis 37 to 41", INK.gold, [
    ["the-favorite-son", "DOTHAN", "Jacob's later years", "tekoa"],
    ["prison-and-palace", "THE PALACE", "Joseph in Egypt", "arch"],
  ]),
  part(
    "II",
    "The Brothers and the Bones",
    "Genesis 42 to Joshua 24",
    INK.blue,
    [
      [
        "judah-steps-forward",
        "THE RECOGNITION",
        "The years of famine",
        "songbook",
      ],
      ["what-you-meant-for-evil", "THE COFFIN", "Jacob's last years", "mount"],
      ["josephs-bones-come-home", "SHECHEM", "Moses to Joshua", "jericho"],
    ],
  ),
];

const JESUS = [
  part("I", "Galilee", "Matthew, Mark, Luke, John", INK.blue, [
    ["beloved-and-tested", "THE JORDAN", "About AD 27 to 29", "sea"],
    ["a-scroll-in-nazareth", "NAZARETH", "A Sabbath", "songbook"],
    ["through-the-roof", "CAPERNAUM", "In Galilee", "arch"],
    ["a-seat-at-matthews-table", "THE TAX BOOTH", "In Galilee", "keys"],
    ["five-loaves-and-who-stays", "THE HILLSIDE", "Near Passover", "fish"],
  ]),
  part("II", "The Road", "John 9, Luke 19", INK.bronze, [
    ["one-thing-i-know", "SILOAM", "A Sabbath", "davidcity"],
    ["a-man-in-a-tree", "JERICHO", "On the road", "jericho"],
  ]),
  part("III", "The Cross and After", "Matthew, Mark, Luke", INK.violet, [
    ["not-to-be-served", "THE TABLE", "Passover week", "lily"],
    ["the-prayer-at-the-skull", "THE SKULL", "The next day", "golgotha"],
    ["back-to-galilee", "GALILEE", "After he rises", "tomb"],
  ]),
];

const PAUL_THE_MAN = [
  part("I", "The Persecutor", "Acts, 2 Corinthians", INK.red, [
    ["the-coats-at-his-feet", "THE COATS", "About AD 33 to 36", "wisdom"],
    ["down-the-wall-in-a-basket", "THE WALL", "Before AD 40", "arch"],
  ]),
  part("II", "Under Strain", "Galatians to Romans", INK.gold, [
    ["the-table-at-antioch", "THE TABLE", "About AD 48 to 50", "lily"],
    ["all-things-to-all-people", "THE RACE", "About AD 53 to 57", "helmet"],
    ["a-letter-that-hurt", "THE LETTER", "About AD 55 to 57", "letter"],
    ["a-thorn-that-stayed", "THE THORN", "The same letter", "flames"],
    ["grief-for-his-own-people", "HIS PEOPLE", "About AD 55 to 57", "menorah"],
  ]),
  part("III", "The Prisoner", "Philemon to 2 Timothy", INK.violet, [
    ["a-debt-in-his-own-hand", "MY ACCOUNT", "From prison", "songbook"],
    ["content-in-chains", "THE CHAINS", "From prison", "keys"],
    ["mercy-for-the-worst", "THE CLOAK", "The last letters", "sea"],
  ]),
];

const THE_CROSS = [
  part("I", "The Shame", "Deuteronomy, Mark", INK.red, [
    ["hung-on-a-tree", "THE TREE", "An old law", "tree"],
    ["take-up-your-cross", "THE ROAD", "Before the last week", "keys"],
  ]),
  part("II", "The Friday", "Mark, John", INK.bronze, [
    ["simon-carries-it", "THE WAY OUT", "The third hour", "arch"],
    ["a-sign-in-three-languages", "THE SIGN", "The same day", "golgotha"],
  ]),
  part("III", "The Message", "Paul's letters", INK.blue, [
    ["foolishness-and-power", "CORINTH", "About AD 53 to 57", "letter"],
    ["crucified-with-christ", "GALATIA", "Late 40s to 50s AD", "letter"],
    ["even-death-on-a-cross", "PHILIPPI", "From prison", "helmet"],
    ["nailed-to-the-cross", "THE NAILED DEBT", "A later letter", "songbook"],
  ]),
];

const DAVID = [
  part("I", "The Shepherd", "1 Samuel", INK.green, [
    ["out-with-the-sheep", "THE FLOCK", "Saul's day", "songbook"],
    ["five-smooth-stones", "THE BROOK", "Saul's war", "elah"],
    ["jonathans-robe", "THE FIELD", "At Saul's court", "arrow"],
  ]),
  part("II", "The Fugitive", "1 Samuel", INK.bronze, [
    ["hungry-and-hunted", "ADULLAM", "On the run", "loaves"],
    ["abigail-on-the-road", "THE RAVINE", "Shearing time", "bethlehem"],
  ]),
  part("III", "The King", "2 Samuel", INK.red, [
    ["a-place-at-the-table", "THE TABLE", "David's reign", "davidcity"],
    ["nathans-story", "THE ROOF", "In spring", "wisdom"],
    ["absalom-my-son", "THE GATE", "Years later", "arch"],
    ["araunahs-floor", "ARAUNAH'S FLOOR", "Late in his reign", "gibeon"],
    ["the-well-at-bethlehem", "THE WELL", "Looking back", "jar"],
  ]),
];

const RUTH = [
  part("I", "Empty", "Ruth 1", INK.blue, [
    ["call-me-mara", "THE ROAD HOME", "The judges", "homeward"],
  ]),
  part("II", "Gleaning", "Ruth 2", INK.bronze, [
    ["edges-of-the-field", "THE BARLEY", "Harvest begins", "bethlehem"],
    ["under-his-wings", "THE FIELD", "Through harvest", "wing"],
  ]),
  part("III", "Filled", "Ruth 3-4", INK.gold, [
    ["one-who-can-redeem", "MIDNIGHT", "One night", "grainheap"],
    ["a-sandal-at-the-gate", "THE TOWN GATE", "The next day", "sandal"],
    ["a-foreigner-in-the-family-tree", "OBED'S HOUSE", "Later", "shoot"],
  ]),
];

const THE_TEMPLE = [
  part("I", "The Glory Comes", "1 Chronicles, 1 Kings", INK.gold, [
    ["the-place-is-chosen", "ORNAN'S FLOOR", "King David", "altarfire"],
    ["can-god-live-on-earth", "FIRST HOUSE", "King Solomon", "cloudhouse"],
  ]),
  part("II", "The Glory Leaves", "Jeremiah, Ezekiel", INK.red, [
    [
      "do-not-trust-in-these-words",
      "TEMPLE GATE",
      "King Jehoiakim",
      "templegate",
    ],
    ["the-glory-leaves", "THE EAST GATE", "The exile", "wheels"],
  ]),
  part("III", "Promised Again", "Ezra, Haggai", INK.blue, [
    ["finished-at-last", "SECOND HOUSE", "About 516 BC", "courses"],
    ["greater-than-the-first", "BUILDING SITE", "King Darius", "mallet"],
  ]),
  part("IV", "A Living House", "John to Revelation", INK.green, [
    ["destroy-this-temple", "TEMPLE COURTS", "Near Passover", "tomb"],
    ["not-one-stone-on-another", "OLIVET", "His last week", "menorah"],
    ["you-are-the-temple", "CORINTH", "AD 53 to 57", "letter"],
    ["no-temple-in-the-city", "THE CITY", "First century", "newcity"],
  ]),
];

const MARY = [
  part("I", "The Yes", "Luke", INK.blue, [
    ["let-it-be-to-me", "NAZARETH", "The sixth month", "lily"],
    ["her-song", "HILL COUNTRY", "Three months", "songbook"],
    ["she-kept-these-things", "BETHLEHEM", "The birth", "keptheart"],
    ["a-sword-through-your-own-soul", "THE TEMPLE", "Forty days", "swordheart"],
  ]),
  part("II", "Not Yet Understood", "Luke, John, Mark", INK.bronze, [
    ["three-days-looking", "JERUSALEM", "Age twelve", "templesteps"],
    ["do-whatever-he-tells-you", "CANA", "A wedding", "stonejars"],
    ["who-is-my-mother", "OUTSIDE", "The crowds", "housedoor"],
  ]),
  part("III", "Still There", "John, Acts", INK.violet, [
    ["near-the-cross", "GOLGOTHA", "The day he dies", "golgotha"],
    ["in-the-upper-room", "UPPER ROOM", "Before Pentecost", "upperroom"],
  ]),
];

const EGYPT = [
  part("I", "Bread and Bricks", "Genesis, Exodus", INK.gold, [
    ["down-to-egypt", "THE BORDER", "Abram's day", "egypt"],
    ["grain-for-the-world", "THE GRANARIES", "Seven lean years", "granary"],
    [
      "a-king-who-did-not-know-joseph",
      "THE BRICKYARD",
      "Date debated",
      "bricks",
    ],
    ["the-night-they-left", "MIDNIGHT", "One spring night", "markeddoor"],
  ]),
  part("II", "Leaning on Egypt", "Kings, Prophets", INK.bronze, [
    ["horses-and-a-pharaohs-daughter", "GOLD SHIELDS", "900s BC", "shields"],
    ["a-staff-made-of-reed", "THE NILE", "701 to 587 BC", "brokenreed"],
    ["back-to-egypt", "TAHPANHES", "After the fall", "tahpanhes"],
  ]),
  part("III", "Shelter Again", "Matthew, Isaiah", INK.green, [
    ["out-of-egypt-a-child", "BY NIGHT", "Herod's last years", "nightroad"],
    ["blessed-be-egypt", "THE ALTAR", "Isaiah's vision", "nilealtar"],
  ]),
];

const THE_TABLETS = [
  part("I", "Broken", "Exodus", INK.silver, [
    ["written-by-gods-finger", "THE SUMMIT", "At Mount Sinai", "sinai"],
    ["smashed", "THE FOOT", "The same day", "brokentablets"],
  ]),
  part("II", "Kept", "Exodus to Kings", INK.gold, [
    ["cut-two-more", "NEW STONES", "After the calf", "chisel"],
    ["nothing-but-the-tablets", "THE ARK", "Sinai to Solomon", "openark"],
    ["on-your-doorposts", "THE DOORPOST", "In Moab", "doorpost"],
  ]),
  part("III", "Written on the Heart", "Prophets, Gospels, Paul", INK.red, [
    ["a-heart-of-flesh", "THE HEART", "As Jerusalem falls", "writtenheart"],
    ["not-one-stroke", "THE LETTER", "Jesus' ministry", "yod"],
    ["letters-on-hearts", "CORINTH", "About AD 55", "letter"],
  ]),
];

const MOSES = [
  part("I", "Sent", "Exodus", INK.red, [
    ["a-basket-and-a-well", "MIDIAN", "Before the exodus", "well"],
    ["send-someone-else", "HOREB", "The burning bush", "horeb"],
    ["arms-held-up", "REPHIDIM", "The road to Sinai", "raisedarms"],
  ]),
  part("II", "Between God and the People", "Exodus, Numbers", INK.violet, [
    ["blot-me-out", "SINAI", "The day of the calf", "blottedbook"],
    ["show-me-your-glory", "THE CLEFT", "After the calf", "cleft"],
    ["his-sister-and-brother", "HAZEROTH", "Soon after Sinai", "tentcloud"],
  ]),
  part("III", "To the Edge", "Numbers to Hebrews", INK.green, [
    ["twice-with-the-staff", "KADESH", "Near the end", "struckrock"],
    ["he-saw-the-land", "NEBO", "The fortieth year", "nebo"],
    [
      "on-the-mountain-with-jesus",
      "THE MOUNTAIN",
      "Jesus' day",
      "threeshining",
    ],
  ]),
];

const THE_BRONZE_SERPENT = [
  part("I", "Made and Broken", "Numbers, 2 Kings", INK.bronze, [
    ["a-snake-on-a-pole", "THE POLE", "Near the end", "serpentpole"],
    ["hezekiah-breaks-it", "JERUSALEM", "About 700 BC", "brokenserpent"],
  ]),
  part("II", "Remembered", "1 Corinthians, John", INK.violet, [
    ["do-not-test-him", "CORINTH", "About AD 55", "desertsnakes"],
    ["a-talk-at-night", "BY NIGHT", "Jesus' day", "lamptalk"],
    ["lifted-up-from-the-earth", "LIFTED UP", "The last week", "wheatcross"],
  ]),
];

const BABYLON = [
  part("I", "The Tower", "Genesis, 2 Kings", INK.bronze, [
    ["a-tower-on-the-plain", "SHINAR", "The distant past", "babel"],
    [
      "visitors-from-a-far-country",
      "THE TREASURE HOUSE",
      "Hezekiah's day",
      "davidcity",
    ],
  ]),
  part("II", "The Captivity", "2 Kings to Daniel", INK.blue, [
    ["the-captives-marched-out", "THE ROAD EAST", "597 BC", "samaria"],
    ["seek-the-good-of-the-city", "A LETTER", "After 597 BC", "letter"],
    ["by-babylons-rivers", "THE WILLOWS", "The exile", "songbook"],
    ["new-names-at-the-kings-table", "THE PALACE", "Daniel's youth", "wisdom"],
  ]),
  part("III", "The Fall", "Daniel, Revelation", INK.red, [
    ["the-king-on-the-roof", "THE PALACE ROOF", "Twelve months on", "babylon"],
    ["writing-on-the-palace-wall", "THE FEAST", "539 BC", "menorah"],
    ["come-out-of-her", "THE GREAT CITY", "John's day", "patmos"],
  ]),
];

const PARTS: Record<string, Arc[]> = {
  babylon: reached(BABYLON, 0),
  jesus: reached(JESUS, 0),
  paul: reached(PAUL_THE_MAN, 0),
  "the-cross": reached(THE_CROSS, 0),
  david: reached(DAVID, 0),
  ruth: reached(RUTH, 0),
  "the-temple": reached(THE_TEMPLE, 0),
  mary: reached(MARY, 0),
  egypt: reached(EGYPT, 0),
  "the-tablets": reached(THE_TABLETS, 0),
  moses: reached(MOSES, 0),
  "the-bronze-serpent": reached(THE_BRONZE_SERPENT, 0),
  jerusalem: reached(JERUSALEM, 0),
  joseph: reached(JOSEPH, 0),
  "the-jordan": reached(JORDAN, 0),
  abraham: reached(ABRAHAM, 0),
  elijah: reached(ELIJAH, 0),
  peter: reached(PETER, 0),
  bethel: reached(BETHEL, 0),
  "the-ark": reached(ARK, 0),
  christmas: reached(CHRISTMAS, 0),
  "the-exodus": reached(EXODUS, 0),
  "jesus-in-the-old-testament": reached(JESUS_OT, 0),
  "how-we-got-the-bible": reached(HOW_WE_GOT, 0),
  "women-of-the-bible": reached(WOMEN, 0),
  "the-parables": reached(PARABLES, 0),
  "easter-week": reached(EASTER, 0),
  "pauls-journeys": reached(PAUL, 0),
  "line-of-david": reached(LINE, 0),
};

/**
 * A path's passport with the reader's own stamps: one for every step done
 * (Rob, 2026-12-12: clicking the passport on My Journey opens it). The Whole
 * Story's stamps line up with its steps in order. Its side stops are stamped
 * only when walked, each beside the step it branches from (`sides`, in order
 * after each step); one not walked stays an empty outline. Null for a path
 * with no passport yet.
 */
export function passportArcs(
  id: string,
  steps: { id: string; complete: boolean; gilt?: boolean }[],
  sides: {
    id: string;
    after: string;
    complete: boolean;
    gilt?: boolean;
  }[] = [],
): Arc[] | null {
  const done = new Set(steps.filter((s) => s.complete).map((s) => s.id));
  const gilt = new Set(steps.filter((s) => s.gilt).map((s) => s.id));
  if (id === "whole-story") {
    let i = 0;
    return ARCS.map((a) => ({
      ...a,
      stops: a.stops.map((x) => {
        const step = steps[i++]?.id ?? "";
        const off = sides.filter((y) => y.after === step);
        return {
          ...x,
          got: done.has(step),
          gilt: gilt.has(step),
          side: x.side?.map((y, k) => ({
            ...y,
            got: !!off[k]?.complete,
            gilt: !!off[k]?.gilt,
          })),
        };
      }),
    }));
  }
  const parts = PARTS[id];
  if (!parts) return null;
  return parts.map((a) => ({
    ...a,
    stops: a.stops.map((x) => ({
      ...x,
      got: done.has(x.id),
      gilt: gilt.has(x.id),
    })),
  }));
}

/** A path's passport as this reader has it, side stops and all. */
export const readerArcs = (path: PathInfo, p: PathProgress | null) =>
  passportArcs(
    path.id,
    p?.sessions ?? [],
    (path.sideStops ?? []).map((x) => {
      const side = p?.sideStops.find((y) => y.id === x.id);
      return {
        id: x.id,
        after: x.after,
        complete: !!side?.complete,
        gilt: !!side?.gilt,
      };
    }),
  );

/** A finished path's parts, every stop stamped (its celebration). */
export function fullArcs(id: string): Arc[] | null {
  const arcs = id === "whole-story" ? ARCS : PARTS[id];
  return (
    arcs?.map((a) => ({
      ...a,
      stops: a.stops.map((x) => ({
        ...x,
        got: true,
        side: x.side?.map((y) => ({ ...y, got: true })),
      })),
    })) ?? null
  );
}

/** The spread a passport opens at: the part the reader is in, or the end once all are done. */
export function openingSpread(arcs: Arc[]): number {
  const at = arcs.findIndex((a) => a.stops.some((x) => !x.got));
  // the last page comes after the arcs and their pad (arcsPad)
  const i = at === -1 ? arcs.length + arcsPad(arcs) : at;
  return Math.floor((i + 1) / 2) + 1;
}

/** On a phone, one page at a time: the reader's arc's own page (the cover is 0, the summary 1, the first arc 2), or the last page once every stop is stamped. */
export function openingPage(arcs: Arc[]): number {
  const at = arcs.findIndex((a) => a.stops.some((x) => !x.got));
  return (at === -1 ? arcs.length + arcsPad(arcs) : at) + 2;
}

/** A reader done with Christmas and five steps into the Exodus. */
export const PATH_ARCS: Record<string, Arc[]> = {
  christmas: reached(CHRISTMAS, 13),
  "the-exodus": reached(EXODUS, 5),
};

/**
 * The stop a step stamps, with its arc: the stop of the step's own id, else
 * (the Whole Story, whose stops have their own names) the stop at the step's
 * place on the road.
 */
export function stepStop(
  arcs: Arc[] | null | undefined,
  steps: { id: string }[],
  step: string | undefined,
) {
  if (!arcs || !step) return null;
  const flat = arcs.flatMap((arc) => arc.stops.map((stop) => ({ arc, stop })));
  return (
    flat.find((x) => x.stop.id === step) ??
    flat[steps.findIndex((s) => s.id === step)] ??
    null
  );
}

/**
 * Any stop's own stamp, with its arc: a road stop's (stepStop), or a side
 * stop's, which stands under the road stop it branches from, in order.
 */
export function stopStamp(
  arcs: Arc[] | null | undefined,
  path:
    | {
        sessions: { id: string }[];
        sideStops?: { id: string; after: string }[];
      }
    | null
    | undefined,
  id: string,
) {
  if (!path) return null;
  const side = path.sideStops?.find((x) => x.id === id);
  if (!side) return stepStop(arcs, path.sessions, id);
  const road = stepStop(arcs, path.sessions, side.after);
  const n = path
    .sideStops!.filter((x) => x.after === side.after)
    .findIndex((x) => x.id === id);
  const stop =
    road?.stop.side?.find((x) => x.id === id) ?? road?.stop.side?.[n];
  return road && stop ? { arc: road.arc, stop } : null;
}
