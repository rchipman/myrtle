/**
 * Myrtle content schema — the knowledge graph's building blocks.
 *
 * Everything is written once and tagged; pages are views over the graph.
 * Evidence rules are enforced here (structural) and in scripts/validate (cross-file:
 * quotes match the Bible text, references exist, tags and source ids resolve).
 */
import { z } from "zod";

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

/** Verbatim quote; checked against data/bible/<translation> by the validator. 1–3 verses. */
export const Quote = z.object({
  ref: Ref,
  translation: Translation.default("BSB"),
  text: z.string().min(3),
});
export type Quote = z.infer<typeof Quote>;

// ---------- Entities ----------

export const EntityKind = z.enum(["person", "place", "object", "theme"]);
export type EntityKind = z.infer<typeof EntityKind>;

const entityBase = {
  id: Id,
  name: z.string().min(1),
  aliases: z.array(z.string()).default([]),
  summary: z.string().min(10).max(220), // the one line shown in tooltips
  portrait: Id.optional(), // id in content/art/portraits.json
  claims: z.array(Claim).default([]),
  tags: Tags.default(Tags.parse({})),
  status: Status,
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

// ---------- Books, arcs, ideas, quizzes ----------

export const GENRES = [
  "law",
  "history",
  "wisdom",
  "prophets",
  "gospels-acts",
  "letters",
  "apocalypse",
] as const;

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
  }),
  storyPlace: z.string(), // where it fits in the grand story
  readingMinutes: z.number().int().positive(),
  arcs: z.array(
    z.object({
      id: Id,
      title: z.string(),
      range: Ref,
      summary: z.string().optional(),
    }),
  ),
  tags: Tags.default(Tags.parse({})),
  status: Status,
});
export type Book = z.infer<typeof Book>;

export const KeyIdea = z.object({
  id: Id,
  book: Id,
  arc: Id,
  order: z.number().int().nonnegative(),
  title: z.string().min(3).max(90),
  /** The 2-minute version. */
  body: z.array(z.string().min(20)).min(1).max(5),
  /** "Go deeper" layer. */
  deeper: z.array(z.string().min(20)).default([]),
  quotes: z.array(Quote).min(1).max(3),
  whereToRead: z.array(Ref).min(1),
  claims: z.array(Claim).default([]),
  tags: Tags,
  status: Status,
});
export type KeyIdea = z.infer<typeof KeyIdea>;

export const QuizQuestion = z
  .object({
    id: Id,
    prompt: z.string().min(5),
    choices: z.array(z.string().min(1)).min(2).max(5),
    answer: z.number().int().nonnegative(),
    explanation: z.string().min(10),
    ref: Ref,
  })
  .refine((q) => q.answer < q.choices.length, "answer index is out of range");

export const Quiz = z.object({
  id: Id,
  idea: Id.optional(),
  book: Id,
  questions: z.array(QuizQuestion).min(1),
  status: Status,
});
export type Quiz = z.infer<typeof Quiz>;

// ---------- Art ----------

export const PortraitAsset = z.object({
  id: Id,
  entity: z.string().regex(/^(person|place|object|theme):[a-z0-9-]+$/),
  kind: EntityKind,
  source: z.string(),
  accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  accentName: z.string(),
  focus: z.tuple([z.number().min(0).max(1), z.number().min(0).max(1)]),
  review: z.enum(["pending", "approved", "rejected"]),
  notes: z.string().optional(),
});
export type PortraitAsset = z.infer<typeof PortraitAsset>;

/**
 * A 16:9 hero scene (content/art/scenes.json). One per era where we have one;
 * reused for the opening screen, era headers, session headers and share images.
 */
export const SceneAsset = z.object({
  id: Id,
  /** Story-ribbon era (src/lib/story.ts) this scene signs. */
  era: z.string(),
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
  review: z.enum(["pending", "approved", "rejected"]),
  notes: z.string().optional(),
});
export type SceneAsset = z.infer<typeof SceneAsset>;

export const SceneManifest = z.object({
  $comment: z.string().optional(),
  /** Scenes that rotate on the opening screen, in order. They share a calm area. */
  opening: z.array(Id).min(1).max(3),
  scenes: z.array(SceneAsset),
});
export type SceneManifest = z.infer<typeof SceneManifest>;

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
  status: Status,
});
export type DidYouKnow = z.infer<typeof DidYouKnow>;
