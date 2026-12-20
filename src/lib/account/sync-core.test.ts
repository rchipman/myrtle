import { describe, expect, it } from "vitest";
import {
  canonical,
  joinJournal,
  localSettings,
  mergeSettings,
  noteEdits,
  syncedSettings,
  readSettingsMap,
  refusalOf,
  splitJournal,
  withLocalName,
} from "./sync-core";

const raw = {
  v: 2,
  reflections: [
    { id: "r1r1r1r1r1r1", session: "ruth-1", text: "Whither thou goest" },
    { id: "r2r2r2r2r2r2", session: "ruth-2", text: "" },
  ],
  marks: [
    { id: "m1m1m1m1m1m1", book: "ruth", tone: "gilt" },
    { id: "m2m2m2m2m2m2", book: "ruth", note: "An oath" },
  ],
  echoes: [{ book: "ruth", other: "matthew", link: "x", note: "Boaz" }],
  reads: [{ id: "a", idea: "x" }],
  future: { text: "a newer build's value" },
};

describe("the journal split", () => {
  it("takes every text out of doc and puts it back exactly", () => {
    const { doc, journal } = splitJournal(raw);
    expect(journal).toEqual({
      "reflections/0": "Whither thou goest",
      "reflections/1": "",
      "marks/1": "An oath",
      "echoes/0": "Boaz",
    });
    expect(JSON.stringify(doc)).not.toMatch(/Whither|oath|Boaz/);
    expect(joinJournal(doc, journal)).toEqual(raw);
  });

  it("leaves a value with no lists alone", () => {
    expect(splitJournal({ v: 2 })).toEqual({ doc: { v: 2 }, journal: {} });
  });
});

describe("canonical", () => {
  it("ignores key order at every depth", () => {
    expect(canonical({ b: 1, a: [{ d: 1, c: 2 }] })).toBe(
      canonical({ a: [{ c: 2, d: 1 }], b: 1 }),
    );
  });
});

describe("settings", () => {
  const prefs = (name: string | null, aiArt = "on") =>
    JSON.stringify({ welcomeShown: 1, aiArt, name });

  it("leaves the reader's name on the device", () => {
    const now = localSettings(
      (k) => (k === "myrtle-prefs" ? prefs("Ruth") : null),
      {},
      5,
    );
    expect(now["myrtle-prefs"].v).not.toContain("Ruth");
    expect(
      JSON.parse(
        withLocalName("myrtle-prefs", now["myrtle-prefs"].v, prefs("Naomi")),
      ).name,
    ).toBe("Naomi");
    expect(
      JSON.parse(withLocalName("myrtle-prefs", now["myrtle-prefs"].v, null))
        .name,
    ).toBeNull();
  });

  it("stamps only what changed since the last sync", () => {
    const last = {
      "myrtle-theme": { v: "ink", at: 1 },
      "myrtle-translation": { v: "BSB", at: 1 },
    };
    const read = (k: string) =>
      ({ "myrtle-theme": "ink", "myrtle-translation": "KJV" })[k] ?? null;
    expect(localSettings(read, last, 9)).toEqual({
      "myrtle-theme": { v: "ink", at: 1 },
      "myrtle-translation": { v: "KJV", at: 9 },
    });
  });

  it("syncs a setting put back to its default, once it had been synced", () => {
    const last = { "myrtle-translation": { v: "KJV", at: 1 } };
    expect(localSettings(() => null, last, 9)).toEqual({
      "myrtle-translation": { v: "", at: 9 },
    });
    expect(localSettings(() => null, {}, 9)).toEqual({});
  });

  it("lets the account win on a device's first sync", () => {
    const here = localSettings(
      (k) => (k === "myrtle-theme" ? "parchment" : null),
      null,
      9,
    );
    expect(here).toEqual({ "myrtle-theme": { v: "parchment", at: 0 } });
    const account = { "myrtle-theme": { v: "ink", at: 3 } };
    expect(mergeSettings(here, account)).toEqual(account);
  });

  it("lets the account win outright on a first sync, even at the same time", () => {
    const here = { "myrtle-theme": { v: "parchment", at: 0 } };
    const account = { "myrtle-theme": { v: "ink", at: 0 } };
    expect(syncedSettings(here, account, true)).toEqual(account);
    expect(
      syncedSettings({ "myrtle-reading": { v: "{}", at: 0 } }, {}, true),
    ).toEqual({
      "myrtle-reading": { v: "{}", at: 0 },
    });
  });

  it("keeps the time a setting was changed, through an offline stretch", () => {
    const last = { "myrtle-theme": { v: "parchment", at: 1 } };
    let value = "ink";
    const read = (k: string) => (k === "myrtle-theme" ? value : null);
    // Changed at 10, offline; noted again at 20 with no new change.
    let edited = noteEdits(read, last, {}, 10);
    edited = noteEdits(read, last, edited, 20);
    expect(edited).toEqual({ "myrtle-theme": { v: "ink", at: 10 } });
    // Back online at 50: the change still says 10, so another device's
    // change at 30 wins.
    const mine = localSettings(read, last, 50, edited);
    expect(mine["myrtle-theme"]).toEqual({ v: "ink", at: 10 });
    expect(
      syncedSettings(
        mine,
        { "myrtle-theme": { v: "parchment", at: 30 } },
        false,
      )["myrtle-theme"].v,
    ).toBe("parchment");
    value = "parchment";
    expect(noteEdits(read, last, edited, 60)).toEqual({});
  });

  it("merges key by key, the later change winning, in either order", () => {
    const a = {
      "myrtle-theme": { v: "ink", at: 5 },
      "myrtle-translation": { v: "BSB", at: 1 },
    };
    const b = {
      "myrtle-theme": { v: "parchment", at: 3 },
      "myrtle-translation": { v: "KJV", at: 2 },
    };
    const want = {
      "myrtle-theme": { v: "ink", at: 5 },
      "myrtle-translation": { v: "KJV", at: 2 },
    };
    expect(mergeSettings(a, b)).toEqual(want);
    expect(mergeSettings(b, a)).toEqual(want);
    const tie = { "myrtle-theme": { v: "parchment", at: 5 } };
    expect(mergeSettings(a, tie)).toEqual(mergeSettings(tie, a));
  });

  it("drops keys that aren't synced and entries that aren't well formed", () => {
    expect(
      readSettingsMap({
        "myrtle-theme": { v: "ink", at: 1 },
        "myrtle-device": { v: "x", at: 1 },
        "myrtle-reading": { v: 3, at: 1 },
      }),
    ).toEqual({ "myrtle-theme": { v: "ink", at: 1 } });
  });
});

describe("refusals", () => {
  it("reads the server's codes and nothing else", () => {
    expect(refusalOf("myrtle:too-long")).toBe("too-long");
    expect(refusalOf("P0001: myrtle:stale")).toBe("stale");
    expect(refusalOf("myrtle:unknown")).toBeNull();
    expect(refusalOf("Failed to fetch")).toBeNull();
  });
});
