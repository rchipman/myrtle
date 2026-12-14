import {
  copyFileSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { decide, logFeedback } from "./requests";
import { loadStatus, STATUS_FILE } from "./status";

let file: string;
beforeEach(() => {
  file = join(mkdtempSync(join(tmpdir(), "requests-")), "status.yaml");
  copyFileSync(STATUS_FILE, file);
});

const withoutUpdated = (t: string) => t.replace(/^updated: .*$/m, "");

describe("logFeedback", () => {
  it("adds an inbox item in Rob's words and leaves the rest as it was", () => {
    const before = readFileSync(file, "utf8");
    const id = logFeedback(
      "The kit page is too long. Split it in two.",
      "/tfl/kit",
      file,
    );
    expect(id).toBe("note-the-kit-page-is-too-long");
    const item = loadStatus(file).items.find((i) => i.id === id)!;
    expect(item).toMatchObject({
      title: "The kit page is too long.",
      state: "todo",
      owner: "claude",
      quote: "The kit page is too long. Split it in two.",
      ref: "/tfl/kit",
    });
    expect(item.milestone).toBeUndefined();
    const after = readFileSync(file, "utf8");
    // Appended: every line before it is as it was.
    expect(
      withoutUpdated(after).startsWith(withoutUpdated(before).trimEnd()),
    ).toBe(true);
  });

  it("gives a repeated note its own id, and refuses an empty one", () => {
    const a = logFeedback("Same words", "/tfl", file);
    const b = logFeedback("Same words", "/tfl", file);
    expect(b).toBe(`${a}-2`);
    expect(() => logFeedback("   ", "/tfl", file)).toThrow();
  });
});

describe("decide", () => {
  /** A proposal waiting on Rob, appended for the test. */
  const propose = (id: string) => {
    const text = readFileSync(file, "utf8").trimEnd();
    const block = [
      `  - id: ${id}`,
      "    title: A test proposal",
      "    state: review",
      "    stream: tooling",
      "    size: s",
      "    owner: claude",
      "    waitingOn: rob",
      "    ask: OK?",
      "    proposal: Do the thing.",
    ].join("\n");
    writeFileSync(file, `${text}\n${block}\n`);
  };

  it("approved: back to Claude, no longer waiting, the reply kept", () => {
    propose("test-proposal");
    const before = readFileSync(file, "utf8");
    decide("test-proposal", "approved", "go ahead", file);
    const i = loadStatus(file).items.find((x) => x.id === "test-proposal")!;
    expect(i).toMatchObject({
      state: "todo",
      decision: "approved",
      reply: "go ahead",
    });
    expect(i.waitingOn).toBeUndefined();
    // Every line above the proposal is as it was.
    const head = (t: string) =>
      withoutUpdated(t).split("  - id: test-proposal")[0];
    expect(head(readFileSync(file, "utf8"))).toBe(head(before));
  });

  it("declined: done that day; changes needs a reply", () => {
    propose("p2");
    expect(() => decide("p2", "changes", " ", file)).toThrow();
    decide("p2", "declined", "", file);
    const i = loadStatus(file).items.find((x) => x.id === "p2")!;
    expect(i.state).toBe("done");
    expect(i.done).toBe(i.decided);
  });

  it("refuses an item that is not waiting on Rob", () => {
    const open = loadStatus(file).items.find((i) => i.state === "todo")!;
    expect(() => decide(open.id, "approved", "", file)).toThrow(/not waiting/);
  });
});
