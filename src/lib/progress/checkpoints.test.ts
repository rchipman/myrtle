import { describe, expect, it } from "vitest";
import { modeUnset, stepsForMode } from "./checkpoints";

const steps = ["read-1", "check-1", "further-1", "check-2", "reflect"].map(
  (id) => ({ id }),
);
const unset = { mode: null };
const explorer = { mode: { mode: "explorer" as const, at: 1 } };
const scholar = { mode: { mode: "scholar" as const, at: 1 } };
const ids = (s: typeof steps) => s.map((x) => x.id);

describe("checkpoints by mode", () => {
  it("an unset mode keeps them, and is offered the choice", () => {
    expect(modeUnset(unset)).toBe(true);
    expect(ids(stepsForMode(steps, unset))).toHaveLength(5);
  });
  it("an Explorer's stops drop the checkpoint parts, Go further stays", () => {
    expect(modeUnset(explorer)).toBe(false);
    expect(ids(stepsForMode(steps, explorer))).toEqual([
      "read-1",
      "further-1",
      "reflect",
    ]);
  });
  it("a Scholar keeps every checkpoint", () => {
    expect(ids(stepsForMode(steps, scholar))).toHaveLength(5);
  });
  it("switching mode redraws the parts, and no records leaves them all", () => {
    expect(ids(stepsForMode(steps, scholar))).not.toEqual(
      ids(stepsForMode(steps, explorer)),
    );
    expect(ids(stepsForMode(steps, null))).toHaveLength(5);
  });
});
