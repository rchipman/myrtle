import { describe, expect, it } from "vitest";
import { usageCounts } from "@/components/progress/usage-awards";
import {
  EMPTY_PROGRESS,
  mergeProgress,
  parseStored,
  type ProgressState,
  type UseRecord,
} from "./model";

const D1 = "2026-12-01";
const D2 = "2026-12-02";
/** Without the ids a record from before ids is given on load. */
const bare = (uses: UseRecord[]) => uses.map(({ id: _id, ...u }) => u);
const state = (uses: UseRecord[]): ProgressState => ({
  ...EMPTY_PROGRESS,
  uses,
});

describe("uses", () => {
  it("keeps the longer of two copies of an old day's time, so a merge never counts it twice", () => {
    const a = state([{ kind: "listen", secs: 1800, at: 1, day: D1 }]);
    const b = state([
      { kind: "listen", secs: 2400, at: 2, day: D1 },
      { kind: "listen", secs: 1200, at: 3, day: D2 },
    ]);
    const ab = mergeProgress(a, b);
    expect(ab).toEqual(mergeProgress(b, a));
    expect(bare(ab.uses)).toEqual([
      { kind: "listen", secs: 2400, at: 2, day: D1 },
      { kind: "listen", secs: 1200, at: 3, day: D2 },
    ]);
    expect(mergeProgress(ab, ab)).toEqual(ab);
  });

  it("counts each opening once, the first", () => {
    const a = state([{ kind: "atlas", key: "jerusalem", at: 5, day: D2 }]);
    const b = state([
      { kind: "atlas", key: "jerusalem", at: 1, day: D1 },
      { kind: "glossary", key: "person-abraham", at: 2, day: D1 },
    ]);
    expect(bare(mergeProgress(a, b).uses)).toEqual([
      { kind: "atlas", key: "jerusalem", at: 1, day: D1 },
      { kind: "glossary", key: "person-abraham", at: 2, day: D1 },
    ]);
  });

  it("reads files from before it, and drops a bad record", () => {
    const old: Partial<ProgressState> = { ...EMPTY_PROGRESS };
    delete old.uses;
    expect(parseStored(JSON.stringify(old)).state.uses).toEqual([]);
    const bad = {
      ...EMPTY_PROGRESS,
      uses: [
        { kind: "listen", secs: -4, at: 1, day: D1 },
        { kind: "atlas", key: "Not A Key", at: 1, day: D1 },
        { kind: "watch", secs: 90, at: 1, day: D1 },
      ],
    };
    expect(bare(parseStored(JSON.stringify(bad)).state.uses)).toEqual([
      { kind: "watch", secs: 90, at: 1, day: D1 },
    ]);
  });

  it("sums two devices' time on one day, at most a whole day", () => {
    const phone = { kind: "listen" as const, dev: "phone1", day: D1 };
    const laptop = { kind: "listen" as const, dev: "laptop", day: D1 };
    const a = state([{ ...phone, id: "phone1day1", secs: 1800, at: 1 }]);
    const b = state([{ ...laptop, id: "laptopday1", secs: 1800, at: 2 }]);
    const ab = mergeProgress(a, b);
    expect(ab.uses).toHaveLength(2);
    expect(usageCounts(ab, 0).listen).toBe(1);
    const long = state([
      { ...phone, id: "phone1day1", secs: 80_000, at: 1 },
      { ...laptop, id: "laptopday1", secs: 80_000, at: 2 },
    ]);
    expect(usageCounts(long, 0).listen).toBe(24);
  });

  it("gives the usage awards whole hours and places", () => {
    const c = usageCounts(
      state([
        { kind: "listen", secs: 3000, at: 1, day: D1 },
        { kind: "listen", secs: 700, at: 2, day: D2 },
        { kind: "watch", secs: 3599, at: 3, day: D2 },
        { kind: "glossary", key: "term-ark", at: 4, day: D2 },
        { kind: "atlas", key: "ur", at: 5, day: D2 },
        { kind: "atlas", key: "haran", at: 6, day: D2 },
      ]),
      0,
    );
    expect(c).toMatchObject({ listen: 1, watch: 0, glossary: 1, atlas: 2 });
  });
});
