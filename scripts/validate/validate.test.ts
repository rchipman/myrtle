import { copyFileSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadContent } from "../../src/lib/content/load";
import { gradeLevel, lintParagraph } from "../../src/lib/content/style";
import { validate } from "./validate";

type Files = Record<string, unknown>;
const SOURCES = [
  {
    id: "src-a",
    title: "A source",
    author: "Someone",
    url: "https://example.org/a",
    accessed: "2026-12-05",
    type: "reference",
  },
];
const BOOK = {
  id: "ruth",
  osis: "Ruth",
  title: "Ruth",
  bigIdea: "A short book about loyal love in hard times.",
  genre: "history",
  context: {
    author: {
      text: "Unknown author.",
      certainty: "tradition",
      sources: ["src-a"],
    },
    date: {
      text: "Debated date.",
      certainty: "debated",
      sources: ["src-a"],
      positions: [
        { label: "Early", text: "An early date view.", sources: ["src-a"] },
        { label: "Late", text: "A later date view.", sources: ["src-a"] },
      ],
    },
  },
  storyPlace: "conquest-judges",
  readingMinutes: 10,
  arcs: [{ id: "one", title: "One", range: "Ruth 1", when: -1100 }],
  tags: { passages: ["Ruth 1"] },
  status: "draft",
};
const IDEA = {
  id: "loyal",
  book: "ruth",
  arc: "one",
  order: 1,
  title: "Loyalty",
  body: ["Ruth chose to stay with Naomi when she could have gone home."],
  quotes: [
    {
      ref: "Ruth 1:16",
      translation: "BSB",
      text: "wherever you go, I will go",
    },
  ],
  whereToRead: ["Ruth 1"],
  tags: { people: ["ruth"] },
  status: "draft",
};
const RUTH = {
  kind: "person",
  id: "ruth",
  name: "Ruth",
  placeholder: "woman",
  say: { respell: "ROOTH" },
  summary: "A Moabite widow who stayed with Naomi.",
  status: "draft",
};

function issuesFor(over: Files = {}, publicDir?: string, wholeLibrary = false) {
  const root = mkdtempSync(join(tmpdir(), "myrtle-content-"));
  const files: Files = {
    "sources.json": SOURCES,
    "people/ruth.json": RUTH,
    "books/ruth/book.json": BOOK,
    "books/ruth/ideas/loyal.json": IDEA,
    ...over,
  };
  for (const [p, body] of Object.entries(files)) {
    if (body === undefined) continue;
    mkdirSync(join(root, p, ".."), { recursive: true });
    writeFileSync(
      join(root, p),
      typeof body === "string" ? body : JSON.stringify(body),
    );
  }
  const { content, issues } = loadContent(root);
  return [...issues, ...validate(content, { publicDir, wholeLibrary })];
}
const only = (
  level: "error" | "warning",
  over: Files = {},
  publicDir?: string,
) =>
  issuesFor(over, publicDir)
    .filter((i) => i.level === level)
    .map((i) => `${i.path ?? ""}: ${i.message}`);
const run = (over: Files = {}, publicDir?: string) =>
  only("error", over, publicDir);
const warnings = (over: Files = {}) => only("warning", over);

describe("content validator", () => {
  it("wants a quiz file, and so a summary, for every chapter", () => {
    const missing = issuesFor({}, undefined, true).filter((i) =>
      i.message.includes("has no quiz file"),
    );
    expect(missing.map((i) => i.message)).toEqual(
      [1, 2, 3, 4].map((n) => `chapter ${n} has no quiz file, so no summary`),
    );
  });

  it("passes good content", () => expect(run()).toEqual([]));

  describe("collectible cards", () => {
    const CARD = {
      summary:
        "Ruth chose to stay with Naomi, binding herself to Naomi's people and God.",
      quote: 0,
    };
    const idea = (over: object) => ({
      "books/ruth/ideas/loyal.json": { ...IDEA, ...over },
    });
    it("accepts a card, and defaults its quote to the first", () => {
      const { quote, ...noIndex } = CARD;
      void quote;
      expect(run(idea({ card: CARD }))).toEqual([]);
      expect(run(idea({ card: noIndex }))).toEqual([]);
      expect(warnings(idea({ card: CARD }))).toEqual([]);
    });
    it("warns only when an approved idea has no card", () => {
      expect(warnings()).toEqual([]);
      expect(warnings(idea({ status: "approved" })).join()).toMatch(
        /card: an approved idea should have a collectible card/,
      );
      expect(warnings(idea({ status: "approved", card: CARD }))).toEqual([]);
    });
    it("rejects a quote index that doesn't exist", () => {
      expect(run(idea({ card: { ...CARD, quote: 1 } })).join()).toMatch(
        /card\.quote: no quote 1 \(the idea has 1\)/,
      );
    });
    it("rejects a card quote too long for the card face", () => {
      const text =
        "But Ruth replied: “Do not urge me to leave you or to turn from following you. For wherever you go, I will go, and wherever you live, I will live; your people will be my people, and your God will be my God. Where you die, I will die, and there I will be buried.";
      expect(text.length).toBeGreaterThan(220);
      const errs = run(
        idea({
          quotes: [{ ref: "Ruth 1:16-17", translation: "BSB", text }],
          card: CARD,
        }),
      ).join();
      expect(errs).toMatch(/card\.quote: quote 0 is \d+ characters/);
    });
    it("checks the summary's length and lints it like body text", () => {
      expect(run(idea({ card: { summary: "Too short." } })).join()).toMatch(
        /card\.summary/,
      );
      const errs = run(
        idea({
          card: {
            summary:
              "Ruth's choice obviously proves that loyalty matters more than anything else.",
          },
        }),
      ).join("\n");
      expect(errs).toMatch(/card\.summary: 'proves' overstates/);
      expect(errs).toMatch(/card\.summary: talks down/);
    });
  });

  it("rejects a quote that is not verbatim", () => {
    const errs = run({
      "books/ruth/ideas/loyal.json": {
        ...IDEA,
        quotes: [
          {
            ref: "Ruth 1:16",
            translation: "BSB",
            text: "whither thou goest, I will go",
          },
        ],
      },
    });
    expect(errs.join()).toMatch(/quotes\.0\.text: not verbatim BSB/);
  });
  it("accepts curly/straight quote and whitespace differences, and ellipses", () => {
    const text =
      'But Ruth replied: "Do not urge me to leave you …   your people will be my people';
    expect(
      run({
        "books/ruth/ideas/loyal.json": {
          ...IDEA,
          quotes: [{ ref: "Ruth 1:16", translation: "BSB", text }],
        },
      }),
    ).toEqual([]);
  });
  it("checks that speech spans are excerpts of the quote", () => {
    const quote = (speech: unknown) => ({
      "books/ruth/ideas/loyal.json": {
        ...IDEA,
        quotes: [{ ...IDEA.quotes[0], speech }],
      },
    });
    expect(run(quote([{ who: "god", text: "I will go" }]))).toEqual([]);
    expect(run(quote([{ who: "god", text: "I will stay" }])).join()).toMatch(
      /quotes\.0\.speech\.0\.text: “I will stay” is not an exact excerpt/,
    );
    expect(run(quote([{ who: "moses", text: "I will go" }])).join()).toMatch(
      /quotes\.0\.speech\.0\.who/,
    );
  });
  it("checks **emphasis** in body and deeper", () => {
    const body = (b: string[], deeper: string[] = []) => ({
      "books/ruth/ideas/loyal.json": { ...IDEA, body: b, deeper },
    });
    expect(run(body(["Ruth chose to **stay with Naomi**."]))).toEqual([]);
    expect(run(body(["Ruth chose to **stay with Naomi."])).join()).toMatch(
      /body\.0: unbalanced \*\* emphasis marker/,
    );
    expect(
      run(
        body(
          ["Ruth chose to stay with Naomi."],
          ["Then she **chose again, and stayed."],
        ),
      ).join(),
    ).toMatch(/deeper\.0: unbalanced/);
    expect(warnings(body(["Ruth **chose** to **stay**."])).join()).toMatch(
      /more than one bold phrase/,
    );
    expect(run(body(["**Ruth** chose to stay with Naomi."])).join()).toMatch(
      /body\.0: don.t bold the drop-cap opening/,
    );
  });
  it("checks KJV quotes against the KJV", () => {
    const ok = {
      ...IDEA,
      quotes: [
        {
          ref: "Ruth 1:16",
          translation: "KJV",
          text: "whither thou goest, I will go",
        },
      ],
    };
    expect(run({ "books/ruth/ideas/loyal.json": ok })).toEqual([]);
  });
  it("rejects references that do not exist", () => {
    const errs = run({
      "books/ruth/ideas/loyal.json": { ...IDEA, whereToRead: ["Ruth 5:1"] },
    });
    expect(errs.join()).toMatch(/whereToRead\.0: "Ruth 5:1" is not a valid/);
  });
  it("rejects a passage held inside another of the same idea", () => {
    const errs = run({
      "books/ruth/ideas/loyal.json": {
        ...IDEA,
        whereToRead: ["Ruth 1:1-22", "Ruth 1:16-17"],
      },
    });
    expect(errs.join()).toMatch(
      /whereToRead\.1: "Ruth 1:16-17" is inside "Ruth 1:1-22"/,
    );
    // overlapping but neither inside the other is fine
    expect(
      run({
        "books/ruth/ideas/loyal.json": {
          ...IDEA,
          whereToRead: ["Ruth 1:1-17", "Ruth 1:16-22"],
        },
      }),
    ).toEqual([]);
  });
  it("rejects unknown tags, sources, arcs and books", () => {
    const errs = run({
      "books/ruth/ideas/loyal.json": {
        ...IDEA,
        arc: "nope",
        tags: { people: ["orpah"] },
        claims: [
          {
            text: "Some claim here.",
            certainty: "consensus",
            sources: ["missing"],
          },
        ],
      },
    }).join("\n");
    expect(errs).toMatch(/arc: book "ruth" has no arc "nope"/);
    expect(errs).toMatch(/tags\.people\.0: unknown person "orpah"/);
    expect(errs).toMatch(/claims\.0\.sources\.0: unknown source "missing"/);
  });
  it("enforces certainty rules", () => {
    const errs = run({
      "books/ruth/ideas/loyal.json": {
        ...IDEA,
        claims: [
          { text: "No source at all.", certainty: "consensus" },
          {
            text: "One position only.",
            certainty: "debated",
            sources: ["src-a"],
            positions: [{ label: "Only", text: "A single view." }],
          },
          { text: "Scripture with no ref.", certainty: "scripture" },
        ],
      },
    }).join("\n");
    expect(errs).toMatch(/'consensus' claim must cite at least one source/);
    expect(errs).toMatch(/at least two positions/);
    expect(errs).toMatch(/must cite at least one passage/);
  });
  it("rejects duplicate ids and ids that don't match the file name", () => {
    expect(run({ "people/naomi.json": RUTH }).join("\n")).toMatch(
      /must match the file name[\s\S]*duplicate person id "ruth"/,
    );
  });
  it("rejects an entity filed in the wrong folder, an unknown era, and bad JSON", () => {
    const errs = run({
      "places/ruth.json": { ...RUTH },
      "books/ruth/book.json": { ...BOOK, storyPlace: "middle-ages" },
      "themes/broken.json": "{ nope",
    }).join("\n");
    expect(errs).toMatch(/must have kind "place"/);
    expect(errs).toMatch(/unknown era "middle-ages"/);
    expect(errs).toMatch(/invalid JSON/);
  });
  it("checks hero scenes and the opening rotation", () => {
    const scene = (id: string, over: object = {}) => ({
      id,
      era: "patriarchs",
      title: "A scene",
      alt: "A painted scene described for screen readers.",
      refs: ["Gen 15:5"],
      source: `docs/art/scenes/${id}.png`,
      focus: [0.5, 0.5],
      calm: "top-left",
      model: "pro",
      review: "approved",
      ...over,
    });
    const good = { opening: ["a", "b"], scenes: [scene("a"), scene("b")] };
    expect(run({ "art/scenes.json": good })).toEqual([]);
    const errs = run({
      "art/scenes.json": {
        opening: ["a", "b", "c", "missing"].slice(0, 3),
        scenes: [
          scene("a", { era: "middle-ages", refs: ["Gen 99:1"] }),
          scene("b", { calm: "top-right", review: "pending" }),
          scene("c", { calm: "none" }),
          scene("a"),
        ],
      },
    }).join("\n");
    expect(errs).toMatch(/duplicate scene id "a"/);
    expect(errs).toMatch(/unknown era "middle-ages"/);
    expect(errs).toMatch(/"Gen 99:1" is not a valid/);
    expect(errs).toMatch(/"b" is not approved/);
    expect(errs).not.toMatch(/calm area/);
  });
  it("checks Did you know? cards", () => {
    const FACT = {
      id: "loyal-fact",
      title: "Ruth stayed with Naomi",
      claim: {
        text: "Ruth stayed with Naomi.",
        certainty: "scripture",
        refs: ["Ruth 1:16"],
      },
      tags: { people: ["ruth"] },
      image: {
        src: "/art/ideas/ruth/sistine.webp",
        alt: "A painted lunette.",
        title: "Michelangelo, Salmon, Boaz, Obed",
        credit: "Public domain",
        sourceUrl: "https://commons.wikimedia.org/wiki/File:X.jpg",
        status: "draft",
      },
      from: "/bible/ruth/1",
      status: "draft",
    };
    expect(run({ "did-you-know/loyal-fact.json": FACT })).toEqual([]);
    const errs = run({
      "did-you-know/loyal-fact.json": { ...FACT, tags: { people: ["nobody"] } },
      "did-you-know/no-ref.json": {
        ...FACT,
        id: "no-ref",
        claim: { text: "No ref.", certainty: "scripture" },
      },
      "did-you-know/other.json": FACT,
      "did-you-know/linked.json": {
        ...FACT,
        id: "linked",
        reference: "no-such-entry",
      },
      "did-you-know/lost.json": {
        ...FACT,
        id: "lost",
        from: "/read/no-such-book/idea",
        image: { ...FACT.image, src: "/art/facts/missing.webp" },
      },
    }).join("\n");
    expect(errs).toMatch(/unknown Then & Now entry "no-such-entry"/);
    expect(errs).toMatch(
      /"\/read\/no-such-book\/idea" is not a page in Myrtle/,
    );
    expect(errs).toMatch(/image "\/art\/facts\/missing.webp" not found/);
    expect(errs).toMatch(/unknown person "nobody"/);
    expect(errs).toMatch(/must cite at least one passage/);
    expect(errs).toMatch(/must match the file name/);
  });
  it("warns on a book picture whose credit names no collection", () => {
    const art = (credit: string) => ({
      "art/books.json": {
        books: {
          ruth: {
            hero: {
              brief: "Ruth in the field.",
              image: {
                src: "/art/books/ruth/hero.webp",
                alt: "Reapers in a field.",
                title: "Nicolas Poussin, Summer (Ruth and Boaz)",
                credit,
                sourceUrl: "https://commons.wikimedia.org/wiki/File:X.jpg",
                status: "draft",
              },
            },
          },
        },
      },
    });
    for (const bare of ["Public domain", "Public domain (CC0), cropped"])
      expect(warnings(art(bare)).join()).toMatch(
        /ruth\.hero\.image\.credit: .* names no collection/,
      );
    for (const named of [
      "Louvre, Paris. Public domain",
      "Photo: Jane Doe, CC BY-SA 4.0",
    ])
      expect(warnings(art(named)).join()).not.toMatch(/names no collection/);
    // the swap shown when nudity is hidden carries its own credit
    const files = art("Louvre, Paris. Public domain");
    const image = files["art/books.json"].books.ruth.hero.image;
    const swapped = (credit: string) => ({
      "art/books.json": {
        books: {
          ruth: {
            hero: {
              brief: "Ruth in the field.",
              image: {
                ...image,
                nudity: true,
                swap: {
                  ...image,
                  src: "/art/books/ruth/hero-swap.webp",
                  credit,
                },
              },
            },
          },
        },
      },
    });
    expect(warnings(swapped("Public domain, cropped")).join()).toMatch(
      /ruth\.hero\.image\.swap\.credit: .* names no collection/,
    );
    expect(
      warnings(swapped("Louvre, Paris. Public domain, cropped")).join(),
    ).not.toMatch(/names no collection/);
  });
  describe("pictures with nudity", () => {
    const IMAGE = {
      src: "/art/ideas/mark/cranach-children.webp",
      alt: "Mothers bring babies to Jesus.",
      title: "Lucas Cranach the Elder, Christ Blessing the Children",
      credit: "Public domain",
      sourceUrl: "https://commons.wikimedia.org/wiki/File:X.jpg",
      status: "draft",
    };
    const SWAP = {
      ...IMAGE,
      src: "/art/ideas/mark/cranach-children-swap.webp",
      alt: "Children in red and green reach up to the grown-ups.",
      title: "Lucas Cranach the Elder, Christ Blessing the Children (detail)",
      credit: "Public domain, cropped",
    };
    const fact = (image: object) => ({
      "did-you-know/kids.json": {
        id: "kids",
        title: "Jesus blessed the children",
        claim: {
          text: "Jesus blessed the children.",
          certainty: "scripture",
          refs: ["Mark 10:16"],
        },
        tags: {},
        image,
        from: "/bible/ruth/1",
        status: "draft",
      },
    });
    const errsFor = (image: object) => run(fact(image)).join("\n");

    it("accepts an artwork with nudity and its swap, and one without either", () => {
      expect(run(fact({ ...IMAGE, nudity: true, swap: SWAP }))).toEqual([]);
      expect(run(fact(IMAGE))).toEqual([]);
    });
    it("needs a swap for nudity, and a swap only for nudity", () => {
      expect(errsFor({ ...IMAGE, nudity: true })).toMatch(
        /image\.swap: an artwork marked nudity: true needs a swap/,
      );
      expect(errsFor({ ...IMAGE, swap: SWAP })).toMatch(
        /a swap is only for an artwork marked nudity: true/,
      );
    });
    it("checks the swap's file, licence and own nudity", () => {
      const nude = { ...IMAGE, nudity: true };
      expect(
        errsFor({
          ...nude,
          swap: { ...SWAP, src: "/art/ideas/mark/missing-swap.webp" },
        }),
      ).toMatch(
        /image\.swap\.src: image "\/art\/ideas\/mark\/missing-swap.webp" not found/,
      );
      expect(
        errsFor({
          ...nude,
          swap: { ...SWAP, credit: "Photo: Someone, CC BY-NC 4.0" },
        }),
      ).toMatch(/image\.swap\.credit: .* doesn't name an open licence/);
      expect(errsFor({ ...nude, swap: { ...SWAP, nudity: true } })).toMatch(
        /a swap can't have nudity or a swap of its own/,
      );
      expect(errsFor({ ...nude, swap: { ...SWAP, src: IMAGE.src } })).toMatch(
        /the swap must be a different picture/,
      );
    });
    it("checks every picture's licence", () => {
      expect(errsFor({ ...IMAGE, credit: "Getty Images" })).toMatch(
        /image\.credit: "Getty Images" doesn't name an open licence/,
      );
    });
  });
  it("checks Then & Now entries", () => {
    const CUBIT = {
      id: "cubit",
      kind: "length",
      term: "cubit",
      forms: ["cubits"],
      summary:
        "Elbow to fingertip: about 45 cm, or about 52 cm for the long cubit.",
      body: [
        "A cubit is the length from the elbow to the tip of the middle finger.",
      ],
      modern: { quantity: "length", min: 0.44, max: 0.52, assumed: 0.45 },
      refs: ["Gen 6:15"],
      claims: [
        {
          text: "The common cubit was about 45 cm.",
          certainty: "consensus",
          sources: ["src-a"],
        },
      ],
      status: "draft",
    };
    expect(run({ "reference/cubit.json": CUBIT })).toEqual([]);
    const errs = run({
      "reference/cubit.json": CUBIT,
      "reference/span.json": {
        ...CUBIT,
        id: "span",
        term: "span",
        forms: [],
        modern: { ...CUBIT.modern, assumed: 0.6 },
      },
      "reference/ell.json": {
        ...CUBIT,
        id: "ell",
        term: "ell",
        forms: ["cubits"],
        refs: ["Gen 99:1"],
      },
    }).join("\n");
    expect(errs).toMatch(/assumed must lie between/);
    expect(errs).toMatch(/"cubits" is already a form of "cubit"/);
    expect(errs).toMatch(/"Gen 99:1" is not a valid scripture reference/);
  });
  it("checks deep dives and their awards", () => {
    const Q = {
      id: "q1",
      prompt: "Who stayed with Naomi?",
      choices: ["Ruth", "Orpah"],
      answer: 0,
      explanation: "Ruth stayed; Orpah went home.",
      ref: "Ruth 1:16",
    };
    const section = (id: string, lens: string, extra = {}) => ({
      id,
      lens,
      title: `About ${id}`,
      body: ["Ruth chose to stay with Naomi when she could have gone home."],
      questions: [{ ...Q, id: `${id}-q` }],
      ...extra,
    });
    const TIMELINE = {
      ends: "today",
      events: [
        {
          year: -1100,
          when: "Judges era",
          title: "Ruth stays",
          text: "Ruth goes with Naomi to Bethlehem.",
          certainty: "scripture",
          refs: ["Ruth 1:16"],
        },
        {
          year: -1000,
          when: "c. 1000 BC",
          title: "David is born",
          text: "Her great-grandson becomes king.",
          certainty: "scripture",
          refs: ["Ruth 4:17"],
        },
        {
          year: 1500,
          when: "1500s",
          title: "Painted often",
          text: "Painters return to her story often.",
          certainty: "consensus",
          sources: ["src-a"],
        },
        {
          year: 2026,
          when: "Today",
          title: "Read at Shavuot",
          text: "Her book is read at the feast of weeks.",
          certainty: "consensus",
          sources: ["src-a"],
        },
      ],
    };
    const DIVE = {
      id: "ruth",
      entity: "person:ruth",
      dek: "A Moabite widow whose loyalty changed a family's story.",
      hero: { brief: "Ruth gleaning barley at the edge of a field." },
      sections: [
        section("story", "biblical", {
          quotes: [
            {
              ref: "Ruth 1:16",
              translation: "BSB",
              text: "wherever you go, I will go",
            },
          ],
          ideas: ["ruth/loyal"],
        }),
        section("history", "historical", {
          timeline: TIMELINE,
          claims: [
            {
              text: "A claim with a source.",
              certainty: "consensus",
              sources: ["src-a"],
            },
          ],
        }),
        section("map", "geographical"),
        section("since", "impact"),
      ],
      status: "draft",
    };
    const AWARD = {
      id: "deep-dive-ruth",
      title: "Gleaner",
      kind: "deep-dive",
      rule: { type: "deep-dive-complete", dive: "ruth" },
      summary: "Answer every question in the Ruth deep dive right.",
      meaning: ["Ruth went further than she had to."],
      status: "draft",
    };
    expect(
      run({
        "deep-dives/ruth.json": DIVE,
        "journey/awards.json": [AWARD],
      }),
    ).toEqual([]);

    const errs = run({
      "deep-dives/ruth.json": {
        ...DIVE,
        entity: "person:orpah",
        sections: [
          DIVE.sections[0],
          { ...DIVE.sections[1], id: "story" },
          section("map", "geographical", {
            place: "atlantis",
            journey: "nowhere",
            ideas: ["ruth/missing"],
            questions: [{ ...Q, id: "story-q" }],
          }),
          section("more", "biblical"),
        ],
      },
      "journey/awards.json": [
        {
          ...AWARD,
          id: "dive-a",
          rule: { type: "deep-dive-complete", dive: "jonah" },
        },
        { ...AWARD, id: "dive-b", kind: "book" },
      ],
    }).join("\n");
    expect(errs).toMatch(/unknown entity "person:orpah"/);
    expect(errs).toMatch(/no section looks at it through the impact lens/);
    expect(errs).toMatch(/duplicate section id "story"/);
    expect(errs).toMatch(/duplicate question id "story-q"/);
    expect(errs).toMatch(/unknown place "atlantis"/);
    expect(errs).toMatch(/unknown journey "nowhere"/);
    expect(errs).toMatch(/unknown idea "ruth\/missing"/);
    expect(errs).toMatch(/unknown deep dive "jonah"/);
    expect(errs).toMatch(/kind "book" doesn't match rule "deep-dive-complete"/);
    // dive-b is the only award for "ruth", so it still counts as its one award
    expect(errs).not.toMatch(/needs exactly one award/);
    expect(run({ "deep-dives/ruth.json": DIVE }).join("\n")).toMatch(
      /needs exactly one award with rule deep-dive-complete \(found 0\)/,
    );

    // a dive in sittings earns a weaving: a dye, and a sign for each sitting
    const sitting = (id: string, sections: string[], more = {}) => ({
      id,
      title: id,
      minutes: 9,
      question: "What did Ruth leave behind?",
      bridge: "From the road to the field.",
      hero: DIVE.hero,
      sign: "tent",
      sections,
      ...more,
    });
    const woven = (dye: object, more = {}) =>
      run({
        "deep-dives/ruth.json": {
          ...DIVE,
          ...dye,
          sittings: [
            sitting("the-story", ["story", "history"]),
            sitting("the-land", ["map", "since"], more),
          ],
        },
        "journey/awards.json": [AWARD],
      });
    expect(woven({ dye: "madder" })).toEqual([]);
    expect(woven({}).join("\n")).toMatch(
      /dye: a dive in sittings earns a weaving/,
    );
    expect(woven({ dye: "madder" }, { sign: undefined }).join("\n")).toMatch(
      /sittings\W+1\W+sign/,
    );

    // a timeline in order, up to today unless lost; art scenes must exist
    const tl = TIMELINE;
    const withTimeline = (timeline: typeof tl, extra = {}) => ({
      ...DIVE,
      ...extra,
      sections: DIVE.sections.map((x, i) => (i === 1 ? { ...x, timeline } : x)),
    });
    const timelineErrs = run({
      "deep-dives/ruth.json": withTimeline(
        {
          ends: "today",
          events: [
            tl.events[1],
            tl.events[0],
            tl.events[2],
            { ...tl.events[2], year: 1600 },
          ],
        },
        { hero: { ...DIVE.hero, scene: "scene-nowhere" } },
      ),
      "journey/awards.json": [AWARD],
    }).join("\n");
    expect(timelineErrs).toMatch(/unknown scene "scene-nowhere"/);
    expect(timelineErrs).toMatch(/"Ruth stays" is out of order/);
    expect(timelineErrs).toMatch(/must come up to modern times/);
    const early = tl.events.slice(0, 2);
    expect(
      run({
        "deep-dives/ruth.json": withTimeline({
          ends: "lost",
          events: [
            ...early,
            ...early.map((e, k) => ({ ...e, year: -900 + k })),
          ],
        }),
        "journey/awards.json": [AWARD],
      }),
    ).toEqual([]);

    // a family tree: someone who married in hangs beside a spouse
    const person = (id: string, more = {}) => ({
      id,
      name: id,
      text: `A line about ${id} in the family.`,
      ...more,
    });
    const withTree = (people: object[]) => ({
      ...DIVE,
      sections: DIVE.sections.map((x, i) =>
        i === 0
          ? {
              ...x,
              inserts: [{ kind: "tree", after: 1, title: "Kin", people }],
            }
          : x,
      ),
    });
    const family = [
      person("elimelech"),
      person("naomi", { spouse: "elimelech" }),
      person("mahlon", { parent: "elimelech" }),
      person("ruth", { spouse: "mahlon" }),
    ];
    expect(
      run({
        "deep-dives/ruth.json": withTree(family),
        "journey/awards.json": [AWARD],
      }),
    ).toEqual([]);
    const treeErrs = run({
      "deep-dives/ruth.json": withTree([
        ...family,
        person("orpah", { spouse: "chilion" }),
        person("boaz", { parent: "elimelech", spouse: "naomi" }),
        person("obed", { spouse: "naomi" }),
        person("kilion", { parent: "naomi" }),
      ]),
      "journey/awards.json": [AWARD],
    }).join("\n");
    expect(treeErrs).toMatch(/spouse: unknown "chilion"/);
    expect(treeErrs).toMatch(/set parent or spouse, not both/);
    expect(treeErrs).toMatch(/set spouse on the one who married in only/);
    // the tree draws a spouse's button only, so a child under them would vanish
    expect(treeErrs).toMatch(/people\.7\.parent.*married in/);
  });

  it("checks journey stations and awards", () => {
    const STATION = {
      id: "bethlehem",
      order: 1,
      place: "Bethlehem",
      headline: "A small town",
      traveler: "Wanderer",
      era: "conquest-judges",
      xp: 0,
      text: "Ruth and Naomi arrive in Bethlehem at the start of the barley harvest.",
      refs: ["Ruth 1:22"],
      quote: {
        ref: "Ruth 1:16",
        translation: "BSB",
        text: "wherever you go, I will go",
      },
      status: "draft",
    };
    const AWARD = {
      id: "ruth-complete",
      title: "The gleaner's sheaf",
      kind: "book",
      rule: { type: "book-complete", book: "ruth" },
      summary: "Read every key idea in Ruth.",
      reflect: "Where might small faithfulness matter for you?",
      meaning: ["Ruth gathered grain the harvesters left behind."],
      status: "draft",
    };
    const STREAK = {
      ...AWARD,
      id: "seven-days",
      kind: "habit",
      rule: { type: "streak", days: 7 },
    };
    expect(
      run({
        "journey/stations.json": [
          STATION,
          { ...STATION, id: "moab", order: 2, xp: 50 },
        ],
        "journey/awards.json": [AWARD, STREAK],
      }),
    ).toEqual([]);
    const errs = run({
      "journey/stations.json": [
        { ...STATION, xp: 10 },
        {
          ...STATION,
          id: "moab",
          order: 3,
          xp: 5,
          era: "nowhere",
          portrait: "nobody",
          quote: { ...STATION.quote, text: "wherever you run, I will run" },
        },
      ],
      "journey/awards.json": [
        { ...AWARD, rule: { type: "book-complete", book: "hezekiah" } },
        { ...STREAK, kind: "book" },
      ],
    }).join("\n");
    expect(errs).toMatch(/the first station must need 0 XP/);
    expect(errs).toMatch(/station "moab" should be number 2/);
    expect(errs).toMatch(/must need more XP than "bethlehem"/);
    expect(errs).toMatch(/unknown era "nowhere"/);
    expect(errs).toMatch(/unknown portrait "nobody"/);
    expect(errs).toMatch(/not verbatim BSB Ruth 1:16/);
    expect(errs).toMatch(/unknown book "hezekiah"/);
    expect(errs).toMatch(/kind "book" doesn't match rule "streak"/);
    const MARK = {
      ...AWARD,
      id: "ruth-read",
      kind: "bookmark",
      rule: { type: "bible-book", book: "ruth" },
    };
    const arc = (from: number, to: number) => ({
      ...MARK,
      id: `ruth-${from}-${to}`,
      rule: { type: "bible-arc", book: "ruth", from, to },
    });
    expect(
      run({ "journey/awards.json": [MARK, arc(1, 2), arc(3, 4)] }),
    ).toEqual([]);
    const marks = run({
      "journey/awards.json": [
        MARK,
        { ...MARK, id: "again" },
        { ...MARK, id: "nope", rule: { type: "bible-book", book: "hezekiah" } },
        { ...MARK, id: "quiet", reflect: undefined },
        arc(1, 1),
        arc(3, 3),
      ],
    }).join("\n");
    expect(marks).toMatch(/ruth needs exactly one bookmark \(found 3\)/);
    expect(marks).toMatch(/unknown book "hezekiah"/);
    expect(marks).toMatch(/a bookmark needs its reflection question/);
    expect(marks).toMatch(/an arc needs at least two chapters/);
    expect(marks).toMatch(/arcs should continue at chapter 2, not 3/);
    expect(marks).toMatch(/arcs should end at chapter 4, not 3/);
    expect(
      run({
        "journey/awards.json": [MARK, { ...arc(1, 4), kind: "book" }],
      }).join("\n"),
    ).toMatch(/kind "book" doesn't match rule "bible-arc"/);
    const missing = issuesFor(
      { "journey/awards.json": [MARK] },
      undefined,
      true,
    )
      .map((i) => i.message)
      .join("\n");
    expect(missing).toMatch(/genesis needs exactly one bookmark \(found 0\)/);
    expect(missing).not.toMatch(/^ruth needs/m);
    expect(
      run({ "journey/stations.json": [{ ...STATION, traveler: "Wizard" }] })
        .length,
    ).toBeGreaterThan(0);
  });
  it("checks Beyond eras, their ideas, quotes and quizzes, and lets a path use them", () => {
    const PD = {
      id: "pd-text",
      title: "An old translation",
      author: "A translator",
      url: "https://example.org/pd",
      accessed: "2026-12-06",
      type: "primary",
      license: "Public domain",
    };
    const ERA = {
      id: "early-church",
      title: "The early church",
      span: "AD 100–500",
      summary: "From the apostles' students to the councils.",
      order: 3,
      story: "early-church",
      status: "draft",
    };
    const BIDEA = {
      id: "which-books",
      era: "early-church",
      order: 1,
      title: "Which books?",
      body: ["Churches compared the lists of books they read aloud."],
      quotes: [
        {
          kind: "writing",
          text: "Let no one add to these.",
          who: "Athanasius",
          work: "Festal Letter 39",
          source: "pd-text",
        },
        { ref: "Ruth 1:16", text: "wherever you go, I will go" },
      ],
      tags: { people: ["ruth"] },
      status: "draft",
    };
    const BQUIZ = {
      id: "which-books-quiz",
      era: "early-church",
      idea: "which-books",
      questions: [
        {
          id: "q1",
          prompt: "Who listed the 27 books in 367?",
          choices: ["Athanasius", "Jerome"],
          answer: 0,
          explanation: "Athanasius named them in a letter.",
        },
      ],
      status: "draft",
    };
    const PATH = {
      id: "bible-story",
      title: "How we got the Bible",
      summary: "A test path into Beyond.",
      kind: "topic",
      sessions: [
        {
          id: "b1",
          title: "Which books?",
          era: "early-church",
          recap: "Last time the letters were copied and shared.",
          ideas: ["which-books", "loyal"],
          quizzes: ["which-books-quiz"],
          minutes: 15,
        },
      ],
      status: "draft",
    };
    const base = {
      "sources.json": [...SOURCES, PD],
      "beyond/early-church/era.json": ERA,
      "beyond/early-church/ideas/which-books.json": BIDEA,
      "beyond/early-church/quizzes/which-books-quiz.json": BQUIZ,
      "paths/bible-story.json": PATH,
    };
    expect(run(base)).toEqual([]);
    const errs = run({
      ...base,
      "sources.json": [...SOURCES, { ...PD, license: "All rights reserved" }],
      "beyond/early-church/era.json": { ...ERA, story: "nowhere" },
      "beyond/early-church/ideas/which-books.json": {
        ...BIDEA,
        era: "middle-ages",
        quotes: [{ ...BIDEA.quotes[0], person: "nobody" }],
      },
      "beyond/early-church/quizzes/which-books-quiz.json": {
        ...BQUIZ,
        questions: [{ ...BQUIZ.questions[0], ref: "Nowhere 9:9" }],
      },
    }).join("\n");
    expect(errs).toMatch(/isn't marked public domain/);
    expect(errs).toMatch(/unknown story era "nowhere"/);
    expect(errs).toMatch(/unknown Beyond era "middle-ages"/);
    expect(errs).toMatch(/unknown person "nobody"/);
    expect(errs).toMatch(/"Nowhere 9:9" is not a valid/);
    // A Bible quote in a Beyond idea is still checked word for word.
    expect(
      run({
        ...base,
        "beyond/early-church/ideas/which-books.json": {
          ...BIDEA,
          quotes: [{ ref: "Ruth 1:16", text: "wherever you roam" }],
        },
      }).join("\n"),
    ).toMatch(/quotes\.0/);
    // Idea ids are shared with the books'.
    expect(
      run({
        ...base,
        "beyond/early-church/ideas/loyal.json": { ...BIDEA, id: "loyal" },
      }).join("\n"),
    ).toMatch(/duplicate idea id "loyal"/);
  });

  it("checks paths and sessions", () => {
    const QUIZ = {
      id: "loyal-quiz",
      idea: "loyal",
      book: "ruth",
      questions: [
        {
          id: "q1",
          prompt: "Who stayed with Naomi?",
          choices: ["Ruth", "Orpah"],
          answer: 0,
          explanation: "Ruth refused to leave.",
          ref: "Ruth 1:16",
        },
      ],
      status: "draft",
    };
    const SESSION = {
      id: "s1",
      title: "Loyal love",
      era: "conquest-judges",
      recap: "Last time we met the judges and a land in trouble.",
      ideas: ["loyal"],
      seeIt: {
        ref: "Ruth 1:1",
        caption: "From Bethlehem across the Jordan to Moab.",
      },
      spotlight: { kind: "person", id: "ruth" },
      quizzes: ["loyal-quiz"],
      minutes: 15,
    };
    const PATH = {
      id: "pilot",
      title: "Pilot",
      summary: "A short test path.",
      kind: "short",
      sessions: [SESSION],
      status: "draft",
    };
    const base = { "books/ruth/quizzes/loyal-quiz.json": QUIZ };
    expect(run({ ...base, "paths/pilot.json": PATH })).toEqual([]);
    const errs = run({
      ...base,
      "paths/pilot.json": {
        ...PATH,
        status: "approved",
        sessions: [
          {
            ...SESSION,
            era: "nowhere",
            quizzes: ["nope"],
            spotlight: { kind: "place", id: "atlantis" },
          },
          { ...SESSION, ideas: ["missing"] },
        ],
      },
    }).join("\n");
    expect(errs).toMatch(/unknown era "nowhere"/);
    expect(errs).toMatch(/unknown quiz "nope"/);
    expect(errs).toMatch(/unknown place "atlantis"/);
    expect(errs).toMatch(/duplicate session "s1"/);
    expect(errs).toMatch(/unknown key idea "missing"/);
    expect(errs).toMatch(/published session "s1" uses draft key idea "loyal"/);
    expect(errs).toMatch(/published session "s1" uses draft quiz "loyal-quiz"/);
    expect(errs).toMatch(/published session "s1" uses draft person "ruth"/);

    // Session ids are shared by every path; a path award names a real path.
    const AWARD = {
      id: "pilot-walked",
      title: "Pilot walked",
      kind: "path",
      rule: { type: "path-complete", path: "pilot" },
      summary: "Walk every session of the pilot path.",
      meaning: ["Every session of the pilot path is complete."],
      status: "draft",
    };
    const two = {
      ...base,
      "paths/pilot.json": PATH,
      "paths/other.json": { ...PATH, id: "other", title: "Other" },
    };
    expect(run(two).join("\n")).toMatch(/duplicate session "s1"/);
    expect(
      run({
        ...base,
        "paths/pilot.json": PATH,
        "journey/awards.json": [AWARD],
      }),
    ).toEqual([]);
    const bad = run({
      ...base,
      "paths/pilot.json": PATH,
      "journey/awards.json": [
        { ...AWARD, rule: { type: "path-complete", path: "nowhere" } },
        { ...AWARD, id: "wrong-kind", kind: "book" },
      ],
    }).join("\n");
    expect(bad).toMatch(/unknown path "nowhere"/);
    expect(bad).toMatch(/kind "book" doesn't match rule "path-complete"/);
  });
  it("lets a session in an approved path stay a draft", () => {
    const QUIZ = {
      id: "loyal-quiz",
      idea: "loyal",
      book: "ruth",
      questions: [
        {
          id: "q1",
          prompt: "Who stayed with Naomi?",
          choices: ["Ruth", "Orpah"],
          answer: 0,
          explanation: "Ruth refused to leave.",
          ref: "Ruth 1:16",
        },
      ],
      status: "draft",
    };
    const session = (status?: string) => ({
      id: "s1",
      title: "Loyal love",
      era: "conquest-judges",
      recap: "Last time we met the judges and a land in trouble.",
      ideas: ["loyal"],
      quizzes: ["loyal-quiz"],
      minutes: 15,
      ...(status ? { status } : {}),
    });
    const path = (s: object, status = "approved") => ({
      "books/ruth/quizzes/loyal-quiz.json": QUIZ,
      "paths/pilot.json": {
        id: "pilot",
        title: "Pilot",
        summary: "A short test path.",
        kind: "short",
        sessions: [s],
        status,
      },
    });
    expect(run(path(session("draft")))).toEqual([]);
    expect(run(path(session()))).not.toEqual([]);
    // A draft path keeps every session a draft, whatever the session says.
    expect(run(path(session("approved"), "draft"))).toEqual([]);
  });
  it("holds a session's own facts from outside the Bible to sourced claims", () => {
    const QUIZ = {
      id: "loyal-quiz",
      idea: "loyal",
      book: "ruth",
      questions: [
        {
          id: "q1",
          prompt: "Who stayed with Naomi?",
          choices: ["Ruth", "Orpah"],
          answer: 0,
          explanation: "Ruth refused to leave.",
          ref: "Ruth 1:16",
        },
      ],
      status: "approved",
    };
    const SESSION = {
      id: "s1",
      title: "Loyal love",
      era: "conquest-judges",
      recap: "Ruth's story is set some eleven centuries before Jesus.",
      ideas: ["loyal"],
      seeIt: {
        caption: "Moab, across the Dead Sea, about fifty miles from Bethlehem.",
      },
      reflect: "Who has stayed with you when it would have been easier to go?",
      quizzes: ["loyal-quiz"],
      minutes: 15,
    };
    const CLAIM = {
      text: "The judges' era is usually dated to about 1200 to 1050 BC.",
      certainty: "consensus",
      sources: ["src-a"],
      section: "recap",
    };
    const path = (s: object, status = "draft") => ({
      "books/ruth/quizzes/loyal-quiz.json": QUIZ,
      "paths/pilot.json": {
        id: "pilot",
        title: "Pilot",
        summary: "A short test path.",
        kind: "short",
        sessions: [s],
        status,
      },
    });
    // A draft session is warned, field by field; its reflect question is clean.
    const warned = warnings(path(SESSION))
      .filter((w) => w.includes("outside the Bible"))
      .join("\n");
    expect(warned).toMatch(/sessions\.0\.recap: .*“eleven centuries”/);
    expect(warned).toMatch(
      /sessions\.0\.seeIt\.caption: .*“about fifty miles”/,
    );
    expect(warned).not.toMatch(/reflect/);
    // A claim naming the field backs it.
    const backed = warnings(
      path({
        ...SESSION,
        claims: [CLAIM, { ...CLAIM, section: "seeIt" }],
      }),
    ).filter((w) => w.includes("outside the Bible"));
    expect(backed).toEqual([]);
    // Once published, an unbacked field is an error.
    const IDEA_OK = { ...IDEA, status: "approved" };
    const RUTH_OK = { ...RUTH, status: "approved" };
    const live = {
      ...path(SESSION, "approved"),
      "books/ruth/ideas/loyal.json": IDEA_OK,
      "people/ruth.json": RUTH_OK,
    };
    expect(run(live).join("\n")).toMatch(
      /sessions\.0\.recap: reads like a fact from outside the Bible/,
    );
    // Session claims follow the key ideas' rules, and name a real field.
    expect(
      run(path({ ...SESSION, claims: [{ ...CLAIM, sources: [] }] })).join("\n"),
    ).toMatch(/a 'consensus' claim must cite at least one source/);
    const errs = run(
      path({
        ...SESSION,
        claims: [
          { ...CLAIM, sources: ["nowhere"] },
          { ...CLAIM, section: undefined },
          { ...CLAIM, section: "title" },
          {
            ...CLAIM,
            certainty: "scripture",
            sources: [],
            refs: ["Ruth 9:99"],
          },
        ],
      }),
    ).join("\n");
    expect(errs).toMatch(/claims\.0\.sources\.0: unknown source "nowhere"/);
    expect(errs).toMatch(/claims\.1\.section: name the field this claim backs/);
    expect(errs).toMatch(/claims\.2\.section: "title" is not a session field/);
    expect(errs).toMatch(/claims\.3\.refs\.0: "Ruth 9:99" is not a valid/);
  });
  it("checks arcs, side stops, the when and world lines and stamps", () => {
    const STOP = {
      id: "s1",
      title: "Elsewhere",
      era: "conquest-judges",
      recap: "Last time we met the judges and a land in trouble.",
      ideas: ["loyal"],
      minutes: 15,
    };
    const pilot = (extra: object) => ({
      "paths/pilot.json": {
        id: "pilot",
        title: "Pilot",
        summary: "A short test path.",
        kind: "short",
        sessions: [STOP],
        status: "draft",
        ...extra,
      },
    });
    const errs = run(
      pilot({
        arcs: [{ id: "a1", title: "Arc one", award: "no-such-award" }],
        sessions: [{ ...STOP, arc: "a9" }],
        sideStops: [
          {
            ...STOP,
            id: "s2",
            after: "nowhere",
            stamp: { place: "Moab", drawing: "/art/stamps/missing.svg" },
          },
          { ...STOP, id: "s1", after: "s1" },
        ],
      }),
    ).join("\n");
    expect(errs).toMatch(/arcs\.0\.award: unknown award "no-such-award"/);
    expect(errs).toMatch(/sessions\.0\.arc: unknown arc "a9"/);
    expect(errs).toMatch(/sideStops\.0\.after: "nowhere" is not a session/);
    expect(errs).toMatch(/sideStops\.0\.stamp\.drawing: drawing .* not found/);
    expect(errs).toMatch(/sideStops\.1\.id: duplicate session "s1"/);
    // The when and world lines are checked for outside facts like the recap.
    const warned = warnings(
      pilot({
        sideStops: [
          {
            ...STOP,
            id: "s2",
            after: "s1",
            when: "About 1100 BC",
            world: "Archaeologists have found many four-room houses here.",
          },
        ],
      }),
    ).join("\n");
    expect(warned).toMatch(/sideStops\.0\.when: .*“1100 BC”/);
    expect(warned).toMatch(/sideStops\.0\.world: .*“Archaeologists”/);
  });
  it("warns on an idea's uncited outside fact, not a cited or backed one", () => {
    const idea = (over: object) => ({
      "books/ruth/ideas/loyal.json": { ...IDEA, ...over },
    });
    const dated = "Ruth's town was settled around 1200 BC.";
    expect(warnings(idea({ body: [dated] })).join()).toMatch(
      /body\.0: reads like a fact from outside the Bible \(“1200 BC”\)/,
    );
    expect(warnings(idea({ deeper: [`${dated}[^src-a]`] })).join()).not.toMatch(
      /outside the Bible/,
    );
    const claim = {
      text: "The town dates to about 1200 BC.",
      certainty: "consensus",
      sources: ["src-a"],
    };
    expect(
      warnings(idea({ body: [dated], claims: [claim] })).join(),
    ).not.toMatch(/outside the Bible/);
  });
  it("warns about ideas on no path, once there is a path", () => {
    expect(warnings()).toEqual([]);
    const PATH = {
      id: "pilot",
      title: "Pilot",
      summary: "A short test path.",
      kind: "short",
      sessions: [
        {
          id: "s1",
          title: "Elsewhere",
          era: "conquest-judges",
          recap: "Last time we met the judges and a land in trouble.",
          ideas: ["loyal"],
          minutes: 15,
        },
      ],
      status: "draft",
    };
    expect(warnings({ "paths/pilot.json": PATH })).toEqual([]);
    const IDEA2 = { ...IDEA, id: "glean", title: "Gleaning" };
    expect(
      warnings({
        "paths/pilot.json": PATH,
        "books/ruth/ideas/glean.json": IDEA2,
      }).join("\n"),
    ).toMatch(/1 key idea is on no path: glean/);
  });
  it("checks idea-card tiles", () => {
    // Placeholder tiles for the fixture Ruth idea: a crop of a real portrait,
    // written to a throwaway public/ folder (never into the real one).
    const pub = mkdtempSync(join(tmpdir(), "myrtle-public-"));
    mkdirSync(join(pub, "art/cards/ruth"), { recursive: true });
    copyFileSync(
      join(process.cwd(), "public/art/portraits/sketch-ruth-bust.webp"),
      join(pub, "art/cards/ruth/loyal-1.webp"),
    );
    // The fixture book's own sketch, which every book needs.
    mkdirSync(join(pub, "art/covers/sketch/books"), { recursive: true });
    copyFileSync(
      join(process.cwd(), "public/art/covers/sketch/books/ruth.webp"),
      join(pub, "art/covers/sketch/books/ruth.webp"),
    );
    const tile = (n: number, over: object = {}) => ({
      src: `/art/cards/ruth/loyal-${n}.webp`,
      alt: "Ruth gathering barley at the edge of a field.",
      status: "draft",
      prompt: "A 2×2 sheet of medallion paintings for the idea.",
      model: "gemini-3-pro-image",
      ...over,
    });
    expect(
      run({ "art/cards.json": { ideas: { "ruth/loyal": [tile(1)] } } }, pub),
    ).toEqual([]);

    const errs = run(
      {
        "art/cards.json": {
          ideas: {
            "ruth/loyal": [tile(1), tile(2), tile(1)],
            "ruth/missing": [tile(1, { src: "/art/cards/ruth/other.webp" })],
            "genesis/loyal": [tile(3)],
          },
        },
      },
      pub,
    ).join("\n");
    expect(errs).toMatch(/"\/art\/cards\/ruth\/loyal-2.webp" not found/);
    expect(errs).toMatch(/"\/art\/cards\/ruth\/loyal-1.webp" is already used/);
    expect(errs).toMatch(/unknown idea "ruth\/missing"/);
    expect(errs).toMatch(/unknown idea "genesis\/loyal"/);

    // Schema: alt text, status and src shape on each tile...
    const tiles = run(
      {
        "art/cards.json": {
          ideas: {
            "ruth/loyal": [
              tile(1, { alt: "  " }),
              tile(2, { status: "maybe" }),
              tile(3, { src: "art/cards/x.webp" }),
            ],
          },
        },
      },
      pub,
    ).join("\n");
    expect(tiles).toMatch(
      /ideas\.ruth\/loyal\.0\.alt: alt text must not be empty/,
    );
    expect(tiles).toMatch(/ideas\.ruth\/loyal\.1\.status/);
    expect(tiles).toMatch(/src is a path under public/);
    // ...and at most 4 tiles under a "<book>/<idea>" key.
    const shape = run(
      {
        "art/cards.json": {
          ideas: {
            "ruth/loyal": [1, 2, 3, 4, 5].map((n) => tile(n)),
            loyal: [tile(1)],
          },
        },
      },
      pub,
    ).join("\n");
    expect(shape).toMatch(/ideas\.ruth\/loyal: Too big: .*<=4 items/);
    expect(shape).toMatch(/ideas\.loyal: Invalid key/);
  });

  it("rejects arcs outside the book", () => {
    expect(
      run({
        "books/ruth/book.json": {
          ...BOOK,
          arcs: [{ id: "one", title: "One", range: "Gen 1" }],
        },
      }).join(),
    ).toMatch(/outside Ruth/);
  });
  it("dates every part on an era's timeline", () => {
    const errs = (arcs: object[]) =>
      run({ "books/ruth/book.json": { ...BOOK, arcs } }).join("\n");
    expect(errs([{ id: "one", title: "One", range: "Ruth 1" }])).toMatch(
      /arcs\.0\.when: a part on its era's timeline needs a when/,
    );
    expect(
      errs([{ id: "one", title: "One", range: "Ruth 1", when: -600 }]),
    ).toMatch(/-600 is far outside its era/);
    expect(
      errs([
        { id: "one", title: "One", range: "Ruth 1", when: -1100, story: true },
      ]),
    ).toMatch(/story book's parts are on the timeline already/);
  });
  it("style-lints prose", () => {
    const long = Array.from({ length: 95 }, () => "word").join(" ") + ".";
    const errs = run({
      "books/ruth/ideas/loyal.json": {
        ...IDEA,
        body: [
          long,
          "This undoubtedly proves that the story happened in 1100 BCE.",
        ],
      },
    }).join("\n");
    expect(errs).toMatch(/paragraph is 95 words/);
    expect(errs).toMatch(/overstates certainty/);
    expect(errs).toMatch(/BC\/AD/);
  });
});

describe("style lint", () => {
  it("estimates reading level", () => {
    const easy =
      "Ruth went with Naomi. They walked a long way. They came to Bethlehem. It was the start of the barley harvest. Ruth went out to the fields. She picked up grain. Boaz saw her there.";
    const hard =
      "The intergenerational socioeconomic implications of levirate institutions necessitate considerable interpretative sophistication, particularly regarding the theological significance of covenantal faithfulness demonstrated through extraordinary interpersonal commitment and responsibility.";
    expect(gradeLevel(easy)).toBeLessThan(6);
    expect(gradeLevel(hard + " " + hard)).toBeGreaterThan(14);
  });
  it("ignores ** emphasis markers when counting and matching", () => {
    expect(lintParagraph("Ruth stayed. **It mattered.**")).toEqual([]);
    const ninety = Array.from({ length: 90 }, () => "word").join(" ");
    expect(lintParagraph(`**${ninety}**`)).toEqual([]);
  });
  it("flags loaded words as warnings, not errors", () => {
    expect(lintParagraph("Some call it a legend.")).toEqual([
      expect.objectContaining({ level: "warning" }),
    ]);
  });
});
