import { bookArt } from "./book-art";
import type { BookArtImage, BookArtSlotKey } from "./content/schema";
import { SHOW_DRAFTS } from "./drafts";

/**
 * Each path's openly licensed picture (Rob, 2026-12-07): what its card shows
 * when the reader has AI art hidden, or when the path has no painted scene
 * yet. Mostly borrowed from the opened books' pictures; the Christmas
 * nativity is its own file under /art/paths/, which the AI art setting never
 * hides.
 */
const PATH_PLAIN: Record<string, [string, BookArtSlotKey] | BookArtImage> = {
  "whole-story": ["genesis", "hero"], // Cole, The Garden of Eden
  "the-exodus": ["exodus", "author"], // Champaigne, Moses with the Ten Commandments
  "jesus-in-the-old-testament": ["mark", "hero"], // Duccio, the Marys at the tomb
  "how-we-got-the-bible": ["ruth", "date"], // Gottlieb, Torah Scribe
  christmas: {
    src: "/art/paths/christmas.webp",
    alt: "Shepherds crowd round Mary and Joseph as the newborn Jesus lies glowing in the manger.",
    title: "Gerard van Honthorst, Adoration of the Shepherds, 1622",
    credit:
      "Pomeranian State Museum, Greifswald. Public domain, via Wikimedia Commons",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Gerard_van_Honthorst_-_Adoration_of_the_Shepherds_(1622).jpg",
    focus: [0.55, 0.5],
    status: "draft",
  },
  // The paths added since (path-card-paintings, 2026-12-18): a book's
  // picture where one fits, else a stop's own painting or a new file.
  abraham: ["hebrews", "hero"], // La Hyre, Abraham and Melchizedek
  bethel: {
    src: "/art/paths/bethel-path.webp",
    alt: "Jacob lies asleep on the bare ground under a broken tree, his head on his hand, as a shaft of golden light breaks through the clouds above him.",
    title: "Jusepe de Ribera, Jacob's Dream, 1639",
    credit: "Museo del Prado, Madrid. Public domain, via Wikimedia Commons",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:El_sue%C3%B1o_de_Jacob,_by_Jos%C3%A9_de_Ribera,_from_Prado_in_Google_Earth.jpg",
    focus: [0.6, 0.5],
    status: "draft",
  },
  "easter-week": {
    src: "/art/paths/the-stone-rolled-away.webp",
    alt: "At dawn Peter and John run side by side toward the tomb, John in white with hands clasped and the grey-bearded Peter in dark robes.",
    title:
      "Eugène Burnand, The Disciples Peter and John Running to the Tomb on the Morning of the Resurrection, 1898",
    credit: "Musée d'Orsay, Paris. Public domain",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Disciples_running_by_EB.jpg",
    focus: [0.45, 0.35],
    status: "draft",
  },
  babylon: ["daniel", "setting"], // A lion from Babylon's Processional Way
  jesus: ["matthew", "hero"], // Lorrain, The Sermon on the Mount
  paul: ["2-timothy", "hero"], // Rembrandt, Saint Paul in Prison
  david: ["psalms", "hero"], // Ter Brugghen, King David Playing the Harp
  ruth: ["ruth", "setting"], // Schnorr von Carolsfeld, Ruth in Boaz's Field
  "the-temple": ["mark", "date"], // Arch of Titus, the temple's lampstand carried off
  "the-tablets": {
    src: "/art/ideas/ancient-israel/moses-rembrandt.webp",
    alt: "An old man with a white beard lifts two stone tablets written in Hebrew above his head.",
    title: "Rembrandt, Moses with the Ten Commandments, 1659",
    credit: "Gemäldegalerie, Berlin. Public domain, via Wikimedia Commons",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Rembrandt_-_Moses_with_the_Ten_Commandments_-_Google_Art_Project.jpg",
    focus: [0.5, 0.08],
    status: "draft",
  },
  moses: ["deuteronomy", "hero"], // West, Moses Shown the Promised Land
  "the-bronze-serpent": ["numbers", "hero"], // Van Dyck, The Brazen Serpent
  egypt: {
    src: "/art/paths/egypt-path.webp",
    alt: "Pale temples and palm trees on an island in the wide Nile, with ruins and a few small figures on the near bank.",
    title: "David Roberts, View of the Island of Philae, 1838",
    credit: "Public domain, via Wikimedia Commons",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:David_Roberts_Temple_Island_Philae.jpg",
    focus: [0.5, 0.5],
    status: "draft",
  },
  mary: {
    src: "/art/paths/mary-path.webp",
    alt: "Mary in a blue veil sits at a reading desk with an open book, one hand lifted toward someone we can't see, against a dark background.",
    title: "Antonello da Messina, Virgin Annunciate, about 1475",
    credit:
      "Galleria Regionale della Sicilia, Palermo. Public domain, via Wikimedia Commons",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Virgin_Annunciate_(by_Antonello_da_Messina)_-_Galleria_Regionale_della_Sicilia,_Palermo.jpg",
    focus: [0.5, 0.35],
    status: "draft",
  },
  "the-cross": {
    src: "/art/paths/the-cross-path.webp",
    alt: "Christ in a red robe and blue cloak, wearing a crown of thorns, holds a heavy wooden cross and looks up.",
    title: "El Greco, Christ Carrying the Cross, about 1577 to 1587",
    credit: "Metropolitan Museum of Art, New York. CC0, via Wikimedia Commons",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Christ_Carrying_the_Cross_MET_DT714.jpg",
    focus: [0.5, 0.15],
    status: "draft",
  },
  elijah: ["2-kings", "hero"], // Angeli, Elijah taken up in a chariot of fire
  jerusalem: ["zechariah", "setting"], // Lear, Jerusalem from the Mount of Olives
  joseph: {
    src: "/art/paths/joseph-path.webp",
    alt: "Joseph, in a red robe and a feathered turban, embraces his young brother Benjamin while the older brothers kneel and stare around them.",
    title: "Gerbrand van den Eeckhout, Joseph and His Brothers, 1657",
    credit: "Skokloster Castle, Sweden. Public domain",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Gerbrand_van_den_Eeckhout_-_Josef_and_his_brothers_-_Google_Art_Project.jpg",
    focus: [0.5, 0.3],
    status: "draft",
  },
  "line-of-david": ["1-chronicles", "hero"], // Honthorst, King David Playing the Harp
  "pauls-journeys": ["1-timothy", "hero"], // Le Sueur, Saint Paul Preaching at Ephesus
  peter: ["1-peter", "hero"], // El Greco, Saint Peter in Tears
  "the-ark": ["2-samuel", "hero"], // The Ark Brought to Jerusalem
  "the-jordan": ["joshua", "hero"], // West, Joshua Passing the River Jordan
  "the-parables": ["luke", "hero"], // Murillo, The Return of the Prodigal Son
  "women-of-the-bible": ["esther", "hero"], // Gentileschi, Esther before Ahasuerus
};

export function pathPlain(id: string): BookArtImage | undefined {
  const at = PATH_PLAIN[id];
  if (!at) return undefined;
  if (Array.isArray(at)) return bookArt(...at)?.image;
  return at.status === "approved" || SHOW_DRAFTS ? at : undefined;
}
