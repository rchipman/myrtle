import { describe, expect, it } from "vitest";
import {
  DEFAULT_SETTINGS,
  READING_STORAGE_KEY,
  parseSettings,
  readingBootScript,
  serializeSettings,
  settingsAttributes,
  type ReadingSettings,
} from "./reading-settings";

const custom: ReadingSettings = {
  face: "legible",
  size: 6,
  leading: "relaxed",
  measure: "wide",
  align: "justify",
  layout: "paged",
  units: "ancient",
  dropcaps: false,
  dialogue: "italic",
  contrast: true,
};

describe("parseSettings", () => {
  it("returns defaults for missing storage", () => {
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings(undefined)).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings("")).toEqual(DEFAULT_SETTINGS);
  });

  it("returns defaults for bad JSON or non-objects", () => {
    for (const raw of ["{nope", "null", "42", '"serif"', "[1,2]", "true"])
      expect(parseSettings(raw)).toEqual(DEFAULT_SETTINGS);
  });

  it("round-trips a full settings object", () => {
    expect(parseSettings(serializeSettings(custom))).toEqual(custom);
  });

  it("falls back per field for out-of-range or wrong-typed values", () => {
    const parsed = parseSettings(
      JSON.stringify({
        ...custom,
        size: 9,
        face: "comic-sans",
        measure: 3,
        dropcaps: "yes",
      }),
    );
    expect(parsed.size).toBe(DEFAULT_SETTINGS.size);
    expect(parsed.face).toBe(DEFAULT_SETTINGS.face);
    expect(parsed.measure).toBe(DEFAULT_SETTINGS.measure);
    expect(parsed.dropcaps).toBe(DEFAULT_SETTINGS.dropcaps);
    // valid fields survive
    expect(parsed.leading).toBe("relaxed");
    expect(parsed.contrast).toBe(true);
  });

  it("rejects non-integer, zero, negative and string sizes", () => {
    for (const size of [0, 8, -1, 2.5, "3", null])
      expect(parseSettings(JSON.stringify({ size })).size).toBe(
        DEFAULT_SETTINGS.size,
      );
    for (const size of [1, 2, 3, 4, 5, 6, 7])
      expect(parseSettings(JSON.stringify({ size })).size).toBe(size);
  });

  it("fills in fields missing from an older stored shape", () => {
    expect(parseSettings(JSON.stringify({ size: 5 }))).toEqual({
      ...DEFAULT_SETTINGS,
      size: 5,
    });
  });
});

describe("settingsAttributes", () => {
  it("emits data-read-* attributes", () => {
    const attrs = Object.fromEntries(settingsAttributes(custom));
    expect(attrs).toMatchObject({
      "data-read-face": "legible",
      "data-read-size": "6",
      "data-read-leading": "relaxed",
      "data-read-measure": "wide",
      "data-read-align": "justify",
      "data-read-layout": "paged",
      "data-read-units": "ancient",
      "data-read-dropcaps": "off",
    });
  });
});

describe("readingBootScript", () => {
  function run(stored: string | null) {
    const attrs = new Map<string, string>();
    const doc = {
      documentElement: {
        setAttribute: (k: string, v: string) => attrs.set(k, v),
      },
    };
    const storage = {
      getItem: (k: string) => (k === READING_STORAGE_KEY ? stored : null),
    };
    new Function("document", "localStorage", readingBootScript)(doc, storage);
    return Object.fromEntries(attrs);
  }

  it("applies valid stored values and the high-contrast flag", () => {
    expect(run(serializeSettings(custom))).toMatchObject({
      "data-read-face": "legible",
      "data-read-size": "6",
      "data-read-dropcaps": "off",
      "data-contrast": "high",
    });
  });

  it("ignores invalid values and bad JSON without throwing", () => {
    expect(run('{"size":99,"face":"x"}')).toEqual({});
    expect(run("{nope")).toEqual({});
    expect(run(null)).toEqual({});
  });

  it("is silent when storage throws", () => {
    const doc = { documentElement: { setAttribute: () => {} } };
    const storage = {
      getItem: () => {
        throw new Error("blocked");
      },
    };
    expect(() =>
      new Function("document", "localStorage", readingBootScript)(doc, storage),
    ).not.toThrow();
  });
});
