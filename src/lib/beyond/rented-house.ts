/**
 * The first room to walk about in (beyond-room-sample, round two): Paul's
 * rented house in Rome. What each exhibit says when it opens. Every fact rests
 * on a note in docs/plans/beyond-after-acts-notes.md, named in `notes`.
 * Nobody and nowhere is named without a few words on who or where they are.
 */
import type { BookArtImage, Source } from "@/lib/content/schema";

const commons = (file: string) =>
  `https://commons.wikimedia.org/wiki/File:${file}`;
const art = (name: string) => `/art/beyond/after-acts/${name}.webp`;
const accessed = "2027-01-01";

export const PICTURES = {
  relief: {
    src: art("praetorian-relief"),
    alt: "A marble carving of Roman soldiers standing close together in crested helmets, with oval shields. Behind them an eagle stands on a pole.",
    title:
      "Soldiers, probably of the emperor’s guard, Rome, usually dated to about AD\u00a051 to 52. The heads of the three in front are modern repairs. Louvre",
    credit: "Photo: Jamie Heath, CC BY-SA 2.0",
    sourceUrl: commons(
      "Relief_of_Soldiers_of_the_Praetorian_Guard_01_(51220287737).jpg",
    ),
    focus: [0.5, 0.45],
    status: "draft",
  },
  shackle: {
    src: art("roman-shackle"),
    alt: "A rusted iron ring, open at the top, with a long loop hooked through one end.",
    title:
      "An iron shackle from Roman Britain, found in Norfolk, AD\u00a043 to 410",
    credit:
      "Photo: Norfolk County Council, Erica Darch, Portable Antiquities Scheme, CC BY-SA 4.0",
    sourceUrl: commons("Roman_shackle_(FindID_517294).jpg"),
    status: "draft",
  },
  road: {
    src: art("appian-way"),
    alt: "A straight road of large, worn gray stones running between grass banks.",
    title: "The Appian Way outside Rome, its stones rutted by wheels",
    credit: "Photo: Nicholas Hartmann, CC BY-SA 4.0",
    sourceUrl: commons("Rome_Lazio_Via_Appia_Antica.jpg"),
    focus: [0.5, 0.6],
    status: "draft",
  },
  flats: {
    src: art("ostia-house"),
    alt: "The brick corner of a Roman apartment block: wide shop doorways at street level and the remains of a second floor above them.",
    title:
      "An apartment block at Ostia, Rome’s port, usually dated to about AD\u00a0150",
    credit: "Photo: Dennis G. Jarvis, CC BY-SA 2.0",
    sourceUrl: commons("Insula_in_Ostia.jpg"),
    focus: [0.5, 0.5],
    status: "draft",
  },
  stone: {
    src: art("ammias-stone"),
    alt: "A broken slab of pale marble cut with four lines of Greek letters. A short fifth line begins with a few letters in another script. A seven-branched lampstand is scratched at the lower right.",
    title:
      "The gravestone of Ammias, from a Jewish cemetery in Rome, 200s or 300s. Capitoline Museums",
    credit: "Photo: Yair Haklai, CC BY-SA 4.0",
    sourceUrl: commons(
      "Epitaph_of_Ammias,_with_inscriptions_in_Greek_and_in_a_semitic_language_and_an_engraved_representation_of_the_menorah.jpg",
    ),
    focus: [0.5, 0.5],
    status: "draft",
  },
} satisfies Record<string, BookArtImage>;

const SOURCES = {
  lightfoot: {
    id: "lightfoot-philippians",
    title: "Saint Paul’s Epistle to the Philippians",
    author: "J. B. Lightfoot",
    year: 1868,
    url: "https://gospelstudies.org.uk/biblicalstudies/pdf/e-books/lightfoot_jb/philippians_lightfoot.pdf",
    accessed,
    type: "scholarly",
  },
  seneca: {
    id: "seneca-ep-5",
    title: "Moral Letters to Lucilius, letter 5",
    author: "Seneca, translated by R. M. Gummere",
    url: "https://en.wikisource.org/wiki/Moral_letters_to_Lucilius/Letter_5",
    accessed,
    type: "primary",
  },
  senecaNoise: {
    id: "seneca-ep-56",
    title: "Moral Letters to Lucilius, letter 56",
    author: "Seneca, translated by R. M. Gummere",
    url: "https://en.wikisource.org/wiki/Moral_letters_to_Lucilius/Letter_56",
    accessed,
    type: "primary",
  },
  water: {
    id: "frontinus-aq-2",
    title: "The Aqueducts of Rome, book 2",
    author: "Frontinus, translated by C. E. Bennett",
    url: "https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Frontinus/De_Aquis/Bennett/2*.html",
    accessed,
    type: "primary",
  },
  senecaDates: {
    id: "sep-seneca",
    title: "Seneca",
    author: "Stanford Encyclopedia of Philosophy",
    url: "https://plato.stanford.edu/entries/seneca/",
    accessed,
    type: "reference",
  },
  agrippa: {
    id: "josephus-ant-18",
    title: "Antiquities of the Jews 18.6.7",
    author: "Josephus, translated by William Whiston",
    url: "https://www.gutenberg.org/files/2848/2848-h/2848-h.htm",
    accessed,
    type: "primary",
  },
  relief: {
    id: "wikipedia-praetorians-relief",
    title: "Praetorians Relief",
    author: "Wikipedia",
    url: "https://en.wikipedia.org/wiki/Praetorians_Relief",
    accessed,
    type: "reference",
  },
  shackle: {
    id: "commons-shackle",
    title: "Roman shackle (FindID 517294)",
    author: "Norfolk County Council, on Wikimedia Commons",
    url: PICTURES.shackle.sourceUrl,
    accessed,
    type: "reference",
  },
  ammias: {
    id: "commons-ammias",
    title: "Epitaph of Ammias",
    author: "Yair Haklai, on Wikimedia Commons",
    url: PICTURES.stone.sourceUrl,
    accessed,
    type: "reference",
  },
  claudius: {
    id: "suetonius-claudius",
    title: "Life of Claudius 25",
    author: "Suetonius, translated by J. C. Rolfe",
    url: "https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Suetonius/12Caesars/Claudius*.html",
    accessed,
    type: "primary",
  },
  tacitus: {
    id: "tacitus-annals-15",
    title: "Annals 15.38 to 15.44",
    author: "Tacitus, translated by A. J. Church and W. J. Brodribb",
    url: "https://en.wikisource.org/wiki/The_Annals_(Tacitus)/Book_15",
    accessed,
    type: "primary",
  },
  juvenal: {
    id: "juvenal-3",
    title: "Satire 3",
    author: "Juvenal, translated by G. G. Ramsay",
    url: "https://www.tertullian.org/fathers/juvenal_satires_03.htm",
    accessed,
    type: "primary",
  },
  ostia: {
    id: "ostia-diana",
    title: "House of Diana",
    author: "Ostia-antica.org",
    url: "https://www.ostia-antica.org/regio1/3/3-3.htm",
    accessed,
    type: "reference",
  },
  philo: {
    id: "philo-embassy",
    title: "On the Embassy to Gaius 155 to 157",
    author: "Philo, translated by C. D. Yonge",
    url: "https://www.earlychristianwritings.com/yonge/book40.html",
    accessed,
    type: "primary",
  },
} satisfies Record<string, Source>;

export type Layer = {
  title: string;
  text: string[];
  picture?: BookArtImage;
};

export type Exhibit = {
  id: string;
  /** The plate on the wall, and the row in the list. */
  label: string;
  /** What it shows, under the label in the list. */
  hint: string;
  title: string;
  picture: BookArtImage;
  /** A person and their day, first. */
  day: string[];
  verse: string;
  /** Then the point. */
  point: string;
  /** What nobody knows, said out loud. */
  unknown: string;
  deeper: Layer[];
  sources: Source[];
  /** The numbers of the notes it rests on. */
  notes: string;
};

export const EXHIBITS: Exhibit[] = [
  {
    id: "chain",
    label: "The soldier and the chain",
    hint: "How a prisoner lived in a rented house",
    title: "A soldier on the other end",
    picture: PICTURES.relief,
    day: [
      "Paul can’t step outside his own front door. He is a Jewish teacher who has carried the news of Jesus from city to city for years. Now he is a prisoner, shipped from Judea, the land around Jerusalem, to be judged by the emperor. He has a house to live in, a chain on him, and a soldier for company.",
      "The chain probably joined the two of them. Seneca, a Roman writer who lived in the city in those same years, could mention it as something everyone had seen: “the same chain fastens the prisoner and the soldier who guards him”.",
      "What was a day like? Acts doesn’t say. The nearest we have is another prisoner in Rome, about 24 years earlier: Agrippa I, a grandson of Herod the Great and later a king. He was bound to a soldier too. A friend at court got him guards “of a gentle nature” and leave to bathe every day. His friends brought the food he liked. They also brought clothes, pretending to sell them, and laid them under him at night.",
      "He was a prince with friends near the emperor, so his prison was softer than most. But he and Paul had one thing in common: people were allowed in.",
    ],
    verse: "Acts 28:30-31",
    point:
      "Paul couldn’t go out to people, so for two years they came to him. The book of Acts ends here, with the door open and the prisoner still talking.",
    unknown:
      "Nobody knows where the house stood, how big it was, or how the two years ended.",
    deeper: [
      {
        title: "Who was the soldier?",
        text: [
          "Acts says only “a soldier”. The men in the carving are probably from the emperor’s own guard. It was made in Rome, and is now usually dated to about eight years before Paul came. It used to be dated to the early 100s.",
          "In his letter to the Christians of Philippi, a city in northern Greece, Paul says his chains are known “throughout the whole palace guard” (Philippians 1:13). If he wrote it from this house, his guards were men like these. J. B. Lightfoot, an English scholar of the 1800s, thought so, and pictured them taking turns on the chain. Others think Paul wrote it from another prison, in another city.",
        ],
      },
      {
        title: "What was a shackle like?",
        picture: PICTURES.shackle,
        text: [
          "This one comes from Roman Britain. Nobody knows who wore it. Paul’s own chain hasn’t been found, and Acts doesn’t describe it.",
        ],
      },
      {
        title: "Who paid the rent?",
        text: [
          "Acts doesn’t say. Many Bibles say Paul lived in his own rented house. Others read the same words as “at his own expense” (Acts 28:30). Neither says where the money came from. Friends may have helped. The same letter thanks the Christians of Philippi for gifts they sent by a man called Epaphroditus (Philippians 4:18), though we can’t be certain the gifts came to this house.",
        ],
      },
    ],
    sources: [
      SOURCES.seneca,
      SOURCES.senecaDates,
      SOURCES.agrippa,
      SOURCES.lightfoot,
      SOURCES.relief,
      SOURCES.shackle,
    ],
    notes: "1.01, 1.03, 1.15a, 1.51 to 1.56",
  },
  {
    id: "door",
    label: "The door, and who came",
    hint: "Two tentmakers, a hard worker, and somebody’s mother",
    title: "The people at the door",
    picture: PICTURES.road,
    day: [
      "Prisca and Aquila sew for a living. They are husband and wife, and they make tents, out of heavy cloth or perhaps leather. Aquila is a Jew from Pontus, on the Black Sea coast of what is now Turkey. Years ago the emperor Claudius ordered the Jews out of Rome, and the couple had to go. They settled in Corinth, a city in Greece, and Paul moved in and worked beside them, because tentmaking was his trade too.",
      "Later Paul’s letter to the Christians of Rome greets them there, and greets “the church that meets at their house”. That is what a church was: people in somebody’s home.",
      "The same letter greets Mary, a Christian in Rome, “who has worked very hard for you”. Those few words are all we have of her life. It greets a man named Rufus, and his mother. We don’t know her name. We know that at some time, somewhere, she had looked after Paul as if he were her son.",
      "When Paul landed in Italy, Christians from Rome went out along the Appian Way, the great road to the south, to meet him. Some of them went about 40 miles.",
    ],
    verse: "Romans 16:13",
    point:
      "Some of the first Christians we can name in Rome aren’t famous for anything. They are remembered for what they did: sewed, opened their home, worked hard, mothered a friend.",
    unknown:
      "Acts says Paul welcomed everyone who came, but it names no one. The names here are from his letter, written a few years before. We can’t say which of them were still in the city, or came through this door.",
    deeper: [
      {
        title: "What was a home in Rome like?",
        picture: PICTURES.flats,
        text: [
          "Much of the city lived stacked up. The Roman historian Tacitus describes “narrow winding passages” and “blocks of tenements”. The block in the picture is newer than Paul, from about AD\u00a0150, with shops below and rooms above.",
          "Juvenal, a Roman poet writing about fifty years after Paul, complains for the people at the top, with “nothing to shelter him from the rain but the tiles”. He wrote to make people laugh, so he may be laying it on.",
        ],
      },
      {
        title: "What did a day there sound like?",
        text: [
          "Seneca, a writer who lived in Rome while Paul was there, once rented rooms over a public bath. He doesn’t say in which town. He could hear men grunting as they lifted weights, the slap of a masseur’s hand, somebody singing in the water, and in between “the cake-seller with his varied cries, the sausageman, the confectioner”.",
          "Water was part of the day too. Few homes were likely to have their own, so most people probably carried it in from a basin in the street. About forty years after Paul, the man in charge of Rome’s water counted 591 of them.",
        ],
      },
      {
        title: "Was Rufus’s mother at the cross?",
        text: [
          "Maybe her family was. Mark’s Gospel says the man made to carry the cross of Jesus was Simon of Cyrene, a city in North Africa, “the father of Alexander and Rufus” (Mark 15:21). Mark names the sons as if his readers knew them.",
          "J. B. Lightfoot, an English scholar of the 1800s, thought there was “fair ground” for saying it is the same Rufus. That would make this woman the wife of the man who carried the cross. But Lightfoot also called Rufus “a very ordinary name”, so it may be another man.",
        ],
      },
      {
        title: "Were they free people or slaves?",
        text: [
          "Probably some of each. Paul’s greetings name 24 people. J. B. Lightfoot, an English scholar of the 1800s, found many of the same names on the graves of the emperor’s slaves and freed slaves in Rome. The same name isn’t the same person, as he said himself.",
          "Some scholars have thought the list was first sent to a different church. We follow the letter as it stands, which is to Rome.",
        ],
      },
    ],
    sources: [
      SOURCES.claudius,
      SOURCES.lightfoot,
      SOURCES.tacitus,
      SOURCES.juvenal,
      SOURCES.senecaNoise,
      SOURCES.water,
      SOURCES.ostia,
    ],
    notes: "1.02, 1.06, 1.08, 1.10 to 1.14, 1.57 to 1.61, 1.64, 1.65",
  },
  {
    id: "question",
    label: "The guests with a question",
    hint: "The leaders of Rome’s Jews want to hear about this sect",
    title: "What is this sect?",
    picture: PICTURES.stone,
    day: [
      "Three days after Paul arrives, the leaders of Rome’s Jews come to see him. He can’t go to them, so he has asked them here. Acts doesn’t give their names.",
      "Most of their people probably lived across the Tiber, the river that runs through Rome. That is where Philo, a Jewish writer from Alexandria in Egypt, places them two generations before. Many had been dragged to Rome as prisoners of war and later freed. They had their own synagogues, met every Sabbath, and sent money home to the Temple in Jerusalem. Within living memory the emperor Claudius had ordered Jews out of the city.",
      "Nobody in Judea, the land around Jerusalem, has written to us about you, they say, and nobody from there has told us anything bad. But people everywhere speak against this sect. We would like to hear about it from you.",
      "They come back on another day, and more come with them. Paul talks from morning to evening about Jesus, out of the Law of Moses and the Prophets. When they leave, some are convinced. Others aren’t.",
    ],
    verse: "Acts 28:22",
    point:
      "Everyone in this argument is Jewish: Paul, his guests, and the Scriptures they argue from. Whether his “sect” belonged inside that family was the question, and that evening nobody settled it.",
    unknown:
      "We have only one side of this day, told by Luke, the writer of Acts. Nothing the guests wrote about it has survived.",
    deeper: [
      {
        title: "A name from that community",
        text: [
          "“Here lies Ammias, a Jew from Laodicea, who lived 85 years. Peace!” Laodicea was a city in what is now Turkey. The stone is from a Jewish cemetery in Rome, and at the lower right somebody cut a lampstand like the one in the Temple.",
          "Ammias lived long after Paul’s guests, in the 200s or 300s. The stone is here because it gives one person from Rome’s Jewish community a name, a home town and an age.",
        ],
      },
      {
        title: "How did the day end?",
        text: [
          "With hard words. As they leave, Paul quotes the prophet Isaiah, who told his own people they would hear and never understand (Isaiah 6:9-10). Then he says the news has been sent to the Gentiles, the people who aren’t Jews, and that they will listen (Acts 28:25-28).",
          "Isaiah was a Jew speaking to Jews, and so was Paul.",
        ],
      },
      {
        title: "What did Romans call it?",
        text: [
          "Tacitus, a Roman historian writing some fifty years later, called the faith “a most mischievous superstition”. To the leaders in this room it was a sect, a group within their own people. Paul told them he wore his chain “because of the hope of Israel” (Acts 28:20).",
        ],
      },
    ],
    sources: [SOURCES.philo, SOURCES.claudius, SOURCES.tacitus, SOURCES.ammias],
    notes: "1.07, 1.08, 1.16, 1.17, 1.27, 1.62, 1.63",
  },
];
