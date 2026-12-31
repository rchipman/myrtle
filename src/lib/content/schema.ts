/**
 * Myrtle content schema — the knowledge graph's building blocks.
 *
 * Everything is written once and tagged; pages are views over the graph.
 * Evidence rules are enforced here (structural) and in scripts/validate (cross-file:
 * quotes match the Bible text, references exist, tags and source ids resolve).
 */
import { SHEET_TYPES } from "../one-sheet";
import { EVENT_TYPES } from "../event-types";
import { ERAS, type EraId } from "../story";
import { z } from "zod";
import { GENRES, PLACEHOLDER_KINDS } from "./enums";
import { SPEAKERS } from "../speech";
import {
  WEAVING_DYES,
  WEAVING_SIGNS,
  type WeavingDye,
  type WeavingSign,
} from "../weaving";

export { GENRES, PLACEHOLDER_KINDS };

export const Id = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "ids are kebab-case");

/** A human-readable scripture reference, e.g. "Ruth 1:16-17" or "Gen 12:1-3; 15:5". Parsed by src/lib/bible/reference.ts. */
export const Ref = z.string().min(3);

export const Status = z.enum(["draft", "approved"]);
export type Status = z.infer<typeof Status>;

// ---------- Evidence ----------

export const CERTAINTY_LEVELS = [
  "scripture",
  "consensus",
  "debated",
  "tradition",
  "speculative",
] as const;
export const Certainty = z.enum(CERTAINTY_LEVELS);
export type Certainty = z.infer<typeof Certainty>;

export const SourceType = z.enum([
  "primary",
  "scholarly",
  "museum",
  "reference",
]);
export const Source = z.object({
  id: Id,
  title: z.string().min(2),
  author: z.string().min(2), // person or organisation
  year: z
    .union([z.number().int(), z.string().regex(/^\d{4}(–\d{4})?$/)])
    .optional(),
  publisher: z.string().optional(),
  url: z.url(),
  accessed: z.iso.date(),
  type: SourceType,
  license: z.string().optional(),
  /** How a quote from it is credited under the words: "tr. William Whiston". */
  edition: z.string().optional(),
});
export type Source = z.infer<typeof Source>;

export const Position = z.object({
  label: z.string().min(2), // e.g. "Early date (15th c. BC)"
  text: z.string().min(10),
  sources: z.array(Id).default([]),
});

/**
 * A factual statement with its certainty. Scripture claims cite passages;
 * every other level cites at least one source; debated claims list ≥ 2 positions.
 */
export const Claim = z
  .object({
    text: z.string().min(5),
    certainty: Certainty,
    refs: z.array(Ref).default([]),
    sources: z.array(Id).default([]),
    positions: z.array(Position).default([]),
    /**
     * The one-sheet section this fact belongs to (src/lib/one-sheet.ts), or
     * on a path session the field of the session it backs ("recap", "seeIt",
     * "reflect").
     */
    section: z.string().optional(),
  })
  .superRefine((c, ctx) => {
    if (c.certainty === "scripture" && c.refs.length === 0)
      ctx.addIssue({
        code: "custom",
        message: "a 'scripture' claim must cite at least one passage (refs)",
      });
    if (c.certainty !== "scripture" && c.sources.length === 0)
      ctx.addIssue({
        code: "custom",
        message: `a '${c.certainty}' claim must cite at least one source`,
      });
    if (c.certainty === "debated" && c.positions.length < 2)
      ctx.addIssue({
        code: "custom",
        message: "a 'debated' claim must list at least two positions",
      });
  });
export type Claim = z.infer<typeof Claim>;

/** Years are integers: negative = BC, positive = AD (there is no year 0). */
export const TimeRange = z
  .object({
    from: z.number().int(),
    to: z.number().int(),
    certainty: Certainty,
    sources: z.array(Id).default([]),
    note: z.string().optional(),
  })
  .refine((t) => t.from <= t.to, "time.from must be ≤ time.to")
  .refine(
    (t) => t.from !== 0 && t.to !== 0,
    "there is no year 0 (use -1 for 1 BC, 1 for AD 1)",
  );

/** Knowledge-graph tags carried by every content item. */
export const Tags = z.object({
  passages: z.array(Ref).default([]),
  people: z.array(Id).default([]),
  places: z.array(Id).default([]),
  objects: z.array(Id).default([]),
  themes: z.array(Id).default([]),
  time: TimeRange.optional(),
});
export type Tags = z.infer<typeof Tags>;

// ---------- Scripture ----------

export const Translation = z.enum(["BSB", "KJV"]);
export type Translation = z.infer<typeof Translation>;

/**
 * Words spoken by God (or Jesus) inside a quote, shown in the speech colour.
 * `text` is an exact excerpt of the quote's text: the words inside the speech
 * marks, not the "God said" frame. Jesus' words come from the BSB's own markup
 * (src/lib/speech.ts), so authored spans are mostly God's.
 */
export const SpeechSpan = z.object({
  who: z.enum(SPEAKERS),
  text: z.string().min(1),
});

/** Verbatim quote; checked against data/bible/<translation> by the validator. 1–3 verses. */
export const Quote = z.object({
  ref: Ref,
  translation: Translation.default("BSB"),
  text: z.string().min(3),
  speech: z.array(SpeechSpan).optional(),
});
export type Quote = z.infer<typeof Quote>;

// ---------- Entities ----------

export const EntityKind = z.enum(["person", "place", "object", "theme"]);
export type EntityKind = z.infer<typeof EntityKind>;

/** How to say a name: a respelling to read ("AY-bruh-ham") and, when the
 * browser's voice needs help, a spelling for it to speak ("Ay-bruh-ham"). */
export const Say = z.object({
  respell: z.string().min(1),
  speak: z.string().min(1).optional(),
  /**
   * The narrator saying it: a span of Bob Souer's public-domain BSB reading
   * (milliseconds), filled in when the site loads from data/names/clips.json
   * (scripts/audio/name-clips.ts), never written in content.
   */
  heard: z
    .object({
      // a URL (the narrator) or a /path (a voiced name, data/names/voiced.json)
      src: z.string().min(1),
      start: z.number().int().nonnegative(),
      end: z.number().int().positive(),
      ref: z.string(),
    })
    .optional(),
});
export type Say = z.infer<typeof Say>;

/** The name in the language the Bible first gives it, with a transliteration
 * and, where it is well known, what it means. */
export const OriginalName = z.object({
  lang: z.enum(["hebrew", "aramaic", "greek"]),
  text: z.string().min(1),
  translit: z.string().min(1),
  meaning: z.string().min(1).optional(),
});
export type OriginalName = z.infer<typeof OriginalName>;

export type PlaceholderKind = (typeof PLACEHOLDER_KINDS)[number];

const entityBase = {
  id: Id,
  name: z.string().min(1),
  say: Say.optional(),
  original: OriginalName.optional(),
  aliases: z.array(z.string()).default([]),
  summary: z.string().min(10).max(220), // the one line shown in tooltips
  portrait: Id.optional(), // id in content/art/portraits.json
  /** Which stand-in medallion to show while there is no portrait. */
  placeholder: z.enum(PLACEHOLDER_KINDS).optional(),
  /**
   * The one take of that stand-in to wear (a portrait id, such as
   * "placeholder-man-b"), chosen by eye (Rob, 2026-12-12). npm run
   * art:stand-ins keeps it and spreads everyone else around it.
   */
  standInTake: Id.optional(),
  claims: z.array(Claim).default([]),
  /**
   * When the scholarly rigor pass last read this entry against its sources
   * and fixed what was wrong or overstated (YYYY-MM-DD; docs/plans/mvp.md
   * row 16).
   */
  checked: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  tags: Tags.default(Tags.parse({})),
  status: Status,
  /**
   * Its one sheet (docs/plans/one-sheets.md): which outline it is written to,
   * when not its kind's own, and the prose for each section, a paragraph per
   * string. Sourced facts join a section by their claim's `section`.
   */
  sheet: z
    .object({
      type: z.enum(SHEET_TYPES).optional(),
      sections: z.record(z.string(), z.array(z.string().min(1))).default({}),
      /** A short line per hover section for the hover card: a phrase that fits one line (36 characters). */
      hover: z.record(z.string(), z.string().min(3).max(36)).default({}),
      /**
       * What it was in each era of the story, a phrase per era ("Walled
       * Canaanite town of about 1,000"); the reader's hover card shows the
       * line for the chapter's era. Places, peoples and powers.
       */
      eras: z
        .partialRecord(
          z.enum(ERAS.map((x) => x.id) as [EraId, ...EraId[]]),
          z.string().min(3).max(36),
        )
        .default({}),
      /**
       * Quick facts per section, two or three, shown as a row of numbers above
       * its prose for a reader who wants only the facts (Rob, 2026-12-08:
       * "stat callouts for each section"). Each names its source.
       */
      stats: z
        .record(
          z.string(),
          z
            .array(
              z.object({
                /** The figure, short: "2.5 km", "1913", "about 1,200". */
                value: z.string().trim().min(1).max(14),
                /** What it counts: "east of old Nablus". */
                label: z.string().trim().min(3).max(48),
                source: Id,
              }),
            )
            .min(1)
            .max(3),
        )
        .default({}),
      /**
       * A boxed aside per section, written to make the reader want to read on,
       * cited with [^source-id] like the prose.
       */
      callouts: z
        .record(
          z.string(),
          z.object({
            kind: z
              .enum(["did-you-know", "in-dispute", "look-closer"])
              .default("did-you-know"),
            text: z.string().trim().min(20).max(420),
          }),
        )
        .default({}),
      /** An openly licensed picture per section, set after its prose to break up the page. */
      figures: z
        .record(
          z.string(),
          z.lazy(() => BookArtImage),
        )
        .default({}),
    })
    .optional(),
};

export const Person = z.object({ ...entityBase, kind: z.literal("person") });
export const LocationConfidence = z.enum([
  "certain",
  "likely",
  "uncertain",
  "unknown",
]);
export const Place = z.object({
  ...entityBase,
  kind: z.literal("place"),
  /**
   * A kingdom or empire (sheet type power): the years it lasted, signed, BC
   * negative. A power with years and a location can show on the
   * "Elsewhere in the world" maps (Rob, 2026-12-12).
   */
  years: z.object({ from: z.number().int(), to: z.number().int() }).optional(),
  location: z
    .object({
      lat: z.number().min(-90).max(90),
      lon: z.number().min(-180).max(180),
      confidence: LocationConfidence,
      sources: z.array(Id).default([]),
    })
    .optional(),
});
export const ObjectEntity = z.object({
  ...entityBase,
  kind: z.literal("object"),
  objectKind: z.enum(["described", "found"]),
});
export const Theme = z.object({ ...entityBase, kind: z.literal("theme") });

export const Entity = z.discriminatedUnion("kind", [
  Person,
  Place,
  ObjectEntity,
  Theme,
]);
export type Entity = z.infer<typeof Entity>;
export type Person = z.infer<typeof Person>;
export type Place = z.infer<typeof Place>;
export type LocationConfidence = z.infer<typeof LocationConfidence>;

// ---------- Books, arcs, ideas, quizzes ----------

export const Book = z.object({
  id: Id, // e.g. "ruth"
  osis: z.string(), // e.g. "Ruth"
  title: z.string(),
  bigIdea: z.string().min(10).max(200),
  genre: z.enum(GENRES),
  context: z.object({
    author: Claim,
    audience: Claim.optional(),
    setting: Claim.optional(),
    date: Claim,
    /** The oldest surviving copies of the text: scrolls, papyri, codices. */
    manuscripts: Claim.optional(),
  }),
  storyPlace: z.string(), // where it fits in the grand story
  readingMinutes: z.number().int().positive(),
  arcs: z.array(
    z.object({
      id: Id,
      title: z.string(),
      range: Ref,
      summary: z.string().optional(),
      /** Story-ribbon era when it differs from the book's storyPlace
       * (Genesis moves from Creation to the Patriarchs). */
      era: z.string().optional(),
      /** A prophet's or writing's part that narrates events of its era, so
       * it joins the era's timeline beside the story books (era-timeline). */
      story: z.boolean().optional(),
      /** The year (BC negative) the part's events centre on, ordering an
       * era's timeline; every part on a dated era's timeline has one. */
      when: z.number().int().optional(),
    }),
  ),
  tags: Tags.default(Tags.parse({})),
  status: Status,
});
export type Book = z.infer<typeof Book>;

/** Longest quote (characters, whitespace collapsed) that fits on a collectible card face: "about 220". */
export const CARD_QUOTE_MAX = 225;

/**
 * The collectible card a reader earns by passing the idea's quiz: the title,
 * a plain summary, and one verbatim verse picked from `quotes`.
 */
export const IdeaCard = z.object({
  /** One or two plain sentences: the heart of the idea, not a teaser. */
  summary: z.string().min(60).max(200),
  /** Index into the idea's `quotes`; the verse shown on the card face. */
  quote: z.number().int().nonnegative().default(0),
  /** A medallion for a card whose idea names no one with a portrait (Psalm
   * 119, the sayings of the wise): an id in content/art/portraits.json and
   * its alt text. Used before the tagged people's portraits. */
  portrait: z.object({ id: Id, alt: z.string().min(3) }).optional(),
});
export type IdeaCard = z.infer<typeof IdeaCard>;

/** An idea's prose with its inline footnotes, kept by the loader. */
export const IdeaCites = z.object({
  body: z.array(z.string()),
  deeper: z.array(z.string()),
});
export type IdeaCites = z.infer<typeof IdeaCites>;

export const KeyIdea = z.object({
  id: Id,
  book: Id,
  arc: Id,
  order: z.number().int().nonnegative(),
  title: z.string().min(3).max(90),
  /** One plain sentence before the story: the passage it is and why it
   * matters. The page's first text and its meta description
   * (idea-opening-lines). */
  opening: z.string().min(40).max(160).optional(),
  /** The 2-minute version. */
  body: z.array(z.string().min(20)).min(1).max(5),
  /** One short BSB passage per `body` paragraph, in order, shown under it on
   * a Path session's cards (each summary reinforced by the text itself). */
  verses: z.array(Ref).max(5).optional(),
  /** A short heading for each `body` paragraph after the first (the first
   * card is headed by the idea's title): a Path session's cards. */
  heads: z.array(z.string().min(2).max(60)).max(4).optional(),
  /** "Go deeper" layer. */
  deeper: z.array(z.string().min(20)).default([]),
  /** A short title for each `deeper` paragraph, in order: its page in the
   * idea's deck and its place on the idea's page. All of them or none; until
   * an idea's are written they read "More to know" (idea-slide-titles). */
  deeperHeads: z.array(z.string().min(2).max(60)).optional(),
  quotes: z.array(Quote).min(1).max(3),
  whereToRead: z.array(Ref).min(1),
  claims: z.array(Claim).default([]),
  tags: Tags,
  /** Collectible card face. Optional for now; the validator warns when an approved idea lacks one. */
  card: IdeaCard.optional(),
  status: Status,
  /** Set by the loader, never in a file: `body` and `deeper` as written,
   * with their `[^source-id]` footnotes, when any paragraph has one. The
   * loader strips the footnotes from `body` and `deeper` themselves, so every
   * other reader of an idea sees plain prose (idea-inline-sources). */
  cited: IdeaCites.optional(),
});
export type KeyIdea = z.infer<typeof KeyIdea>;

const QuestionFields = z.object({
  id: Id,
  prompt: z.string().min(5),
  choices: z.array(z.string().min(1)).min(2).max(5),
  answer: z.number().int().nonnegative(),
  explanation: z.string().min(10),
  ref: Ref,
  /**
   * A key idea's question: the page of the idea that explains the answer,
   * counting its body then its deeper paragraphs from 1. A miss offers to
   * go back to it.
   */
  page: z.number().int().min(1).max(10).optional(),
});

const answerInRange = (q: { answer: number; choices: string[] }) =>
  q.answer < q.choices.length;

export const QuizQuestion = QuestionFields.refine(
  answerInRange,
  "answer index is out of range",
);

export const Quiz = z.object({
  id: Id,
  idea: Id.optional(),
  /**
   * A chapter quiz (content/books/<book>/chapters/<book>-chapter-<n>.json):
   * three questions on one chapter of the Bible text. Its questions also make
   * up the pool the book test draws from.
   */
  chapter: z.number().int().min(1).max(150).optional(),
  book: Id,
  /**
   * A chapter quiz only: the chapter in two plain sentences, shown below its
   * Bible text as "In short", and above the next chapter's as its refresher
   * (chapter-refresher). What happens, not what it means.
   */
  summary: z.string().min(80).max(300).optional(),
  questions: z.array(QuizQuestion).min(1),
  status: Status,
});
export type Quiz = z.infer<typeof Quiz>;

// ---------- Quotes from outside the Bible ----------

/**
 * Words quoted from outside the Bible, each kind with its own icon on the
 * quote's rule (QUOTE_ICONS), so Scripture's open book is never borrowed:
 * a named writer's work, a creed or council, a hymn or poem, or a record
 * (an inscription, chronicle or scribe's note). Public-domain texts and
 * translations only: `source` names an entry in content/sources whose
 * license says so (the validator checks).
 */
export const WorkQuote = z.object({
  kind: z.enum(["person", "writing", "creed", "hymn", "record"]),
  text: z.string().min(3),
  /** Who said or wrote it, as shown: "Augustine", "Bede". */
  who: z.string().min(2),
  /** The work: "Confessions", "Festal Letter 39". */
  work: z.string().min(2),
  /** Where in the work: "1.1", "chapter 24". */
  at: z.string().optional(),
  /** The public-domain edition or translation quoted (content/sources). */
  source: Id,
  /** The person (content/people): needed for a person's quote; their
   * portrait shows as a medallion on the rule. */
  person: Id.optional(),
});
export type WorkQuote = z.infer<typeof WorkQuote>;

/** Any quote: a Bible verse (Quote) or words from another writing (WorkQuote). */
export const AnyQuote = z.union([WorkQuote, Quote]);
export type AnyQuote = z.infer<typeof AnyQuote>;

export const isWorkQuote = (q: AnyQuote): q is WorkQuote => "kind" in q;

// ---------- Beyond ----------

/**
 * A Beyond era (content/beyond/<id>/era.json): the home for key ideas that
 * aren't about one book of the Bible (how the Bible came to us, the early
 * church, later history). Eras are history's, not one path's, so any path
 * can use their ideas (Rob, 2026-12-06).
 */
export const BeyondEra = z.object({
  id: Id,
  title: z.string().min(3).max(60),
  /** The years it covers, as shown: "c. 1400–400 BC". */
  span: z.string().min(3),
  summary: z.string().min(20).max(400),
  /** Place among the eras, earliest first. */
  order: z.number().int().nonnegative(),
  /** Story-ribbon era it sits nearest (src/lib/story.ts). */
  story: z.string(),
  status: Status,
});
export type BeyondEra = z.infer<typeof BeyondEra>;

/**
 * A key idea in Beyond: shaped like a book's (body, headings, a verse or
 * quote per card, a card and a quiz) but filed by era, and its quotes may come
 * from outside the Bible.
 */
export const BeyondIdea = z.object({
  id: Id,
  era: Id,
  order: z.number().int().nonnegative(),
  title: z.string().min(3).max(90),
  body: z.array(z.string().min(20)).min(1).max(5),
  /** A short heading for each `body` paragraph after the first. */
  heads: z.array(z.string().min(2).max(60)).max(4).optional(),
  deeper: z.array(z.string().min(20)).default([]),
  quotes: z.array(AnyQuote).min(1).max(3),
  claims: z.array(Claim).default([]),
  tags: Tags,
  card: IdeaCard.optional(),
  status: Status,
  /** As a book idea's: set by the loader, never in a file. */
  cited: IdeaCites.optional(),
});
export type BeyondIdea = z.infer<typeof BeyondIdea>;

/** A Beyond question: like a book's, but it may point at no Bible passage. */
export const BeyondQuestion = QuestionFields.extend({
  ref: Ref.optional(),
}).refine(answerInRange, "answer index is out of range");

/** A Beyond idea's quiz (content/beyond/<era>/quizzes/<id>.json). */
export const BeyondQuiz = z.object({
  id: Id,
  era: Id,
  idea: Id,
  questions: z.array(BeyondQuestion).min(1),
  status: Status,
});
export type BeyondQuiz = z.infer<typeof BeyondQuiz>;

// ---------- Art ----------

/**
 * The image model that made a generated picture (Rob, 2026-12-09: the
 * Generated art page groups by it): pro is Nano Banana Pro
 * (gemini-3-pro-image-preview), finished paintings; flash is Gemini Flash
 * (gemini-3.1-flash-image-preview), unfinished faceless sketches.
 */
export const ImageModel = z.enum(["pro", "flash"]);
export type ImageModel = z.infer<typeof ImageModel>;

export const PortraitAsset = z.object({
  id: Id,
  entity: z.string().regex(/^(person|place|object|theme):[a-z0-9-]+$/),
  kind: EntityKind,
  /**
   * The stand-in medallion that replaces this painting when the reader keeps
   * only the AI sketches (its entity's `placeholder`; Rob, 2026-12-07).
   */
  standIn: z.enum(PLACEHOLDER_KINDS).optional(),
  /**
   * This painting's own sketch (a portrait id), shown in its place instead
   * of the generic stand-in when the reader keeps only the AI sketches, so
   * Paul is drawn as Paul (Rob, 2026-12-09).
   */
  sketch: Id.optional(),
  /**
   * The same sitter speaking (a portrait id): one hand raised, a slight
   * lean. The medallion cross-fades to it while they speak in Watch mode
   * and the read-along (Rob, 2026-12-12: "Go ahead with ... the speakers").
   */
  speaking: Id.optional(),
  /** A speaking pose (another portrait's `speaking`), never shown alone. */
  pose: z.literal(true).optional(),
  source: z.string(),
  accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  accentName: z.string(),
  /** The subject's centre (x, y): the nose for a person, else the middle. */
  focus: z.tuple([z.number().min(0).max(1), z.number().min(0).max(1)]),
  /** Widens the bust and face crops for a subject drawn larger (default 1). */
  scale: z.number().min(0.5).max(2.4).optional(),
  /** The image model that made it. */
  model: ImageModel,
  review: z.enum(["pending", "approved", "rejected"]),
  /** A stand-in medallion, not anyone's portrait (see PLACEHOLDER_KINDS). */
  placeholder: z.boolean().optional(),
  /**
   * A real face (Rob, 2026-12-09): the sketch was drawn from a likeness made
   * in the person's lifetime, or a close copy. The caption says which, as
   * "Face after ..."; url is the source's Commons page, author its photographer,
   * licence its licence (docs/plans/likenesses.md). A sketch after a BY-SA
   * photo is shared under that licence too (r2-art-credits).
   */
  likeness: z
    .object({
      /** Shown on the generated art page while the person has no sheet. */
      name: z.string().min(2),
      caption: z.string().min(10),
      url: z.string().url(),
      /** The photographer, from the Commons page; CC BY and BY-SA need it. */
      author: z.string().min(2).optional(),
      licence: z.string().min(3),
    })
    .refine((l) => !/CC BY/.test(l.licence) || l.author, {
      message: "a CC BY or BY-SA likeness names its photographer (author)",
    })
    .optional(),
  /**
   * A finished Pro painting taken off the site (Rob, 2026-12-09: one sketch
   * style; "take out the high fidelity hero images and medallions"). Kept
   * for the record; its image files are gone. Its id still works and gives its `sketch`, or
   * its `standIn` (src/lib/art.ts).
   */
  retired: z.literal(true).optional(),
  /**
   * A life-stage portrait: the passages (OSIS book, [chapter, verse] from and
   * to) where the reader sees this one in place of the entity's own (Rob,
   * 2026-12-09). See stagePortrait in src/lib/art.ts.
   */
  stages: z
    .array(
      z.object({
        book: z.string(),
        from: z.tuple([z.number().int().min(1), z.number().int().min(1)]),
        to: z.tuple([z.number().int().min(1), z.number().int().min(1)]),
      }),
    )
    .optional(),
  notes: z.string().optional(),
});
export type PortraitAsset = z.infer<typeof PortraitAsset>;

/**
 * A 16:9 hero scene (content/art/scenes.json). One per era where we have one;
 * reused for the opening screen, era headers, session headers and share images.
 */
export const SceneAsset = z.object({
  id: Id,
  /**
   * Story-ribbon era (src/lib/story.ts) this scene signs. None for the home
   * page's door scenes, which belong to no era.
   */
  era: z.string().optional(),
  title: z.string(),
  /** Describes the picture for screen readers. */
  alt: z.string().min(20),
  /** Passages the scene depicts. */
  refs: z.array(z.string()),
  source: z.string(),
  /** Where the eye should stay when cropping (x, y as fractions). */
  focus: z.tuple([z.number().min(0).max(1), z.number().min(0).max(1)]),
  /** A quiet region that can carry overlaid text, if any. */
  calm: z.enum(["top-left", "top-right", "none"]),
  /** The image model that made it. */
  model: ImageModel,
  review: z.enum(["pending", "approved", "rejected"]),
  /**
   * A finished Pro painting taken off the site (Rob, 2026-12-09: one sketch
   * style; "take out the high fidelity hero images and medallions"). Kept
   * for the record; its image files are gone. Never shown; each place that drew one shows its
   * openly licensed twin.
   */
  retired: z.literal(true).optional(),
  notes: z.string().optional(),
});
export type SceneAsset = z.infer<typeof SceneAsset>;

export const SceneManifest = z.object({
  $comment: z.string().optional(),
  /** Scenes that rotate on the opening screen, in story order. */
  opening: z.array(Id).min(1).max(12),
  scenes: z.array(SceneAsset),
});
export type SceneManifest = z.infer<typeof SceneManifest>;

/**
 * One idea-card image (content/art/cards.json): a tile cut from the idea's 2×2
 * sprite sheet. Tiles are shown in order, tile n on card n (src/lib/idea-cards.ts).
 */
export const CardTile = z.object({
  /** Served path under public/, e.g. "/art/cards/ruth/where-you-go-1.webp". */
  src: z
    .string()
    .regex(
      /^\/art\/[a-z0-9/_-]+\.(?:webp|png|jpe?g|avif)$/,
      'src is a path under public/, like "/art/cards/<book>/<idea>-1.webp"',
    ),
  /** Describes the picture for screen readers. */
  alt: z.string().trim().min(1, "alt text must not be empty"),
  /** Drafts show while SHOW_DRAFTS is on, like content. */
  status: Status,
  /** The prompt and model that made the sheet this tile was cut from. */
  prompt: z.string().trim().min(1),
  model: z.string().trim().min(1),
  /** Optional provenance: the source sheet (repo path) and the tile's place in it. */
  sheet: z.string().optional(),
  cell: z.number().int().min(1).max(4).optional(),
});
export type CardTile = z.infer<typeof CardTile>;

/** Card art per idea, keyed "<book>/<idea>", each an ordered list of up to 4 tiles. */
export const CardArtManifest = z.object({
  $comment: z.string().optional(),
  ideas: z.record(
    z.string().regex(/^[a-z0-9-]+\/[a-z0-9-]+$/, 'keys are "<book>/<idea>"'),
    z.array(CardTile).min(1).max(4),
  ),
});
export type CardArtManifest = z.infer<typeof CardArtManifest>;

/**
 * A "Did you know?" card: one short, sourced, certainty-labelled fact, tagged
 * into the knowledge graph. Never more than one per screen.
 */
export const DidYouKnow = z.object({
  id: Id,
  /** A short hook, sentence case. */
  title: z.string().min(5).max(70),
  claim: Claim,
  tags: Tags,
  /** The Then & Now entry (content/reference/<id>.json) the card links to, if any. */
  reference: Id.optional(),
  /** The picture the card shows. Every fact has one (Rob, 2026-12-07). */
  image: z.lazy(() => BookArtImage),
  /**
   * The Myrtle page the fact comes from, where the card's link goes: a key
   * idea (/read/ruth/line-to-david), a path step (/path/<session>), a deep
   * dive, a glossary entry (/glossary/p#person-<id>), a Then & Now entry, or a
   * Bible chapter (/bible/mark/15). The validator checks that it exists.
   */
  from: z
    .string()
    .regex(/^\/[a-z0-9/#-]+$/, "a site path, like /read/ruth/line-to-david"),
  status: Status,
});
export type DidYouKnow = z.infer<typeof DidYouKnow>;

/**
 * Verses for the Did you know card before the reader has started anything
 * (content/verses.json): popular verses that hold a whole thought, quoted
 * exactly from the BSB (a shortened verse is an exact excerpt).
 */
export const VerseOfTheDay = z.object({
  ref: Ref,
  text: z.string().min(10).max(260),
});
export type VerseOfTheDay = z.infer<typeof VerseOfTheDay>;
export const VerseList = z.object({
  $comment: z.string().optional(),
  /** Where the picks come from (a source id). */
  source: Id,
  verses: z.array(VerseOfTheDay).min(30),
});

/**
 * Something happening elsewhere in the world, for the date card's "Around the
 * same time" (content/world-events.json). Outside the biblical story, so a
 * reader can set a date in Genesis or Acts beside Egypt, Greece, China or
 * Rome (Rob, 2026-12-07). Years are signed: BC negative, no year 0.
 */
export const WorldEvent = z.object({
  id: Id,
  /** A short headline, sentence case: "Athens defeats Persia at Marathon". */
  title: z.string().min(5).max(70),
  /** What kind of event: its icon on every surface (lib/event-types.ts). */
  type: z.enum(EVENT_TYPES),
  /**
   * Where the Bible itself names it, its ruler or its building ("1 Kings
   * 14:25" for Shishak): its mark is a circle, like a place pin, in place of
   * the Elsewhere diamond (atlas-event-icons, Rob's look A).
   */
  bible: z.string().min(5).max(40).optional(),
  year: TimeRange,
  /** The date is approximate: shown as "About 2560 BC". */
  about: z.boolean(),
  /** Where, in words a reader knows: "Greece", "Mesopotamia (Iraq)". */
  region: z.string().min(2).max(40),
  /** Its pin on the Atlas: the site, or a region's heart ("approximate"). */
  location: z.object({
    place: z.string().min(2).max(60),
    lat: z.number().min(-90).max(90),
    lon: z.number().min(-180).max(180),
    confidence: z.enum(["certain", "approximate"]),
  }),
  /**
   * The world power it belongs to: a place entry whose sheet is a power
   * ("greek-city-states"). Its map card says "Part of the ..." and the
   * power's sheet lists it under "Events in its time".
   */
  power: Id.optional(),
  claim: z.lazy(() => Claim),
  /**
   * A fuller telling, 2 to 5 sentences, for a World's "Elsewhere in the
   * world" section (docs/plans/worlds.md). Each fact in it must be in the
   * claim's sources. The date card shows only claim.text.
   */
  detail: z.string().min(40).max(900).optional(),
  /** Its picture on the Atlas card: a photo of the site or object, or an old painting, openly licensed. */
  image: z.lazy(() => BookArtImage).optional(),
  /**
   * The powers it names, as Cliopatria spells them ("Hittites", "Kushan
   * Empire"): their outlines in its year show on the Atlas while it is
   * hovered (scripts/assets/borders.ts).
   */
  realms: z.array(z.string().min(1)).optional(),
  /**
   * Its picture at full size, heading its sheet as a 16:9 crop (Rob
   * 2026-12-16, round 3: "the image will need to be cropped ... i think crop
   * is safest"): the image fetched from Commons by `npm run art:event-heroes`
   * into public/art/world/large, with its size and the crop's focus.
   */
  hero: z
    .object({
      src: z.string().startsWith("/art/world/large/"),
      width: z.number().int().positive(),
      height: z.number().int().positive(),
      /**
       * The image's sourceUrl it was made from: a hero whose picture has
       * since changed is not shown (its credit would be wrong).
       */
      from: z.string().url(),
      /**
       * Where the 16:9 crop centres, 0 to 1 across and down, so it keeps
       * the subject: the Kadesh tablet's inscribed top, not its stand.
       */
      focus: z.tuple([z.number().min(0).max(1), z.number().min(0).max(1)]),
      /** The focus was checked by eye on the contact sheet, not only guessed. */
      checked: z.literal(true).optional(),
      /**
       * Checked by eye and no 16:9 crop keeps the subject (a standing statue,
       * a coin): the medallion stays until a wider picture replaces it.
       */
      fits: z.literal(false).optional(),
    })
    .optional(),
  status: Status,
});
export type WorldEvent = z.infer<typeof WorldEvent>;
export const WorldEventList = z.object({
  $comment: z.string().optional(),
  events: z.array(WorldEvent).min(1),
});

/** A sheet's paragraphs: 1 to `max`, each citing its sources with [^source-id]. */
const SheetParas = (max: number) =>
  z.array(z.string().min(20).max(900)).min(1).max(max);

/**
 * A world event's one sheet (content/event-sheets/<event id>.json,
 * elsewhere-sheets, mock A, 2026-12-16): the "Read more" behind an event on an
 * era's "Elsewhere in the world". Built like a power's sheet: the year, place,
 * picture and power come from the event itself; this holds what it adds.
 * Sources go beyond Wikipedia: an ancient writer or the site's excavators,
 * and a modern historian, with Wikipedia last if at all.
 */
export const EventSheet = z.object({
  $comment: z.string().optional(),
  /** The world event's id (content/world-events.json). */
  id: Id,
  /**
   * The five Ws row's What (Rob 2026-12-16, "the top 5Ws piece"): the kind
   * of thing that happened, in a few words: "A battle that ended an invasion".
   */
  what: z.string().min(5).max(60),
  /** The place in words, under the Where heading: "A coastal plain 40 km northeast of Athens". */
  where: z.string().min(5).max(80),
  /** The five Ws row's Who: "Athens and Plataea, against Persia". */
  who: z.string().min(3).max(80),
  /** The five Ws row's Why, the Bible link in a line: "The empire that paid for the Temple". */
  why: z.string().min(5).max(80),
  sections: z.object({
    /** In short: what happened, in a sentence or two. */
    short: SheetParas(2),
    /** What happened, told plainly. */
    happened: SheetParas(4),
    /** When, and how sure: how the date is known and what is argued over. */
    when: SheetParas(3),
    /** Why it matters for the Bible's story, or what it set going there. */
    matters: SheetParas(3),
  }),
  /** A second picture, under What happened (the event's own heads the sheet). */
  figure: z.lazy(() => BookArtImage).optional(),
  /** People with glossary entries it names (person ids), for the side rail. */
  people: z.array(Id).default([]),
  /**
   * Names in its text that belong to someone other than the Bible's person
   * of that name ("Titus" the emperor, "Judah" the kingdom), so validate's
   * named-people check passes them (elsewhere-bible-links).
   */
  notPeople: z.array(z.string()).optional(),
  status: Status,
});
export type EventSheet = z.infer<typeof EventSheet>;

/**
 * Hard chapters (content/hard-chapters.json; MVP goal 13, Rob 2026-12-09):
 * a one-line note above a chapter that tells of war, abuse or grief, saying
 * what happens and why the Bible tells it, and the short page they link to
 * (/about/hard-stories). Readers turn the notes off in Reading settings.
 */
export const HardChapter = z.object({
  /** One whole chapter: "Judg 19". */
  ref: Ref,
  /** One or two plain sentences; names the hard thing once, no detail. */
  note: z.string().min(40).max(320),
  status: Status,
});
export type HardChapter = z.infer<typeof HardChapter>;
export const HardStoriesPage = z.object({
  status: Status,
  title: z.string().min(5),
  intro: z.string().min(40),
  sections: z
    .array(
      z.object({
        heading: z.string().min(3),
        paragraphs: z.array(z.string().min(20)).min(1),
      }),
    )
    .min(1),
});
export type HardStoriesPage = z.infer<typeof HardStoriesPage>;
export const HardChapterList = z.object({
  $comment: z.string().optional(),
  page: HardStoriesPage,
  chapters: z.array(HardChapter).min(1),
});

/**
 * A key event in one book, pinned on the Atlas's "Follow a book" view
 * (content/books/<id>/map.json): a battle, a crossing, a covenant, a death.
 * What happens is the text's own account, so it cites the verses, not a
 * source; its chapter is the ref's.
 */
export const BookMapEvent = z.object({
  id: Id,
  /** A short headline, sentence case: "Israel crosses the sea". */
  title: z.string().min(5).max(70),
  kind: z.enum([
    "battle",
    "crossing",
    "covenant",
    "miracle",
    "meeting",
    "birth",
    "death",
    "journey",
    "other",
  ]),
  /** Where it is told: "Exod 14:21-31". */
  ref: Ref,
  /** One sentence on what happens, from the text. */
  text: z.string().min(20).max(240),
  /**
   * Its pin: a place in the index of names (data/names/entities.json, by id),
   * or a spot of its own where the place isn't in the index or the event was
   * somewhere between two.
   */
  place: z.string().min(1).optional(),
  location: z
    .object({
      name: z.string().min(2).max(60),
      lat: z.number().min(-90).max(90),
      lon: z.number().min(-180).max(180),
      confidence: z.enum(["certain", "likely", "uncertain"]),
    })
    .optional(),
  status: Status,
});
export type BookMapEvent = z.infer<typeof BookMapEvent>;
/**
 * How a book has been read through the ages (Rob, 2026-12-07: "how that book
 * was viewed through the ages, commentaries, prominent scholars"):
 * content/books/<id>/reception.json, in time order. Each entry says what one
 * reader made of the book, attributed and sourced, never which is right
 * (hydrate-book.md 5i).
 */
export const RECEPTION_TRADITIONS = [
  "Jewish",
  "Catholic",
  "Orthodox",
  "Protestant",
  "Critical",
  "Other",
] as const;
export const ReceptionEntry = z.object({
  id: Id,
  /** The age it belongs to, e.g. "Church fathers", "Reformation". */
  era: z.string().min(3).max(40),
  /** Hedged: "about 1100", "about AD 55 to 57". */
  date: z.string().regex(/^about /, "start the date with 'about'"),
  /** A person, a group, or a work. */
  who: z.string().min(2).max(60),
  /** Their glossary entry, when they have one. */
  entity: Id.optional(),
  tradition: z.enum(RECEPTION_TRADITIONS),
  /** What they made of the book: two or three plain sentences. */
  text: z.string().min(60).max(600),
  /** Their own words, public domain, with where they come from. */
  quote: z
    .object({
      text: z.string().min(10).max(300),
      source: Id,
      where: z.string().min(3).max(80),
      /** Whose words, when the entry names more than one reader. */
      by: z.string().min(2).max(60).optional(),
    })
    .optional(),
  sources: z.array(Id).min(1),
});
export type ReceptionEntry = z.infer<typeof ReceptionEntry>;
export const Reception = z.object({
  $comment: z.string().optional(),
  book: Id,
  status: Status,
  intro: z.string().min(40).max(500),
  entries: z.array(ReceptionEntry).min(4).max(16),
});
export type Reception = z.infer<typeof Reception>;

export const BookMap = z.object({
  $comment: z.string().optional(),
  events: z.array(BookMapEvent).min(1),
});

/**
 * A power on the Atlas's borders (an empire, kingdom or people), as
 * Cliopatria names it: the short card a reader opens from an era's map or a
 * world event. Every line is a sourced claim, kept to a sentence or two.
 * Rob, 2026-12-07: "period of power, prominent ruler, prominent locations,
 * prominent events, cause of fall (if gone)", "maybe some anecdote?".
 */
export const Power = z.object({
  /** As Cliopatria spells it, without brackets: "Hittites", "Kushan Empire". */
  name: z.string().min(1),
  /** When it lasted, signed (BC negative), for sorting and matching. */
  years: z.object({ from: z.number().int(), to: z.number().int() }),
  /** What it was, where, and roughly when. */
  lasted: Claim,
  /** Its best-known ruler; none where no ruler is known (Indus Valley). */
  ruler: Claim.optional(),
  /** Its chief cities or sites. */
  places: Claim.optional(),
  /** One or two of its best-known events. */
  events: z.array(Claim).max(3).default([]),
  /** What ended it, where that is known. */
  fall: Claim.optional(),
  /** One short, true story a reader will remember. */
  story: Claim.optional(),
  status: Status,
});
export type Power = z.infer<typeof Power>;
export const PowerList = z.object({
  $comment: z.string().optional(),
  powers: z.array(Power).min(1),
});

export const ECHO_KINDS = [
  "film",
  "tv",
  "novel",
  "song",
  "music",
  "comic",
  "play",
  "game",
] as const;

/** How a work echoes the passage: it retells it, quotes it, takes its name from it, or runs parallel to it without saying so. */
export const ECHO_LINKS = ["retells", "quotes", "named", "parallel"] as const;

/**
 * An echo (content/echoes/<id>.json): a neat aside on where a passage shows
 * up in modern media and entertainment, the Bethlehem boys in Legend of the
 * Seeker or Linus reading Luke 2. Shown beside the chapters it echoes. Only
 * when it can be sourced: the claim cites what the work does, and a
 * "parallel" says plainly that the work itself does not claim the link.
 */
export const Echo = z.object({
  id: Id,
  work: z.object({
    title: z.string().min(1),
    kind: z.enum(ECHO_KINDS),
    year: z.number().int().min(1000),
    /** Who made it: author, director, songwriter. */
    by: z.string().min(2).optional(),
  }),
  link: z.enum(ECHO_LINKS),
  /** The passages it echoes; it shows beside each of their chapters. */
  refs: z.array(Ref).min(1),
  /** The aside itself, one to three sentences, sourced. */
  claim: Claim,
  status: Status,
});
export type Echo = z.infer<typeof Echo>;

// ---------- Then & Now ----------

export const THEN_NOW_KINDS = [
  "length",
  "weight",
  "money",
  "volume",
  "time",
  "role",
  "custom",
  /** An unusual word a newcomer may not know ("birthright", "Abba"). */
  "word",
] as const;

/**
 * A modern equivalent the reader can be shown in their preferred units. Ranges
 * are honest: a cubit is 44–52 cm depending on which cubit. `assumed` is the
 * value conversions use, and the entry's body says why.
 *   length → metres, weight → kilograms, volume → litres,
 *   money → days' wages for a labourer (never metal price), time → hours.
 */
export const ModernValue = z
  .object({
    quantity: z.enum(["length", "weight", "volume", "wage-days", "hours"]),
    min: z.number().positive(),
    max: z.number().positive(),
    assumed: z.number().positive(),
  })
  .refine(
    (m) => m.min <= m.assumed && m.assumed <= m.max,
    "modern.assumed must lie between min and max",
  );
export type ModernValue = z.infer<typeof ModernValue>;

/**
 * A Then & Now reference entry (content/reference/<id>.json): one ancient unit,
 * coin, hour, role, custom or unusual word, explained in modern terms. Inline chips match its
 * `term` and `forms` in content text and show `summary`.
 */
export const ThenNow = z.object({
  id: Id,
  kind: z.enum(THEN_NOW_KINDS),
  /** Its stand-in medallion, when not the one its kind gives (src/lib/art.ts). */
  placeholder: z.enum(PLACEHOLDER_KINDS).optional(),
  /** As it appears in the BSB, singular, lower case unless a proper noun. */
  term: z.string().min(2),
  /** Other spellings and plurals the chip parser should match ("cubits"). */
  forms: z.array(z.string().min(2)).default([]),
  /** The one line shown on hover/tap; ≤ 160 characters. */
  summary: z.string().min(10).max(160),
  /** The Reference-area entry: 1–4 short paragraphs. */
  body: z.array(z.string().min(20)).min(1).max(4),
  modern: ModernValue.optional(),
  /** Passages where readers meet it. */
  refs: z.array(Ref).min(1),
  claims: z.array(Claim).min(1),
  status: Status,
  /** Its full sheet, the term outline (full-sheets), shown on /reference/[id]. */
  sheet: entityBase.sheet,
});
export type ThenNow = z.infer<typeof ThenNow>;

// ---------- Paths ----------

/** What a Spotlight points at: an entity or a Did-you-know card. */
export const SpotlightRef = z.object({
  kind: z.enum(["person", "place", "object", "theme", "fact"]),
  id: Id,
});

/**
 * One Path session (~15–20 minutes), always in the same rhythm:
 * where we are → read → see it → spotlight → check → reflect → next.
 * Sessions only point at graph content; nothing is written twice.
 */
export const Session = z.object({
  id: Id,
  title: z.string().min(3).max(60),
  /** Story-ribbon era (src/lib/story.ts). */
  era: z.string(),
  /** "Where we are": one paragraph recapping the last session. */
  recap: z.string().min(20).max(600),
  /** "Read": key-idea ids, in reading order. */
  ideas: z.array(Id).min(1).max(5),
  /**
   * The stop's idea cards past the first show their paragraph's picture (the
   * idea's slots with `paragraph`, content/art/ideas.json), and its
   * checkpoints the idea's medallion. Set once every one of them has its
   * picture's narration (path-slide-pictures-genesis).
   */
  cardPictures: z.literal(true).optional(),
  /** "See it": the Atlas moment. Stubbed until M3 draws the map. */
  seeIt: z
    .object({
      place: Id.optional(),
      ref: Ref.optional(),
      /** Read aloud as written: a lead-in that names the place, where it is
       * and what happened there (where-it-happened-leadin). */
      caption: z.string().min(10).max(280),
    })
    .optional(),
  spotlight: SpotlightRef.optional(),
  /**
   * Optional: on a themed path, what kind of link the stop makes to Jesus, so
   * the kinds are never blurred: a covenant promise he keeps, a picture (a
   * person, event or ritual read as pointing to him) or a prophecy the New
   * Testament quotes as fulfilled.
   */
  link: z.enum(["promise", "picture", "prophecy"]).optional(),
  /**
   * Optional: an outside picture for the stop (a public-domain painting,
   * cited where it shows). It heads the session in place of the era's scene
   * and fills the stop's medallion when there is no spotlight portrait.
   */
  picture: z.lazy(() => BookArtImage).optional(),
  /**
   * Optional: the stop's AI sketch (Flash, the sketch style). Every stop
   * should end up with both this and an openly licensed `picture`, so the
   * reader's art setting can swap between them (Rob, 2026-12-09). It heads
   * the session; with AI art off, the picture or the era's scene shows instead.
   */
  sketch: z
    .object({
      src: z
        .string()
        .regex(
          /^\/art\/paths\/[a-z0-9/_-]+\.(?:webp|png|jpe?g|avif)$/,
          'src is a path under public/art/paths/, like "/art/paths/whole-story/creation.webp"',
        ),
      alt: z.string().trim().min(1),
      status: Status,
      /** Where what matters sits, [x, y] from 0 to 1: the sketch is cropped
       * to a wide band at the head of the step, kept on this point. */
      focus: z
        .tuple([z.number().min(0).max(1), z.number().min(0).max(1)])
        .optional(),
      /** "dark" where the top of the band runs dark, so the top controls
       * floating over it turn light (npm run art:tones writes it). */
      tone: z.literal("dark").optional(),
    })
    .optional(),
  /**
   * Optional: the arc of a path with arcs (The Whole Story's seven), an id
   * from the path's `arcs`. Side stops take the arc of the stop they branch from.
   */
  arc: Id.optional(),
  /**
   * Optional: when the session happens, short and approximate, as the
   * session opens and on its passport stamp: "About 2000 BC", "AD 30",
   * "Before history". Dates outside the Bible need a claim whose section is
   * "when" (Rob, 2026-12-11: every session opens on where and when).
   */
  when: z.string().min(3).max(40).optional(),
  /**
   * Optional: "The world around the story": a few concrete details of daily
   * life, customs, power and belief that help this part make sense, said
   * plainly where thin or debated (Rob, 2026-12-11). Sourced claims whose
   * section is "world".
   */
  world: z.string().min(20).max(700).optional(),
  /**
   * Optional: the stop's stamp in the path's passport (Rob, 2026-12-11): the
   * place name inked on it, and a simple line drawing (an SVG under
   * public/art/stamps/). The date comes from `when`.
   */
  stamp: z
    .object({
      place: z.string().min(2).max(24),
      drawing: z
        .string()
        .regex(
          /^\/art\/stamps\/[a-z0-9/_-]+\.svg$/,
          'drawing is an SVG under public/art/stamps/, like "/art/stamps/ur.svg"',
        )
        .optional(),
    })
    .optional(),
  /**
   * Optional: the path's connective tissue (path-own-content, Rob 2026-12-18).
   * `before` opens the stop: it carries the thread from the last stop and sets
   * up this one, so the ideas read as one story; shown under "Where we are".
   * `after` closes it: what this stop changed and what it leaves open, shown
   * at Reflect. Plain story words from the text; outside facts go in `world`.
   */
  bridge: z
    .object({
      before: z.string().min(30).max(420).optional(),
      after: z.string().min(30).max(420).optional(),
    })
    .optional(),
  /** "Check": quiz ids. Spaced review from earlier sessions is added at runtime. */
  quizzes: z.array(Id).default([]),
  /** "Reflect": one optional question; the answer stays in the browser. */
  reflect: z.string().min(10).max(200).optional(),
  /**
   * The session's own facts from outside the Bible: dates, places, history,
   * archaeology, customs and word meanings told in its text. The same `Claim`
   * key ideas carry, so a scripture claim cites passages and anything else
   * cites sources (Rob, 2026-12-11: paths get the same sources rigor as key
   * ideas). Each names the field it backs as its `section`; the validator
   * flags a field that reads like it needs one (scripts/validate/outside-bible.ts).
   * What the session's ideas say is sourced on the ideas.
   */
  claims: z.array(Claim).default([]),
  minutes: z.number().int().min(5).max(30),
  /**
   * Optional: a session takes its path's status unless it sets its own. A
   * session in a draft path is a draft whatever it says (see sessionStatus).
   */
  status: Status.optional(),
});
export type Session = z.infer<typeof Session>;

/** A side stop: a session that branches off the road after `after`. */
export const SideStop = Session.extend({
  /** The id of the session on the road this stop branches from. */
  after: Id,
});
export type SideStop = z.infer<typeof SideStop>;

export const Path = z.object({
  id: Id,
  title: z.string().min(3),
  summary: z.string().min(10).max(240),
  /**
   * "entity": a path that follows one person, place or thing through the
   * Bible (Elijah, Bethel, the ark; Rob, 2026-12-16). /paths lists those in a
   * section of their own.
   */
  kind: z.enum(["whole-story", "book-by-book", "short", "topic", "entity"]),
  /** On an entity path, what it follows; its card says "One life", "One place" or "One thing". */
  follows: z.enum(["person", "place", "thing"]).optional(),
  /** A painted scene (content/art/scenes.json) for the path's card. */
  scene: Id.optional(),
  sessions: z.array(Session).min(1),
  /**
   * Optional: the story shape the path is told in (three acts, the hero's
   * journey, a countdown, a braid...), named with one line on why it fits what
   * the path is trying to convey (path-own-content). A path with a structure
   * also has a `lesson`, the thing it set out to show, said as what the story
   * shows, never a moral bolted on.
   */
  structure: z
    .object({
      name: z.string().min(3).max(40),
      why: z.string().min(20).max(240),
    })
    .optional(),
  /** What the path set out to show; closes the last stop. Needs `structure`. */
  lesson: z.string().min(40).max(500).optional(),
  /**
   * Optional: the path's arcs, in order (The Whole Story's seven). Each
   * session names its arc; an arc can earn its own award.
   */
  arcs: z
    .array(
      z.object({
        id: Id,
        title: z.string().min(3).max(40),
        /** An award id (content/journey/awards.json) earned by finishing the arc. */
        award: Id.optional(),
      }),
    )
    .default([]),
  /**
   * Optional detours off the road (Rob, 2026-12-11: "more like a meandering
   * journey than one on rails"). Each branches after one of `sessions`;
   * skipping one never blocks the next session or an award. Side stops are
   * sessions in every other way, with URLs at /path/<id> like the rest.
   */
  sideStops: z.array(SideStop).default([]),
  status: Status,
});
export type Path = z.infer<typeof Path>;

/**
 * A journey on the Atlas: one person's (or family's) travels, as places in
 * the order Scripture gives them. Only the stops are claimed; the roads taken
 * between them are not recorded, so the map draws a plain line joining them.
 */
export const JourneyStop = z.object({
  place: Id,
  /** Where Scripture puts them there. */
  ref: Ref,
  /** What happens there, one short sentence. */
  note: z.string().min(10).max(160),
});
export const Journey = z.object({
  id: Id,
  title: z.string().min(3).max(60),
  /** Who travels: person ids. */
  people: z.array(Id).min(1),
  /** Story-ribbon era (src/lib/story.ts). */
  era: z.string(),
  summary: z.string().min(10).max(240),
  stops: z.array(JourneyStop).min(2),
  status: Status,
});
export type Journey = z.infer<typeof Journey>;

// ---------- Deep dives ----------

/**
 * The four ways a deep dive looks at its subject: what the Bible says, what
 * history and archaeology can add, where it happened, and what it has meant
 * since. Every dive covers all four.
 */
export const DEEP_DIVE_LENSES = [
  "biblical",
  "historical",
  "geographical",
  "impact",
] as const;
export const DeepDiveLens = z.enum(DEEP_DIVE_LENSES);
export type DeepDiveLens = z.infer<typeof DeepDiveLens>;

/**
 * A picture slot on a deep dive: `brief` says what it should show; `scene`
 * names an image in content/art/scenes.json, or `sketch` is the slot's own
 * Myrtle sketch (Flash, the sketch style; moses-dive-art). With neither, nor
 * an `image`, the page shows a hatched placeholder with the brief.
 */
export const DiveArt = z.object({
  brief: z.string().trim().min(10),
  scene: Id.optional(),
  sketch: z
    .object({
      src: z
        .string()
        .regex(
          /^\/art\/(?:dives|paths)\/[a-z0-9/_-]+\.(?:webp|png|jpe?g|avif)$/,
          'src is a path under public/art/dives/ (or a Path stop\'s sketch under public/art/paths/), like "/art/dives/moses/sketch/hero.webp"',
        ),
      alt: z.string().trim().min(1),
      /** Where a crop should centre, [x, y] from 0 to 1. */
      focus: z
        .tuple([z.number().min(0).max(1), z.number().min(0).max(1)])
        .optional(),
      status: Status,
    })
    .optional(),
  /**
   * An openly licensed picture (a painting, engraving or photo), credited
   * under it. With a scene it is the scene's twin, shown when the reader
   * turns AI art to sketches or off; alone it is the picture.
   */
  get image() {
    return BookArtImage.optional();
  },
});
export type DiveArt = z.infer<typeof DiveArt>;

/**
 * One moment in a subject's story through time. `year` orders the events
 * (negative for BC; a midpoint for a range); `when` is what the page shows
 * ("c. 2000 to 1800 BC", "1922 to 1934", "Today"). Like a claim, a scripture
 * event cites passages and anything else cites sources.
 */
export const TimelineEvent = z
  .object({
    year: z.number().int(),
    when: z.string().min(2).max(40),
    title: z.string().min(3).max(80),
    text: z.string().min(10).max(320),
    certainty: Certainty,
    refs: z.array(Ref).default([]),
    sources: z.array(Id).default([]),
  })
  .superRefine((e, ctx) => {
    if (e.certainty === "scripture" && e.refs.length === 0)
      ctx.addIssue({
        code: "custom",
        message: "a 'scripture' event must cite at least one passage (refs)",
      });
    if (e.certainty !== "scripture" && e.sources.length === 0)
      ctx.addIssue({
        code: "custom",
        message: `a '${e.certainty}' event must cite at least one source`,
      });
  });
export type TimelineEvent = z.infer<typeof TimelineEvent>;

/**
 * The subject's story from its beginning to now. It runs to the present day
 * (`ends: "today"`) unless the subject is lost to history (`ends: "lost"`,
 * as for the Ark), in which case the last event is where the trail goes cold.
 */
export const DiveTimeline = z.object({
  events: z.array(TimelineEvent).min(4).max(14),
  ends: z.enum(["today", "lost"]),
});
export type DiveTimeline = z.infer<typeof DiveTimeline>;

/** How one tradition reads the subject, in its own terms, with a source. */
export const TraditionView = z.object({
  tradition: z.string().min(3).max(60),
  text: z.string().min(20).max(400),
  sources: z.array(Id).min(1),
});
export type TraditionView = z.infer<typeof TraditionView>;

/**
 * Something set among a section's paragraphs, after paragraph `after`
 * (0 is before the first). Keeps a sitting a magazine feature: no run of more
 * than about three paragraphs (about 250 words) without one of these.
 */
const InsertAfter = z.number().int().min(0).max(12);
export const DiveInsert = z.discriminatedUnion("kind", [
  /** A picture set in the text: full width, or beside it. */
  z.object({
    kind: z.literal("figure"),
    after: InsertAfter,
    layout: z.enum(["wide", "side"]).default("wide"),
    art: DiveArt,
    /** A line of caption, under the picture. */
    caption: z.string().min(10).max(220),
  }),
  /** A line worth stopping at, from the text or a quoted source. */
  z.object({
    kind: z.literal("pull"),
    after: InsertAfter,
    text: z.string().min(15).max(220),
    /** Who or what says it ("Josephus, Antiquities 1.7"). */
    by: z.string().max(100).optional(),
  }),
  /** A Did you know, set in the margin on desktop. */
  z.object({
    kind: z.literal("fact"),
    after: InsertAfter,
    title: z.string().min(3).max(60),
    text: z.string().min(30).max(420),
    sources: z.array(Id).min(1),
  }),
  /** A short excerpt of an ancient text, in its own block, word for word. */
  z.object({
    kind: z.literal("primary"),
    after: InsertAfter,
    /** The work and place ("Jubilees 12:12-14"). */
    cite: z.string().min(3).max(100),
    /** The translation or edition the words are from. */
    edition: z.string().min(3).max(120),
    text: z.string().min(30).max(700),
    /** What to notice. */
    note: z.string().min(20).max(300).optional(),
    sources: z.array(Id).min(1),
  }),
  /** A small piece the reader works: the early and late date, side by side. */
  z.object({
    kind: z.literal("dating"),
    after: InsertAfter,
    title: z.string().min(3).max(80),
    /** The two (or three) readings, each placed on a date line. */
    positions: z
      .array(
        z.object({
          label: z.string().min(3).max(60),
          /** The years the reading puts him in, negative for BC. */
          from: z.number().int(),
          to: z.number().int(),
          text: z.string().min(30).max(360),
          sources: z.array(Id).min(1),
        }),
      )
      .min(2)
      .max(3),
  }),
  /** A family tree that opens: names, with a line on each. */
  z.object({
    kind: z.literal("tree"),
    after: InsertAfter,
    title: z.string().min(3).max(80),
    people: z
      .array(
        z.object({
          id: Id,
          name: z.string().min(2).max(40),
          /** The id of the parent in this tree; absent for the root. */
          parent: Id.optional(),
          /**
           * The id of a spouse in this tree, for someone who married in: drawn
           * beside them, not under a parent. Set this or parent, not both.
           */
          spouse: Id.optional(),
          /**
           * Myrtle's person id, where it differs from this tree's id
           * (Abram is `abraham`): their medallion shows beside the name.
           */
          person: Id.optional(),
          text: z.string().min(20).max(260),
          refs: z.array(Ref).default([]),
        }),
      )
      .min(4)
      .max(16),
  }),
  /** A gallery: pictures of one subject through time, each with its history. */
  z.object({
    kind: z.literal("gallery"),
    after: InsertAfter,
    title: z.string().min(3).max(80),
    items: z
      .array(
        z.object({
          art: DiveArt,
          year: z.string().min(2).max(30),
          caption: z.string().min(20).max(300),
        }),
      )
      .min(3)
      .max(10),
  }),
]);
export type DiveInsert = z.infer<typeof DiveInsert>;

/** One sitting of a deep dive: a page of its own, 10 to 15 minutes. */
export const DiveSitting = z.object({
  id: Id,
  title: z.string().min(3).max(60),
  /** Minutes to read it. */
  minutes: z.number().int().min(5).max(30),
  /** The question the dive carries, as this sitting meets it. */
  question: z.string().min(10).max(200),
  /** What the sitting shows, ending on the bridge to the next. */
  bridge: z.string().min(20).max(320),
  hero: DiveArt,
  /** The sign its band carries in the dive's weaving (lib/weaving.ts). */
  sign: z.enum(Object.keys(WEAVING_SIGNS) as [WeavingSign, ...WeavingSign[]]),
  /** The ids of its sections, in order. */
  sections: z.array(Id).min(2).max(5),
});
export type DiveSitting = z.infer<typeof DiveSitting>;

/** One section of a deep dive, ending in a short check. */
export const DeepDiveSection = z.object({
  /** Its anchor on the page, unique within the dive. */
  id: Id,
  lens: DeepDiveLens,
  title: z.string().min(3).max(80),
  body: z.array(z.string().min(20)).min(1).max(8),
  /** Scripture quoted in full, verbatim. */
  quotes: z.array(Quote).max(3).default([]),
  /** The section's factual claims, shown under "How we know". */
  claims: z.array(Claim).default([]),
  /** A place to show on a small map (geographical sections). */
  place: Id.optional(),
  /** An Atlas journey to follow. */
  journey: Id.optional(),
  /** Key ideas to read next, as "<book>/<idea>". */
  ideas: z.array(z.string().regex(/^[a-z0-9-]+\/[a-z0-9-]+$/)).default([]),
  /** A picture for the section (a placeholder until generated). */
  art: DiveArt.optional(),
  /** Pictures, pull quotes, sidebars and small pieces set among the paragraphs. */
  inserts: z.array(DiveInsert).default([]),
  /** The subject through time; exactly one section of each dive has it. */
  timeline: DiveTimeline.optional(),
  /** How traditions read it; a concept's dive needs at least three. */
  views: z.array(TraditionView).max(8).optional(),
  /** The check: question ids are unique within the whole dive. */
  questions: z.array(QuizQuestion).min(1).max(4),
});
export type DeepDiveSection = z.infer<typeof DeepDiveSection>;

/**
 * A long, section-by-section look at one person, place, object or concept
 * (content/deep-dives/<id>.json), gathering what the site knows about it into
 * one page, with a short check after each section. Answering every question
 * right earns the dive's award (an award with a `deep-dive-complete` rule).
 */
export const DeepDive = z.object({
  id: Id,
  /** The subject, as "<kind>:<id>" ("person:abraham"). */
  entity: z.string().regex(/^(?:person|place|object|theme):[a-z0-9-]+$/),
  /** One or two sentences under the title: why this subject matters. */
  dek: z.string().min(20).max(240),
  /** The wide picture across the top of the page. */
  hero: DiveArt,
  /** Who and what else to mark in the prose (the subject is always marked). */
  tags: Tags.default(Tags.parse({})),
  /** The one question the dive carries, answered by its last sitting. */
  question: z.string().min(10).max(200).optional(),
  /** Sittings, each its own page; absent, the dive is one page of sections. */
  sittings: z.array(DiveSitting).min(2).max(5).optional(),
  /** The dye of its weaving (lib/weaving.ts); every dive in sittings has one. */
  dye: z
    .enum(Object.keys(WEAVING_DYES) as [WeavingDye, ...WeavingDye[]])
    .optional(),
  sections: z.array(DeepDiveSection).min(4),
  status: Status,
});
export type DeepDive = z.infer<typeof DeepDive>;

// ---------- The Journey (progress layer) ----------

/**
 * Traveler titles only. Titles that claim spiritual status ("Prophet",
 * "Apostle", "Saint", "Elder") are left out on purpose, so they can't be used.
 */
export const TRAVELER_TITLES = [
  "Wanderer",
  "Pilgrim",
  "Traveler",
  "Scribe",
  "Messenger",
  "Witness",
  "Storykeeper",
] as const;
export const TravelerTitle = z.enum(TRAVELER_TITLES);

/**
 * A station on the great journey (content/journey/stations.json). Stations are
 * the reader's levels: reaching `xp` unlocks the station and its short card.
 */
export const Station = z.object({
  id: Id,
  /** 1-based position on the journey. */
  order: z.number().int().positive(),
  /** The place, as the map would label it: "Ur", "the Wilderness". */
  place: z.string().min(2).max(40),
  /** A few words on what happened there: "A call to leave". */
  headline: z.string().min(3).max(60),
  /** The traveler title a reader holds while this is their current station. */
  traveler: TravelerTitle,
  /** Story-ribbon era (src/lib/story.ts). */
  era: z.string(),
  /** XP needed to reach this station. The first station is 0. */
  xp: z.number().int().nonnegative(),
  /** The unlock card: what happened there, in 1–3 sentences. */
  text: z.string().min(20).max(420),
  /** Passages the text describes. */
  refs: z.array(Ref).min(1),
  /** One verbatim quote, checked by the validator. */
  quote: Quote,
  /** Optional medallion from content/art/portraits.json. */
  portrait: Id.optional(),
  status: Status,
});
export type Station = z.infer<typeof Station>;

/** How an award is earned. Every rule is computed from the progress records. */
export const AwardRule = z.discriminatedUnion("type", [
  /** Active on this many days in a row (a read or a quiz answer counts). */
  z.object({ type: z.literal("streak"), days: z.number().int().min(2) }),
  /** Reading credit on `daysPerWeek` different days in each of `weeks` weeks in a row. */
  z.object({
    type: z.literal("steady-reader"),
    weeks: z.number().int().min(1),
    daysPerWeek: z.number().int().min(1).max(7),
  }),
  /** This many spaced reviews answered on time. */
  z.object({
    type: z.literal("faithful-reviewer"),
    reviews: z.number().int().min(1),
  }),
  /** Every key idea of the book read. */
  z.object({ type: z.literal("book-complete"), book: Id }),
  /**
   * A bookmark: a book of the Bible read in full (`book` is its slug,
   * "genesis", "1-samuel"): every chapter marked read in the Bible reader.
   * The closing reflection is optional (Rob, 2026-12-13).
   */
  z.object({ type: z.literal("bible-book"), book: Id }),
  /**
   * A bookmark for one arc of a long book (chapters `from` to `to`): those
   * chapters marked read, then the arc's reflection.
   */
  z.object({
    type: z.literal("bible-arc"),
    book: Id,
    from: z.number().int().min(1),
    to: z.number().int().min(1),
  }),
  /** Every question in the deep dive answered right (latest answer to each). */
  z.object({ type: z.literal("deep-dive-complete"), dive: Id }),
  /** Every session of the path complete (every idea read, every card collected). */
  z.object({ type: z.literal("path-complete"), path: Id }),
  /**
   * This many notes written, verses highlighted, or verses saved in the
   * Bible reader (Rob, 2026-12-07: a progressive badge for each).
   */
  z.object({
    type: z.literal("marks"),
    kind: z.enum(["note", "highlight", "saved"]),
    count: z.number().int().min(1),
  }),
]);
export type AwardRule = z.infer<typeof AwardRule>;

/** A collectible award (content/journey/awards.json) with a short meaning card. */
export const Award = z.object({
  id: Id,
  title: z.string().min(3).max(40),
  kind: z.enum(["habit", "book", "deep-dive", "path", "bookmark", "marks"]),
  rule: AwardRule,
  /**
   * A progressive badge's tiers share a series (Rob, 2026-12-07: "streaks is
   * also a progressive badge"): the shelf shows one badge per series, at the
   * highest tier earned, climbing toward the next.
   */
  series: Id.optional(),
  /** One line on how it is earned, shown before it is. */
  summary: z.string().min(10).max(120),
  /** The meaning card: 1–2 short paragraphs. */
  meaning: z.array(z.string().min(20)).min(1).max(2),
  /** A bookmark's reflection question (required for bookmarks). */
  reflect: z.string().min(10).max(200).optional(),
  quote: Quote.optional(),
  /**
   * Optional: a bookmark's painting, under public/. The ribbon shows a tall
   * slice of it, centred `focus` percent of the way across.
   */
  art: z
    .object({
      src: z.string().startsWith("/art/"),
      focus: z.number().min(0).max(100).default(50),
    })
    .optional(),
  status: Status,
});
export type Award = z.infer<typeof Award>;

/**
 * A picture slot on an opened book (content/art/books.json): the hero across
 * the spread, or a portrait beside one context row. `brief` says what the
 * picture should show; until an image is chosen the slot shows a placeholder.
 * Images are openly licensed (public-domain paintings, photos of statues and
 * manuscripts), credited where they show.
 */
const BookArtImageFields = {
  src: z
    .string()
    .regex(
      /^\/art\/(?:books|chapters|paths|ideas|facts|world|sheets|dives)\/[a-z0-9/_-]+\.(?:webp|png|jpe?g|avif)$/,
      'src is a path under public/, like "/art/books/ruth/hero.webp"',
    ),
  alt: z.string().trim().min(1, "alt text must not be empty"),
  /** What it is, as a museum label would say: "Nicolas Poussin, Summer (Ruth and Boaz), 1660–64". */
  title: z.string().trim().min(1),
  /** Who to credit and under what licence: "Public domain", "Photo: Name, CC BY-SA 4.0". */
  credit: z.string().trim().min(1),
  sourceUrl: z.string().url(),
  /** Where crops should centre (x, y as fractions). */
  focus: z
    .tuple([z.number().min(0).max(1), z.number().min(0).max(1)])
    .optional(),
  status: Status,
};

/**
 * The picture shown in place of an artwork with nudity when the reader turns
 * on "Hide artworks with nudity". Usually the same work cropped so the nudity
 * is out of frame. A swap never has nudity or a swap of its own: the object is
 * loose so scripts/validate can see (and reject) those keys if they appear.
 */
export const ArtSwap = z.looseObject(BookArtImageFields);
export type ArtSwap = z.infer<typeof ArtSwap>;

export const BookArtImage = z.object({
  ...BookArtImageFields,
  /**
   * The artwork shows nudity (visible genitals or buttocks, nude infants and
   * putti included, or a woman's bare breasts). Needs a `swap`.
   */
  nudity: z.literal(true).optional(),
  /** What shows instead when the reader hides artworks with nudity. */
  swap: ArtSwap.optional(),
});
export type BookArtImage = z.infer<typeof BookArtImage>;

export const BookArtSlot = z.object({
  brief: z.string().trim().min(10),
  image: BookArtImage.optional(),
  /**
   * An idea's slot only: the paragraph of its `body` (0-based, past the first,
   * whose card has the idea's medallion) this picture is drawn under, on a
   * stop with `cardPictures` (path-slide-pictures-genesis). A Go further never
   * takes it, so a path that doesn't show it on a card doesn't meet it later.
   */
  paragraph: z.number().int().min(1).optional(),
});
export type BookArtSlot = z.infer<typeof BookArtSlot>;

export const BOOK_ART_SLOTS = [
  "hero",
  "author",
  "audience",
  "setting",
  "date",
  "manuscripts",
] as const;
export type BookArtSlotKey = (typeof BOOK_ART_SLOTS)[number];

export const BookArtManifest = z.object({
  $comment: z.string().optional(),
  books: z.record(Id, z.partialRecord(z.enum(BOOK_ART_SLOTS), BookArtSlot)),
});
export type BookArtManifest = z.infer<typeof BookArtManifest>;

/**
 * A chapter's picture, with the verses of the chapter its scene shows
 * (further-picture-by-verses): `[first, last]`, so a passage read from
 * later in the chapter doesn't take it (no Babel, Gen 11:1-9, for Abram's
 * call at 11:27). Left out, it stands for the chapter from its start.
 */
export const ChapterArtImage = BookArtImage.extend({
  verses: z
    .tuple([z.number().int().positive(), z.number().int().positive()])
    .refine(([a, b]) => a <= b, "first verse after last")
    .optional(),
});
export type ChapterArtImage = z.infer<typeof ChapterArtImage>;

/**
 * An outside picture for one chapter of the Bible (content/art/chapters.json):
 * a public-domain painting, a photo of a statue or a manuscript, shown in the
 * reader's side panel when Myrtle has no painted scene for the chapter, and
 * always cited there. Keyed by chapter, "Gen 22".
 */
export const ChapterArtManifest = z.object({
  $comment: z.string().optional(),
  chapters: z.record(
    z
      .string()
      .regex(/^[1-3]?[A-Z][A-Za-z]+ [1-9][0-9]*$/, 'a chapter, like "Gen 22"'),
    ChapterArtImage,
  ),
});
export type ChapterArtManifest = z.infer<typeof ChapterArtManifest>;

/**
 * Pictures for the pages of each key idea (content/art/ideas.json), keyed
 * "ruth/where-you-go": slot 0 is the opening page, then one per page of
 * reading. A slot with no image shows a placeholder with its brief.
 */
export const IdeaArtManifest = z.object({
  $comment: z.string().optional(),
  ideas: z.record(
    z
      .string()
      .regex(/^[a-z0-9-]+\/[a-z0-9-]+$/, 'a book and idea, like "ruth/hesed"'),
    z.array(BookArtSlot).min(1).max(8),
  ),
});
export type IdeaArtManifest = z.infer<typeof IdeaArtManifest>;

// ---------- Four Gospels, one life ----------

/** The four Gospels, in Bible order, by book id. */
export const GOSPELS = ["matthew", "mark", "luke", "john"] as const;
export type GospelId = (typeof GOSPELS)[number];

/**
 * One Gospel's telling of a moment: its own words, verbatim (a Quote, checked
 * like any other), and a short plain note on what it says. A Gospel that
 * doesn't tell the moment has no quote, only the note saying so.
 */
export const GospelAccount = z.object({
  quote: Quote.optional(),
  note: z.string().min(5).max(260),
});
export type GospelAccount = z.infer<typeof GospelAccount>;

/**
 * One way scholars explain a difference, at its strongest (docs/plans/
 * debates.md: "each side gets about the same space and its strongest case";
 * no winner named). `who` names who holds it: traditions and scholars, not a
 * head count.
 */
export const GospelView = z.object({
  label: z.string().min(3).max(80),
  who: z.string().min(5).max(200),
  text: z.string().min(20).max(700),
  sources: z.array(Id).min(1),
});
export type GospelView = z.infer<typeof GospelView>;

/** What kind of difference: when it happened, how it is worded, who was there. */
export const GospelDifferenceKind = z.enum(["order", "wording", "who"]);

/** One place the Gospels differ, set side by side, with the ways it is explained. */
export const GospelDifference = z.object({
  /** Its page: /four-gospels/<id>. */
  id: Id,
  kind: GospelDifferenceKind,
  title: z.string().min(3).max(80),
  /** The question, asked plainly. */
  question: z.string().min(10).max(160),
  /** Its page's title in search results, as a searcher would ask it; under
   * 52 characters, so the site's name still fits after it. */
  search: z.string().min(10).max(52),
  /** A sketch that shows it, on its card and its page; none, and both close up. */
  picture: z
    .object({
      src: z.string().startsWith("/art/"),
      alt: z.string().min(10),
      focus: z.tuple([z.number(), z.number()]).optional(),
    })
    .optional(),
  /** In short: what differs, a paragraph or two. */
  short: z.array(z.string().min(20)).min(1).max(3),
  accounts: z.object({
    matthew: GospelAccount,
    mark: GospelAccount,
    luke: GospelAccount,
    john: GospelAccount,
  }),
  views: z.array(GospelView).min(2).max(4),
  /** What is and isn't at stake, in a sentence or two. */
  stake: z.string().min(20).optional(),
  claims: z.array(Claim).default([]),
});
export type GospelDifference = z.infer<typeof GospelDifference>;

/**
 * "Four Gospels, one life" (content/four-gospels.json; MVP goal 14, Rob,
 * 2026-12-10): the four accounts side by side where they differ, with what
 * scholars say about why, each view at its strongest, and the reader left to
 * decide. Shaped like a debate page (docs/plans/debates.md).
 */
export const FourGospels = z.object({
  $comment: z.string().optional(),
  title: z.string().min(5).max(80),
  dek: z.string().min(20).max(260),
  short: z.array(z.string().min(20)).min(1).max(3),
  /** Why four tellings differ at all: the general reasons, before the cases. */
  why: z.object({
    title: z.string().min(3).max(80),
    body: z.array(z.string().min(20)).min(1).max(4),
    quotes: z.array(Quote).default([]),
    views: z.array(GospelView).min(2).max(4),
    claims: z.array(Claim).default([]),
  }),
  differences: z.array(GospelDifference).min(1),
  /** The closing question for the reader; no answer is "right". */
  decide: z.string().min(20),
  status: Status,
});
export type FourGospels = z.infer<typeof FourGospels>;
