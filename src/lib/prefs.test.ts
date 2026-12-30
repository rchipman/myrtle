import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_PREFS,
  PREFS_KEY,
  _resetPrefsForTests,
  NAME_MAX,
  answerWelcome,
  countWelcome,
  cleanName,
  dismissFirstVisit,
  getPrefs,
  hasAnswered,
  parsePrefs,
  setAiArt,
  setHideNudity,
  setName,
} from "./prefs";
import { nudityBootScript } from "./ai-art";

describe("cleanName", () => {
  it("trims, collapses spaces and treats empty as no name", () => {
    expect(cleanName("  Rob   C ")).toBe("Rob C");
    expect(cleanName("   ")).toBeNull();
    expect(cleanName(42)).toBeNull();
  });
  it("drops control and direction-override characters, keeps joiners", () => {
    expect(cleanName("Ro\u0000b\u202E")).toBe("Ro b");
    expect(cleanName("می\u200Cخواهم")).toBe("می\u200Cخواهم");
  });
  it("cuts long names by character, not by code unit", () => {
    expect(Array.from(cleanName("😀".repeat(50))!)).toHaveLength(NAME_MAX);
  });
});

describe("parsePrefs", () => {
  it("defaults to nothing chosen", () => {
    expect(parsePrefs(null)).toEqual(DEFAULT_PREFS);
    expect(parsePrefs("{oops")).toEqual(DEFAULT_PREFS);
    expect(parsePrefs("[]")).toEqual(DEFAULT_PREFS);
    expect(hasAnswered(DEFAULT_PREFS)).toBe(false);
  });
  it("keeps good fields and drops bad ones, one by one", () => {
    expect(
      parsePrefs(
        JSON.stringify({ mode: "path", familiarity: "expert", chosenAt: 5 }),
      ),
    ).toEqual({
      welcomeShown: 0,
      familiarity: null,
      chosenAt: 5,
      dismissedAt: null,
      name: null,
      aiArt: "on",
      hideNudity: false,
      hardNotes: true,
      marks: "icons",
      portrait: null,
      levelSeen: 0,
      followAlong: true,
      pictureTalk: true,
      asides: true,
      captions: true,
      readQuestions: true,
      keepScreenOn: true,
      hideUnearned: false,
      narrationOptionsSeen: 0,
    });
    expect(parsePrefs(JSON.stringify({ chosenAt: -1 })).chosenAt).toBeNull();
    // the narration's choices are on unless turned off (narration-options)
    for (const k of [
      "pictureTalk",
      "asides",
      "readQuestions",
      "captions",
      "keepScreenOn",
    ] as const) {
      expect(parsePrefs(JSON.stringify({ [k]: false }))[k]).toBe(false);
      expect(parsePrefs(JSON.stringify({ [k]: "no" }))[k]).toBe(true);
    }
    expect(
      parsePrefs(JSON.stringify({ narrationOptionsSeen: 5 }))
        .narrationOptionsSeen,
    ).toBe(5);
    expect(
      parsePrefs(JSON.stringify({ narrationOptionsSeen: -1 }))
        .narrationOptionsSeen,
    ).toBe(0);
    // follow along is on unless turned off
    expect(parsePrefs(JSON.stringify({ followAlong: false })).followAlong).toBe(
      false,
    );
    expect(parsePrefs(JSON.stringify({ followAlong: "no" })).followAlong).toBe(
      true,
    );
    expect(parsePrefs(JSON.stringify({ portrait: "ruth" })).portrait).toBe(
      "ruth",
    );
    expect(
      parsePrefs(JSON.stringify({ portrait: "../x" })).portrait,
    ).toBeNull();
    expect(parsePrefs(JSON.stringify({ levelSeen: 3.7 })).levelSeen).toBe(3);
    expect(parsePrefs(JSON.stringify({ levelSeen: -2 })).levelSeen).toBe(0);
    expect(parsePrefs(JSON.stringify({ aiArt: false })).aiArt).toBe("off");
    expect(parsePrefs(JSON.stringify({ aiArt: "off" })).aiArt).toBe("off");
    // the retired three-way setting's "all" and "sketches" are both "on"
    expect(parsePrefs(JSON.stringify({ aiArt: "sketches" })).aiArt).toBe("on");
    expect(parsePrefs(JSON.stringify({ aiArt: "all" })).aiArt).toBe("on");
    expect(parsePrefs(JSON.stringify({ aiArt: "no" })).aiArt).toBe("on");
  });
  it("marks glossary words with icons unless told none or underline", () => {
    expect(DEFAULT_PREFS.marks).toBe("icons");
    for (const v of ["none", "underline", "icons"] as const)
      expect(parsePrefs(JSON.stringify({ marks: v })).marks).toBe(v);
    for (const v of [false, "off", 1, null])
      expect(parsePrefs(JSON.stringify({ marks: v })).marks).toBe("icons");
  });
  it("hides nudity only when hideNudity is exactly true", () => {
    expect(DEFAULT_PREFS.hideNudity).toBe(false);
    expect(parsePrefs(JSON.stringify({ hideNudity: true })).hideNudity).toBe(
      true,
    );
    for (const v of [false, "true", 1, null, {}])
      expect(parsePrefs(JSON.stringify({ hideNudity: v })).hideNudity).toBe(
        false,
      );
  });
  it("hides unearned awards only when hideUnearned is exactly true", () => {
    expect(DEFAULT_PREFS.hideUnearned).toBe(false);
    for (const [v, on] of [
      [true, true],
      ["true", false],
      [1, false],
      [null, false],
    ])
      expect(parsePrefs(JSON.stringify({ hideUnearned: v })).hideUnearned).toBe(
        on,
      );
  });
});

describe("prefs store", () => {
  let data: Map<string, string>;
  beforeEach(() => {
    data = new Map();
    const g = globalThis as Record<string, unknown>;
    g.localStorage = {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
    };
    g.window = { dispatchEvent: () => true };
    g.Event = class {
      constructor(public type: string) {}
    };
    _resetPrefsForTests();
  });
  afterEach(() => {
    const g = globalThis as Record<string, unknown>;
    delete g.localStorage;
    delete g.window;
  });

  it("sets, keeps and clears the name without touching the rest", () => {
    answerWelcome(100);
    setName("  Rob ");
    expect(getPrefs().name).toBe("Rob");
    expect(getPrefs().chosenAt).toBe(100);
    expect(JSON.parse(data.get(PREFS_KEY)!).name).toBe("Rob");
    setName("");
    expect(getPrefs().name).toBeNull();
  });

  it("records an answer to the welcome", () => {
    expect(hasAnswered(getPrefs())).toBe(false);
    answerWelcome(200);
    expect(hasAnswered(getPrefs())).toBe(true);
    expect(JSON.parse(data.get(PREFS_KEY)!).chosenAt).toBe(200);
  });
  it("asks at most twice: the second unanswered showing counts as closed", () => {
    countWelcome();
    expect(hasAnswered(getPrefs())).toBe(false);
    countWelcome();
    expect(getPrefs().welcomeShown).toBe(2);
    expect(hasAnswered(getPrefs())).toBe(true);
  });
  it("still counts a choice stored by the retired mode setting", () => {
    const p = parsePrefs(JSON.stringify({ mode: "explore", chosenAt: 9 }));
    expect(hasAnswered(p)).toBe(true);
  });
  it("turns AI art off and back on, keeping the rest", () => {
    setName("Rob");
    setAiArt("off");
    expect(getPrefs().aiArt).toBe("off");
    expect(getPrefs().name).toBe("Rob");
    setAiArt("on");
    expect(getPrefs().aiArt).toBe("on");
  });
  it("hides artworks with nudity and shows them again, keeping the rest", () => {
    const root = { dataset: {} as Record<string, string> };
    (globalThis as Record<string, unknown>).document = {
      documentElement: root,
    };
    try {
      setName("Rob");
      setAiArt("off");
      setHideNudity(true);
      expect(getPrefs()).toMatchObject({
        hideNudity: true,
        aiArt: "off",
        name: "Rob",
      });
      expect(JSON.parse(data.get(PREFS_KEY)!).hideNudity).toBe(true);
      expect(root.dataset.nudity).toBe("hide");
      setHideNudity(false);
      expect(getPrefs().hideNudity).toBe(false);
      expect(root.dataset.nudity).toBeUndefined();
    } finally {
      delete (globalThis as Record<string, unknown>).document;
    }
  });
  it("sets data-nudity before first paint only when the reader hid nudity", () => {
    const boot = (stored: string | null) => {
      const root = { dataset: {} as Record<string, string> };
      new Function("localStorage", "document", nudityBootScript)(
        { getItem: () => stored },
        { documentElement: root },
      );
      return root.dataset.nudity;
    };
    expect(boot(JSON.stringify({ hideNudity: true }))).toBe("hide");
    expect(boot(JSON.stringify({ hideNudity: false }))).toBeUndefined();
    expect(boot(null)).toBeUndefined();
    expect(boot("{not json")).toBeUndefined();
  });
  it("remembers a dismissal without a choice", () => {
    dismissFirstVisit(300);
    expect(hasAnswered(getPrefs())).toBe(true);
    expect(getPrefs().chosenAt).toBeNull();
  });
});
