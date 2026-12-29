import { describe, expect, it } from "vitest";
import { buildCardFace, displayFace, faceImage } from "./card-faces";
import type { CardImage } from "./idea-cards";

const book = {
  id: "ruth",
  title: "Ruth",
  arcs: [{ id: "redeemed", title: "Redeemed" }],
};
const idea = {
  id: "kinsman-redeemer",
  arc: "redeemed",
  title: "The kinsman-redeemer",
  quotes: [
    { ref: "Ruth 4:9", translation: "BSB" as const, text: "First quote." },
    { ref: "Ruth 4:10", translation: "BSB" as const, text: "Second quote." },
  ],
  card: {
    summary:
      "Boaz buys back Naomi's land and marries Ruth, keeping a family line alive.",
    quote: 1,
  },
};
const quiz = {
  id: "kinsman-redeemer-quiz",
  questions: [
    {
      id: "q1",
      prompt: "Who redeems?",
      choices: ["Boaz", "Obed"],
      answer: 0,
      explanation: "Boaz does.",
      refLabel: "Ruth 4:9",
    },
  ],
};
const tile: CardImage = {
  src: "/art/cards/ruth/k-1.webp",
  alt: "t",
  kind: "tile",
};
const portrait: CardImage = {
  src: "/art/portraits/boaz.webp",
  alt: "p",
  kind: "portrait",
};

describe("buildCardFace", () => {
  it("builds the face from card.quote, the arc and the quiz", () => {
    const f = buildCardFace({ book, idea, quiz })!;
    expect(f.verse).toEqual({
      text: "Second quote.",
      refLabel: "Ruth 4:10",
      ref: "Ruth 4:10",
    });
    expect(f.translation).toBe("BSB");
    expect(f.arcTitle).toBe("Redeemed");
    expect(f.bookTitle).toBe("Ruth");
    expect(f.href).toBe("/read/ruth/open/kinsman-redeemer");
    expect(f.questions).toEqual([
      { ...quiz.questions[0], quiz: "kinsman-redeemer-quiz" },
    ]);
    expect(f.image).toBeUndefined();
  });

  it("skips ideas without a card or a quiz", () => {
    expect(
      buildCardFace({ book, idea: { ...idea, card: undefined }, quiz }),
    ).toBeNull();
    expect(buildCardFace({ book, idea, quiz: undefined })).toBeNull();
    expect(
      buildCardFace({ book, idea, quiz: { ...quiz, questions: [] } }),
    ).toBeNull();
  });

  it("takes tile 1, else the fallback portrait", () => {
    expect(faceImage({ tiles: [tile], portrait })).toBe(tile);
    expect(faceImage({ tiles: [], portrait })).toBe(portrait);
    expect(faceImage({ tiles: [] })).toBeUndefined();
    expect(
      buildCardFace({ book, idea, quiz, art: { tiles: [], portrait } })!.image,
    ).toBe(portrait);
  });

  it("drops the questions for display", () => {
    const f = displayFace(buildCardFace({ book, idea, quiz })!);
    expect("questions" in f).toBe(false);
    expect(f.title).toBe("The kinsman-redeemer");
  });
});
