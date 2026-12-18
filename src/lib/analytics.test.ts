import { beforeEach, describe, expect, it, vi } from "vitest";

const track = vi.fn();
vi.mock("@vercel/analytics", () => ({
  track: (...a: unknown[]) => track(...a),
}));

import { count } from "./analytics";
import {
  _resetStoreForTests,
  exportProgress,
  markChapter,
  recordMilestoneReview,
  saveEcho,
} from "./progress/store";

beforeEach(() => {
  vi.stubGlobal("window", {
    dispatchEvent: () => true,
    addEventListener() {},
    removeEventListener() {},
  });
  track.mockClear();
  _resetStoreForTests();
});

describe("reader counts", () => {
  it("sends the name with fixed labels only", () => {
    count("book_test_taken", { passed: true });
    expect(track).toHaveBeenCalledWith("book_test_taken", { passed: true });
    count("echo_saved");
    expect(track).toHaveBeenLastCalledWith("echo_saved", undefined);
  });
  it("counts a chapter read but not one unmarked", () => {
    markChapter("Gen", 1, true, Date.now(), "listened");
    markChapter("Gen", 1, false);
    expect(track).toHaveBeenCalledTimes(1);
    expect(track.mock.calls[0][1]).toMatchObject({ how: "listened" });
  });
  it("counts book tests, not path tests", () => {
    const s = { right: 9, total: 10, shown: [], missed: [] };
    recordMilestoneReview({ milestone: "test:Gen", ...s });
    recordMilestoneReview({ milestone: "pathtest:ruth", ...s });
    expect(track).toHaveBeenCalledTimes(1);
    expect(track.mock.calls[0][1]).toEqual({ passed: true });
  });
  it("counts an echo once, not its edit, and never its note", () => {
    const e = { book: "genesis", other: "psalms", link: "abc", chapter: 1 };
    saveEcho({ ...e, note: "private words" });
    saveEcho({ ...e, note: "edited private words" });
    expect(track).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(track.mock.calls)).not.toContain("private");
  });
  it("counts an export", () => {
    exportProgress();
    expect(track).toHaveBeenCalledWith("progress_exported", undefined);
  });
});
