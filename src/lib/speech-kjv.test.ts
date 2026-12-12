import { describe, expect, it } from "vitest";
import {
  bringsSpeech,
  carryChapter,
  findWords,
  placePieces,
  runsOf,
  stem,
} from "./speech-kjv";
import type { TaggedQuote } from "./speech-tags";

const q = (over: Partial<TaggedQuote>): TaggedQuote => ({
  id: "q1",
  from: [1, 0],
  to: [1, 0],
  text: "",
  checked: true,
  ...over,
});

/** A BSB quote [from, to) found by its text, for a chapter of one verse each. */
function tag(
  verses: Record<number, string>,
  id: string,
  v: number,
  said: string,
  over: Partial<TaggedQuote> = {},
): TaggedQuote {
  const at = verses[v].indexOf(said);
  if (at < 0) throw new Error(`"${said}" not in verse ${v}`);
  return q({
    id,
    from: [v, at],
    to: [v, at + said.length],
    text: said.replace(/^[“‘]|[”’]$/g, ""),
    ...over,
  });
}

const slice = (text: string, r: { start: number; end: number }) =>
  text.slice(r.start, r.end);

describe("stem", () => {
  it("folds old forms onto new ones", () => {
    expect(stem("saith")).toBe(stem("says"));
    expect(stem("thee")).toBe("you");
    expect(stem("knoweth")).toBe(stem("knows"));
    expect(stem("Verily")).toBe(stem("truly"));
  });
});

describe("bringsSpeech", () => {
  it("knows the words that bring speech in", () => {
    expect(bringsSpeech("And God said,")).toBe(true);
    expect(bringsSpeech("Jesus answered and said unto him,")).toBe(true);
    expect(bringsSpeech("saying,")).toBe(true);
    expect(bringsSpeech("And the LORD spake unto Moses,")).toBe(true);
  });
  it("leaves out what is itself spoken", () => {
    // the speaker's own words
    expect(bringsSpeech("I say unto thee,")).toBe(false);
    // a question
    expect(bringsSpeech("Yea, hath God said,")).toBe(false);
    // a name given
    expect(bringsSpeech("thou shalt be called Cephas,")).toBe(false);
    // an order to speak, and a messenger's opening
    expect(bringsSpeech("Speak unto the children of Israel,")).toBe(false);
    expect(bringsSpeech("Thus saith the LORD,")).toBe(false);
  });
  it("lets a quote within a quote be brought in by the speaker", () => {
    expect(bringsSpeech("I said,", true)).toBe(true);
  });
});

describe("runsOf", () => {
  it("cuts at punctuation and before brackets", () => {
    const t = "They said unto him, Rabbi, (which is to say, Master,) where?";
    expect(runsOf(t, 0, t.length).map(([s, e]) => t.slice(s, e))).toEqual([
      "They said unto him,",
      "Rabbi,",
      "(which is to say,",
      "Master,)",
      "where?",
    ]);
  });
});

describe("placePieces", () => {
  it("starts a quote after the words that bring it in, and ends it at the narration", () => {
    const t = "And God said, Let there be light: and there was light.";
    const [r] = placePieces(
      t,
      0,
      t.length,
      [{ text: "Let there be light," }],
      "And God said, and there was light.",
    )!;
    expect(slice(t, r)).toBe("Let there be light");
  });

  it("finds quotes the BSB puts before their speaker", () => {
    const t =
      "Nicodemus saith unto him, How can a man be born when he is old? can he enter the second time into his mother’s womb, and be born?";
    const out = placePieces(
      t,
      0,
      t.length,
      [
        { text: "How can a man be born when he is old?", atStart: true },
        {
          text: "Can he enter his mother’s womb a second time to be born?",
          atEnd: true,
          sameAsPrev: true,
        },
      ],
      "Nicodemus asked.",
    )!;
    expect(out.map((r) => slice(t, r))).toEqual([
      "How can a man be born when he is old?",
      "can he enter the second time into his mother’s womb, and be born?",
    ]);
  });

  it("runs a quote carried into the next verse to the end", () => {
    const t =
      "Jesus answered, Verily, verily, I say unto thee, Except a man be born of water and of the Spirit, he cannot enter into the kingdom of God.";
    const [r] = placePieces(
      t,
      0,
      t.length,
      [
        {
          text: "Truly, truly, I tell you, no one can enter the kingdom of God unless he is born of water and the Spirit.",
          after: true,
        },
      ],
      "Jesus answered,",
    )!;
    expect(slice(t, r)).toMatch(/^Verily, verily.*kingdom of God\.$/);
    expect(r.unsure).toBe(false);
  });

  it("leaves narration between two quotes to the narrator", () => {
    const t =
      "And Joseph said unto his brethren, Come near to me, I pray you. And they came near. And he said, I am Joseph your brother, whom ye sold into Egypt.";
    const out = placePieces(
      t,
      0,
      t.length,
      [
        { text: "Please come near me." },
        { text: "I am Joseph, your brother,", sameAsPrev: true },
        { text: "the one you sold into Egypt!", atEnd: true, sameAsPrev: true },
      ],
      "Then Joseph said to his brothers, And they did so. he said,",
    )!;
    const said = out.map((r) => slice(t, r)).join(" | ");
    expect(said).toMatch(/^Come near to me/);
    expect(said).not.toMatch(/came near|he said/);
    expect(said).toMatch(/into Egypt\.$/);
  });

  it("marks a boundary the words can't settle", () => {
    const t =
      "And Cain talked with Abel his brother: and it came to pass, when they were in the field, that Cain rose up against Abel his brother, and slew him.";
    const [r] = placePieces(
      t,
      0,
      t.length,
      [{ text: "Let us go out to the field." }],
      "Then Cain said to his brother Abel, And while they were in the field, Cain rose up against his brother Abel and killed him.",
    )!;
    expect(r.unsure).toBe(true);
  });
});

describe("findWords", () => {
  it("narrows a word set apart in the BSB", () => {
    const t = "And God called the light Day, and the darkness he called Night.";
    const r = findWords(t, 0, 28, "day")!;
    expect(slice(t, r)).toBe("Day");
  });
  it("leaves longer quotes alone", () => {
    expect(findWords("a b c d e f g", 0, 13, "a b c d")).toBeNull();
  });
});

describe("carryChapter", () => {
  const bsb = {
    1: "Then God said, “Let there be light,” and there was light.",
    2: "And God said, “Let the land produce living creatures.",
    3: "Let them be fruitful.",
    4: "Let them fill the earth.” And it was so.",
  };
  const kjv = {
    1: "And God said, Let there be light: and there was light.",
    2: "And God said, Let the earth bring forth the living creature.",
    3: "Let them be fruitful.",
    4: "And let them fill the earth: and it was so.",
  };
  const verses = (t: Record<number, string>) =>
    Object.entries(t).map(([v, text]) => ({ v: Number(v), text }));

  it("carries quotes across verses, keeping speakers", () => {
    const out = carryChapter(verses(bsb), verses(kjv), [
      tag(bsb, "q1", 1, "“Let there be light,”", { who: "lord" }),
      q({
        id: "q2",
        from: [2, bsb[2].indexOf("“")],
        to: [4, bsb[4].indexOf("”") + 1],
        who: "lord",
      }),
    ]);
    expect(out).toMatchObject([
      {
        id: "q1",
        from: [1, 14],
        to: [1, 32],
        text: "Let there be light",
        who: "lord",
      },
      {
        id: "q2",
        from: [2, 14],
        to: [4, kjv[4].indexOf(":")],
        text: "Let the earth bring forth the living creature. Let them be fruitful. And let them fill the earth",
        who: "lord",
      },
    ]);
  });

  it("places a quote within a quote inside its outer quote", () => {
    const b = {
      1: "And he said to the woman, “Did God really say, ‘You must not eat from any tree in the garden?’”",
    };
    const k = {
      1: "And he said unto the woman, Yea, hath God said, Ye shall not eat of every tree of the garden?",
    };
    const out = carryChapter(verses(b), verses(k), [
      tag(b, "q1", 1, b[1].slice(b[1].indexOf("“")), { label: "the serpent" }),
      tag(b, "q2", 1, "‘You must not eat from any tree in the garden?’", {
        within: "q1",
        label: "the serpent",
      }),
    ]);
    expect(out.map((x) => x.text)).toEqual([
      "Yea, hath God said, Ye shall not eat of every tree of the garden?",
      "Ye shall not eat of every tree of the garden?",
    ]);
  });

  it("leaves a quote in a psalm's title out of verse 1", () => {
    const b = {
      1: "A Maskil of David. When Doeg told him, “David has gone to the house of Ahimelech.” Why do you boast of evil, O mighty man?",
    };
    const k = { 1: "Why boastest thou thyself in mischief, O mighty man?" };
    const out = carryChapter(
      verses(b),
      verses(k),
      [tag(b, "q1", 1, "“David has gone to the house of Ahimelech.”")],
      "Maschil, A Psalm of David, when Doeg came and said unto him, David is come to the house of Ahimelech.",
    );
    expect(out).toEqual([]);
  });
});
