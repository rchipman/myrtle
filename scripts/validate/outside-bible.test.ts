import { describe, expect, it } from "vitest";
import { outsideBibleHints, sessionText } from "./outside-bible";

describe("outsideBibleHints", () => {
  it("finds dates, distances, scholarship and open questions", () => {
    expect(
      outsideBibleHints(
        "Seven centuries earlier, Isaiah promised a child. Jerusalem fell in 586 BC.",
      ),
    ).toEqual(["Seven centuries", "586 BC"]);
    expect(
      outsideBibleHints("Bethlehem, a few miles south of Jerusalem."),
    ).toEqual(["a few miles"]);
    expect(
      outsideBibleHints(
        "Jews in Egypt put the Scriptures into Greek, the Septuagint.",
      ),
    ).toEqual(["Greek", "Septuagint"]);
    expect(
      outsideBibleHints("No one knows for sure where the crossing was."),
    ).toEqual(["No one knows"]);
    expect(
      outsideBibleHints(
        "Some of those copies, and scraps of them, survive today.",
      ),
    ).toEqual(["survive today"]);
    expect(
      outsideBibleHints(
        "Jews still keep the Passover as if they came out of Egypt.",
      ),
    ).toEqual(["still keep"]);
  });

  it("leaves the Bible's own story alone", () => {
    expect(
      outsideBibleHints(
        "Mary visits Elizabeth, the unborn John leaps for joy, and Mary sings.",
      ),
    ).toEqual([]);
    expect(
      outsideBibleHints("What would you bring him today, after forty years?"),
    ).toEqual([]);
  });

  it("names each phrase once, and not again inside a longer one", () => {
    expect(
      outsideBibleHints(
        "Scholars date it. Scholars disagree. It still survives.",
      ),
    ).toEqual(["Scholars", "Scholars disagree", "still survives"]);
  });
});

describe("sessionText", () => {
  it("gives the session's own text by field, leaving out what it lacks", () => {
    expect(
      sessionText({
        recap: "Last time, Ruth stayed.",
        seeIt: { caption: "Moab, across the Jordan." },
      }),
    ).toEqual([
      ["recap", "Last time, Ruth stayed."],
      ["seeIt", "Moab, across the Jordan."],
    ]);
  });

  it("includes a stop's bridge under its own field", () => {
    expect(
      sessionText({
        recap: "Last time, Ruth stayed.",
        bridge: { before: "Before text.", after: "After text." },
      }),
    ).toEqual([
      ["recap", "Last time, Ruth stayed."],
      ["bridge", "Before text."],
      ["bridge", "After text."],
    ]);
  });
});
