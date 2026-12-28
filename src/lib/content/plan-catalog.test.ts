/**
 * Reading plans on the real content (reading-plans-engine): every part once,
 * in order, and no day further from the average than one part.
 */
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { addDays, type Day } from "@/lib/progress/dates";
import type { PlanRecord } from "@/lib/progress/model";
import {
  planDays,
  planParts,
  spreadLeft,
  type PlanDay,
  type PlanDone,
  type PlanPart,
} from "@/lib/progress/plans";
import { planCatalog } from "./plan-catalog";

const START = "2027-01-01";
const plan = (what: string[], end: Day, start = START): PlanRecord => ({
  id: "plan000001",
  what,
  start,
  end,
  begun: [0, 0],
  at: 0,
  day: start,
});
const sum = (parts: PlanPart[]) => parts.reduce((n, p) => n + p.minutes, 0);
const none: PlanDone = new Map();

function split(what: string[], days: number) {
  const parts = planParts(what, planCatalog());
  const out = planDays(plan(what, addDays(START, days - 1)), parts, none);
  expect(out).toHaveLength(days);
  expect(out.flatMap((d) => d.parts)).toEqual(parts);
  return { parts, days: out, average: sum(parts) / days };
}

/** No day is further from the average than the longest part. */
function expectEven(parts: PlanPart[], days: PlanDay[], average: number) {
  const longest = Math.max(...parts.map((p) => p.minutes));
  for (const d of days)
    expect(Math.abs(sum(d.parts) - average), d.day).toBeLessThanOrEqual(
      longest + 1e-6,
    );
}

describe("plans on the real content", { timeout: 60_000 }, () => {
  it("reads the whole Bible in 365 days, about ten minutes a day", () => {
    const { parts, days, average } = split(["bible"], 365);
    expect(parts).toHaveLength(1189);
    expect(parts[0].key).toBe("chapter:genesis:1");
    expect(parts.at(-1)!.key).toBe("chapter:revelation:22");
    expect(average).toBeGreaterThan(8);
    expect(average).toBeLessThan(12);
    expectEven(parts, days, average);
    expect(days.every((d) => d.parts.length > 0)).toBe(true);
  });

  it("reads the New Testament in 30", () => {
    const { parts, days, average } = split(["testament:nt"], 30);
    expect(parts).toHaveLength(260);
    expect(average).toBeGreaterThan(25);
    expect(average).toBeLessThan(35);
    expectEven(parts, days, average);
  });

  it.each([30, 90])("reads every key idea in %i", (n) => {
    const { parts, days, average } = split(["ideas"], n);
    expect(parts.length).toBeGreaterThanOrEqual(752);
    expectEven(parts, days, average);
    expect(days.every((d) => d.parts.length > 0)).toBe(true);
  });

  it("reads 17 paths in 17 weeks", () => {
    const paths = planCatalog().paths.filter((p) => p.id !== "whole-story");
    // The Exodus is the longest by far: keep it in, whatever comes first.
    const some = [
      "the-exodus",
      ...paths.map((p) => p.id).filter((id) => id !== "the-exodus"),
    ].slice(0, 17);
    expect(some).toHaveLength(17);
    const { parts, days, average } = split(
      some.map((id) => `path:${id}`),
      17 * 7,
    );
    expectEven(parts, days, average);
  });

  it("walks The Whole Story through Lent, the cross on Good Friday", () => {
    const what = ["path:whole-story"];
    const parts = planParts(what, planCatalog());
    const lent: PlanRecord = {
      ...plan(what, "2027-04-04", "2027-02-10"),
      shape: "lent",
    };
    const on = (days: PlanDay[], day: Day) =>
      days
        .find((d) => d.day === day)!
        .parts.map((p) => (p.kind === "stop" ? p.stop : p.key));
    const days = planDays(lent, parts, none);
    expect(days.flatMap((d) => d.parts)).toEqual(parts);
    expect(on(days, "2027-02-10")[0]).toBe("in-the-beginning");
    expect(on(days, "2027-03-26")).toEqual(["the-cross"]);
    expect(on(days, "2027-03-28")).toEqual(["he-is-risen"]);
    expect(on(days, "2027-03-29")).toEqual(["the-spirit-comes"]);

    // Two weeks missed: what they held goes into the week the reader is in,
    // and Good Friday stays where it is.
    const caught = { ...lent, ...spreadLeft(lent, "2027-02-24") };
    const after = planDays(caught, parts, none);
    expect(after.flatMap((d) => d.parts)).toEqual(parts);
    expect(on(after, "2027-02-23")).toEqual([]);
    expect(on(after, "2027-02-24")).toContain("in-the-beginning");
    expect(on(after, "2027-03-26")).toEqual(["the-cross"]);

    // Joined on Holy Saturday: the rest is still all there, in order.
    const late = { ...lent, ...spreadLeft(lent, "2027-03-27") };
    expect(planDays(late, parts, none).flatMap((d) => d.parts)).toEqual(parts);
  });
});
