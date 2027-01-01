/**
 * Beyond as a museum (beyond-room-sample): the rooms, and the twelve
 * questions of the first one. A sample hidden from readers until Rob has
 * answered on it; the words come from docs/plans/beyond-after-acts-notes.md,
 * where every fact has its number, its source and how sure it is.
 */
import type { BookArtImage, Certainty } from "@/lib/content/schema";

type Picture = Pick<
  BookArtImage,
  "src" | "alt" | "title" | "credit" | "sourceUrl" | "focus" | "status"
>;

const commons = (file: string) =>
  `https://commons.wikimedia.org/wiki/File:${file}`;

export type Room = {
  id: string;
  name: string;
  years: string;
  picture: Picture;
  /** Where its door leads; a room without one isn’t open yet. */
  href?: string;
};

export const ROOMS: Room[] = [
  {
    id: "ancient-israel",
    name: "Ancient Israel",
    years: "to 586\u00a0BC",
    picture: {
      src: "/art/paths/a-book-found.webp",
      alt: "The scribe Shaphan holds up a great open book of the Law while King Josiah, crowned and enthroned, listens.",
      title:
        "Maarten van Heemskerck, Shaphan Reading the Book of the Law to Josiah, engraving, 1569. Royal Library of Belgium, Brussels",
      credit: "Public domain",
      sourceUrl: commons(
        "Saphan_Reading_the_Book_of_the_Law_to_Josiah_1569_print_by_Maarten_van_Heemskerck,_S.I_55716,_Prints_Department,_Royal_Library_of_Belgium.jpg",
      ),
      focus: [0.4, 0.6],
      status: "draft",
    },
  },
  {
    id: "second-temple",
    name: "The Second Temple",
    years: "538\u00a0BC to AD\u00a070",
    picture: {
      src: "/art/paths/scrolls-ink-and-letters.webp",
      alt: "Lines of black ink Hebrew letters run across pale parchment, the divine name picked out in an older script.",
      title:
        "The Great Psalms Scroll (11Q5), Psalm 118, found at Qumran, 1st century AD. Dead Sea Scrolls",
      credit: "Public domain",
      sourceUrl: commons("Psalm_118_11Q5.jpg"),
      focus: [0.5, 0.5],
      status: "draft",
    },
  },
  {
    id: "greek-and-the-nt",
    name: "Greek and the New Testament",
    years: "about 280\u00a0BC to AD\u00a0200",
    picture: {
      src: "/art/ideas/greek-and-the-nt/papyrus-46.webp",
      alt: "A brown papyrus page, its edges worn away, covered in close lines of Greek letters.",
      title:
        "A leaf of Papyrus 46, a codex of Paul’s letters from about AD 200, with 2 Corinthians 11 to 12",
      credit: "Public domain, via Wikimedia Commons",
      sourceUrl: commons("P46.jpg"),
      focus: [0.5, 0.5],
      status: "draft",
    },
  },
  {
    id: "after-acts",
    name: "What happens after Acts?",
    years: "about AD\u00a060 to 313",
    href: "/beyond/after-acts",
    picture: {
      src: "/art/ideas/1-corinthians/priscilla-breaking-of-bread.webp",
      alt: "A faded red-orange wall painting of several people seated in a curve at a shared meal, with bread and a cup before them.",
      title:
        "The breaking of bread (Fractio panis), Greek Chapel, Catacomb of Priscilla, Rome",
      credit: "Public domain, via Wikimedia Commons",
      sourceUrl: commons(
        "Catacombe_di_Priscilla,_Rome_-_Fresco_of_a_Christian_Agape_feast_-_Fractio_panis_-_Greek_chapel_-_2nd_-_4th_century.jpg",
      ),
      status: "draft",
    },
  },
  {
    id: "middle-ages",
    name: "The Middle Ages",
    years: "313 to about 1450",
    picture: {
      src: "/art/ideas/greek-and-the-nt/lindisfarne-mark.webp",
      alt: "A painted page: Mark sits writing in a book, with a winged lion, his symbol, above him blowing a trumpet.",
      title:
        "Saint Mark, from the Lindisfarne Gospels, about 710 to 721. British Library, Cotton MS Nero D IV, f. 93v",
      credit: "CC0, British Library, via Wikimedia Commons",
      sourceUrl: commons(
        "St._Mark_-_Lindisfarne_Gospels_(710-721),_f.93v_-_BL_Cotton_MS_Nero_D_IV.jpg",
      ),
      focus: [0.5, 0.4],
      status: "draft",
    },
  },
  {
    id: "print-and-reformation",
    name: "Print and the Reformation",
    years: "from about 1450",
    picture: {
      src: "/art/ideas/romans/king-james-bible-1772-romans-10.webp",
      alt: "An open large Bible with a page of two columns of small type, notes in the side margins and the heading ROMANS across the top.",
      title:
        "The King James Bible, page with Romans 10:4 to 11:13, Oxford, 1772",
      credit: "Public domain, via Wikimedia Commons",
      sourceUrl: commons("King_James_Bible_1772_-_Romans_10_(2).jpg"),
      focus: [0.5, 0.3],
      status: "draft",
    },
  },
  {
    id: "modern-world",
    name: "The modern world",
    years: "to now",
    picture: {
      src: "/art/facts/king-march-on-washington.webp",
      alt: "A black and white photo of Martin Luther King Jr. in a dark suit and tie, standing in a crowd of marchers holding signs.",
      title:
        "Martin Luther King Jr. at the March on Washington, August 28, 1963. Photo by Rowland Scherman, National Archives",
      credit: "Public domain",
      sourceUrl: commons(
        "Civil_Rights_March_on_Washington,_D.C._(Dr._Martin_Luther_King,_Jr._and_Mathew_Ahmann_in_a_crowd.)_-_NARA_-_542015_-_Restoration.jpg",
      ),
      status: "draft",
    },
  },
];

/** The thing itself, beside Rob's line at the door. */
export const THE_THING: Picture = {
  src: "/art/beyond/gutenberg-bible.webp",
  alt: "An open Gutenberg Bible showing two columns of black printed text",
  title: "Gutenberg Bible, about 1455, New York Public Library",
  credit: "Photo: NYC Wanderer (Kevin Eng), CC BY-SA 2.0",
  sourceUrl: commons(
    "Gutenberg_Bible,_Lenox_Copy,_New_York_Public_Library,_2009._Pic_01.jpg",
  ),
  status: "draft",
};

export const HARBOUR: Picture = {
  src: "/art/beyond/after-acts/stabiae-harbour.webp",
  alt: "An ancient wall painting seen from above: ships with oars on green water, a long pier on arches, columns with statues, and crowded buildings on the shore.",
  title:
    "A harbor on the Bay of Naples, perhaps Puteoli, wall painting from Stabiae, 1st century",
  credit: "Public domain, via Wikimedia Commons",
  sourceUrl: commons("Wall_painting_from_Stabiae,_1st_century.jpg"),
  focus: [0.5, 0.5],
  status: "draft",
};

export type Question = {
  /** First and last year, for the line of years. */
  from: number;
  to: number;
  years: string;
  place: string;
  /** What somebody asked at the time. */
  asks: string;
  /** Who asked it, or who it was put to, and what came of it. */
  happened: string;
  /** How sure we are of what is told. */
  certainty: Certainty;
  /** The chapter’s notes the words rest on. */
  notes: string;
  sources: { title: string; url: string }[];
  /** The verse the people in it lived by, and how we know. */
  verse?: {
    ref: string;
    tie: string;
    /** Set when God speaks the whole verse. */
    who?: "god";
  };
  /** A short line before something hard. */
  hard?: string;
  picture?: Picture;
};

const art = (name: string) => `/art/beyond/after-acts/${name}.webp`;

export const QUESTIONS: Question[] = [
  {
    from: 60,
    to: 68,
    years: "about 60 to 68",
    place: "Rome",
    asks: "What is this sect?",
    happened:
      "The leaders of Rome’s Jews put it to Paul, a prisoner in a rented house. He talked from morning to evening, and they left divided.",
    certainty: "scripture",
    notes: "1.16",
    sources: [{ title: "Acts 28:16 to 31", url: "/bible/acts/28#bsb-v16" }],
    picture: {
      src: art("tacitus-page"),
      alt: "A page of brown Latin handwriting on pale parchment, with small notes in the margin.",
      title:
        "Tacitus, Annals 15.44, where he names the Christians, copied in the 1000s. Laurentian Library, Florence",
      credit: "Public domain, via Wikimedia Commons",
      sourceUrl: commons(
        "Florence,_Biblioteca_Medicea_Laurenziana_Ms_Codex_Laurentianus_Mediceus_68_II_fol._38r_Tacitus,_Annales,_xv_44.3%E2%80%938_Mention_of_Christians.jpg",
      ),
      focus: [0.5, 0.25],
      status: "draft",
    },
  },
  {
    from: 62,
    to: 96,
    years: "about 62 to 96",
    place: "Jerusalem and Yavneh",
    asks: "How can we be forgiven without the Temple?",
    happened:
      "Jewish tradition says Rabbi Joshua wept over the ruins, and Rabban Yohanan answered him from Hosea: “I desire lovingkindness and not sacrifice.”",
    certainty: "tradition",
    notes: "2.05",
    verse: {
      ref: "Hosea 6:6",
      who: "god",
      tie: "The verse Yohanan answered from",
    },
    sources: [
      {
        title: "Avot de-Rabbi Natan 4",
        url: "https://www.sefaria.org/Avot_DeRabbi_Natan.4",
      },
    ],
    picture: {
      src: art("titus-lampstand"),
      alt: "A worn stone carving on the inner wall of a great arch: a crowd of men carry a seven-branched lampstand on their shoulders.",
      title: "The Temple’s lampstand carried off, Arch of Titus, Rome",
      credit: "Photo: SRP1998, CC BY 4.0, cropped, via Wikimedia Commons",
      sourceUrl: commons(
        "Rome_-_Arch_of_Titus,_Spoils_of_Jerusalem_relief.jpg",
      ),
      focus: [0.5, 0.5],
      status: "draft",
    },
  },
  {
    from: 96,
    to: 117,
    years: "about 96 to 117",
    place: "Bithynia, by the Black Sea",
    asks: "Is the name a crime?",
    happened:
      "Pliny, the governor, wrote to ask the emperor if being a Christian was enough to punish. Don’t hunt for them, Trajan answered, but punish those who are proved to be and won’t give it up.",
    certainty: "consensus",
    notes: "3.01, 3.04, 3.05",
    verse: {
      ref: "1 Peter 4:16",
      tie: "From a letter sent to believers in Bithynia, among other places",
    },
    sources: [
      {
        title: "Pliny, Letters 10.96 and 10.97",
        url: "http://www.attalus.org/old/pliny10b.html",
      },
    ],
    picture: {
      src: art("pliny-stone"),
      alt: "A square of pale marble set in a brick wall, cut with Latin capitals beginning Plinius.",
      title:
        "Part of an inscription that names Pliny, Basilica of Sant’Ambrogio, Milan",
      credit:
        "Photo: Giovanni Dall’Orto, CC BY-SA 2.5 IT, via Wikimedia Commons",
      sourceUrl: commons(
        "0012_-_Milano_-_Sant%27Ambrogio_-_Atrio_-_Frammento_lapide_C._Plinio_-_Foto_Giovanni_Dall%27Orto_25-Apr-2007.jpg",
      ),
      status: "draft",
    },
  },
  {
    from: 135,
    to: 165,
    years: "about 135 to 165",
    place: "Rome",
    asks: "Is the God of the Old Testament the Father of Jesus?",
    happened:
      "Marcion said no, and cut the Scriptures down. Justin and the churches around him said yes, and read the prophets aloud on Sundays.",
    certainty: "consensus",
    notes: "4.01, 4.04",
    sources: [
      {
        title: "Justin, First Apology 26 and 67",
        url: "https://www.newadvent.org/fathers/0126.htm",
      },
      {
        title: "Irenaeus, Against Heresies 1.27",
        url: "https://www.newadvent.org/fathers/0103127.htm",
      },
    ],
  },
  {
    from: 155,
    to: 180,
    years: "about 155 to 180",
    place: "Smyrna and Lyons",
    asks: "Is dying like this courage, or stubbornness?",
    happened:
      "The Meditations of the emperor Marcus Aurelius call it “mere obstinacy”. The Christians of Lyons wrote that in Blandina, an enslaved woman, God showed what people look down on is glorious to God.",
    certainty: "consensus",
    notes: "5.04, 5.07",
    hard: "People are put to death for their faith here.",
    verse: {
      ref: "1 Corinthians 1:27",
      tie: "The letter about Blandina echoes this",
    },
    sources: [
      {
        title: "Eusebius, Church History 5.1",
        url: "https://www.newadvent.org/fathers/250105.htm",
      },
      {
        title: "Marcus Aurelius, Meditations 11.3",
        url: "http://classics.mit.edu/Antoninus/meditations.11.eleven.html",
      },
    ],
    picture: {
      src: art("lyon-amphitheatre"),
      alt: "The low stone ring of a Roman arena with a red earth floor, in the middle of a modern city.",
      title: "The Amphitheatre of the Three Gauls, Lyon",
      credit: "Photo: Cqui, CC BY-SA 4.0, via Wikimedia Commons",
      sourceUrl: commons("Amphith%C3%A9%C3%A2tre_des_Trois_Gaules_Lyon.jpg"),
      focus: [0.5, 0.65],
      status: "draft",
    },
  },
  {
    from: 180,
    to: 210,
    years: "about 180 to 210",
    place: "Carthage",
    asks: "Can you call yourself anything else?",
    happened:
      "Perpetua, a mother of about twenty-two, pointed her father to a jug. It can’t be called anything but what it is, she said, and neither could she.",
    certainty: "consensus",
    notes: "6.03, 6.04",
    hard: "Perpetua is in prison, waiting to die.",
    sources: [
      {
        title: "The Passion of Perpetua and Felicity 1",
        url: "https://www.newadvent.org/fathers/0324.htm",
      },
    ],
    picture: {
      src: art("carthage-amphitheatre"),
      alt: "The grassy oval of a ruined arena, ringed by low stone walls and dark trees.",
      title: "The amphitheatre of Carthage, Tunisia",
      credit: "Photo: Pete, CC BY-SA 2.0, via Wikimedia Commons",
      sourceUrl: commons("Amphitheatre_of_Carthage.jpg"),
      status: "draft",
    },
  },
  {
    from: 200,
    to: 254,
    years: "about 200 to 254",
    place: "Alexandria and Caesarea",
    asks: "Is this a faith only for the uneducated?",
    happened:
      "Celsus, a critic, had said so. Origen, who learned Hebrew to read the Bible better, answered him in eight books.",
    certainty: "consensus",
    notes: "7.02, 7.03",
    sources: [
      {
        title: "Origen, Against Celsus 3.44",
        url: "https://www.newadvent.org/fathers/04163.htm",
      },
      {
        title: "Eusebius, Church History 6.16",
        url: "https://www.newadvent.org/fathers/250106.htm",
      },
    ],
    picture: {
      src: art("hexapla-leaf"),
      alt: "A worn brown page with two layers of handwriting, one over the other.",
      title:
        "A leaf from a copy of Origen’s Bible in columns, written over later. Cambridge University Library, T-S 12.182",
      credit: "Public domain, via Wikimedia Commons",
      sourceUrl: commons(
        "Cambridge,_University_Library_Taylor-Schechter_Collection_12.182.jpg",
      ),
      status: "draft",
    },
  },
  {
    from: 200,
    to: 256,
    years: "about 200 to 256",
    place: "Edessa and Dura-Europos",
    asks: "Do the stars decide what we do?",
    happened:
      "Bardaisan of Edessa said no: Christians live one way of life in every country, whatever the stars or the customs there.",
    certainty: "consensus",
    notes: "8.02, 8.05",
    sources: [
      {
        title: "Bardaisan, The Book of the Laws of Countries",
        url: "https://www.newadvent.org/fathers/0862.htm",
      },
    ],
    picture: {
      src: art("dura-women"),
      alt: "Part of an ancient wall painting on a deep red ground: a veiled woman in white holds a tall torch, with a star at the left.",
      title:
        "Women with torches, from the baptism room of the house church at Dura-Europos, between about 232 and 256. Yale University Art Gallery",
      credit: "Public domain, via Wikimedia Commons",
      sourceUrl: commons("Baptistery_wall_painting_Procession_of_women.jpg"),
      focus: [0.5, 0.4],
      status: "draft",
    },
  },
  {
    from: 249,
    to: 260,
    years: "about 249 to 260",
    place: "Carthage, Rome and Egypt",
    asks: "Can you come back after you gave in?",
    happened:
      "The emperor Decius made people sacrifice to the gods and get a paper to prove it. Cyprian said those who gave in could come back after penance. Novatian said no, and the church at Rome split.",
    certainty: "consensus",
    notes: "9.01, 9.03, 9.04",
    verse: {
      ref: "Matthew 6:24",
      tie: "Cyprian quoted this to those who had bought papers",
    },
    sources: [
      {
        title: "Eusebius, Church History 6.43",
        url: "https://www.newadvent.org/fathers/250106.htm",
      },
      {
        title: "Cyprian, On the Lapsed",
        url: "https://www.newadvent.org/fathers/050703.htm",
      },
    ],
  },
  {
    from: 260,
    to: 303,
    years: "about 260 to 303",
    place: "The whole empire",
    asks: "Now that it’s safe, what does following Jesus ask of you?",
    happened:
      "Athanasius tells of Antony, a young landowner in Egypt, who heard one verse read in church, “go, sell your possessions and give to the poor”, and gave his land away.",
    certainty: "consensus",
    notes: "10.04",
    verse: { ref: "Matthew 19:21", tie: "The verse Antony heard" },
    sources: [
      {
        title: "Athanasius, Life of Antony 2",
        url: "https://www.newadvent.org/fathers/2811.htm",
      },
      { title: "Matthew 19:21", url: "/bible/matt/19#bsb-v21" },
    ],
  },
  {
    from: 303,
    to: 311,
    years: "303 to 311",
    place: "Nicomedia and the east",
    asks: "Will you hand over the books?",
    happened:
      "An order went out to pull down the churches and burn the Scriptures. Later orders sent the clergy to prison, to be made to sacrifice.",
    certainty: "consensus",
    notes: "11.02",
    sources: [
      {
        title: "Eusebius, Church History 8.2",
        url: "https://www.newadvent.org/fathers/250108.htm",
      },
    ],
    hard: "Books are burned and people are killed here.",
    picture: {
      src: art("tetrarchs"),
      alt: "Four rulers carved in dark red stone, in two pairs, each pair embracing with a hand on a sword.",
      title:
        "The four emperors who ruled together, porphyry, St Mark’s Basilica, Venice",
      credit: "Photo: Nino Barbieri, public domain, via Wikimedia Commons",
      sourceUrl: commons("Venice_%E2%80%93_The_Tetrarchs_03.jpg"),
      focus: [0.5, 0.35],
      status: "draft",
    },
  },
  {
    from: 311,
    to: 313,
    years: "311 to 313",
    place: "Milan and Nicomedia",
    asks: "What do we do with the Christians?",
    happened:
      "Galerius, on his sickbed, let them be Christians again. Two years later Constantine and Licinius gave “the Christians and all others” the freedom to worship as they chose.",
    certainty: "consensus",
    notes: "12.01, 12.04, 12.06",
    verse: {
      ref: "Psalm 98:1",
      tie: "Eusebius opened his book on the peace with this psalm",
    },
    sources: [
      {
        title: "Lactantius, On the Deaths of the Persecutors 34 and 48",
        url: "https://www.newadvent.org/fathers/0705.htm",
      },
      {
        title: "Eusebius, Church History 10.1",
        url: "https://www.newadvent.org/fathers/250110.htm",
      },
    ],
    picture: {
      src: art("milvian-bridge"),
      alt: "A long carved stone panel crowded with soldiers, horses and men falling into a river.",
      title:
        "The battle at the Milvian Bridge, 312, carved on the Arch of Constantine, Rome",
      credit:
        "Photo: Dietmar Rabich, cropped by Colin Douglas Howell, CC BY-SA 4.0, via Wikimedia Commons",
      sourceUrl: commons(
        "Arch_of_Constantine,_Constantinian_frieze,_Battle_of_the_Milvian_Bridge.jpg",
      ),
      status: "draft",
    },
  },
];
