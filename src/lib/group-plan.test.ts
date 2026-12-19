import { describe, expect, it } from "vitest";
import wholeStory from "../../content/paths/whole-story.json";
import { easterSunday, lentDates, lentPlan } from "./group-plan";

const iso = (d: Date) => d.toISOString().slice(0, 10);

describe("easterSunday", () => {
  it("matches known Easters", () => {
    expect(iso(easterSunday(2024))).toBe("2024-03-31");
    expect(iso(easterSunday(2025))).toBe("2025-04-20");
    expect(iso(easterSunday(2027))).toBe("2027-03-28");
    expect(iso(easterSunday(2029))).toBe("2029-04-01");
    expect(iso(easterSunday(2038))).toBe("2038-04-25");
  });

  it("puts Ash Wednesday 46 days before Easter", () => {
    expect(iso(lentDates(2027).ashWednesday)).toBe("2027-02-10");
    expect(iso(lentDates(2027).palmSunday)).toBe("2027-03-21");
  });
});

describe("lentPlan", () => {
  it("labels Lent 2027's weeks", () => {
    expect(lentPlan(2027).map((w) => w.label)).toEqual([
      "Week 1 · from Ash Wednesday, 10 February",
      "Week 2 · from 14 February",
      "Week 3 · from 21 February",
      "Week 4 · from 28 February",
      "Week 5 · from 7 March",
      "Week 6 · from 14 March",
      "Week 7 · Holy Week, 21 to 28 March",
      "After Easter",
    ]);
  });

  it("names both months when Holy Week crosses one", () => {
    expect(lentPlan(2029)[6].label).toBe(
      "Week 7 · Holy Week, 25 March to 1 April",
    );
  });

  it("walks every road stop of The Whole Story once, in order", () => {
    const plan = lentPlan(2027).flatMap((w) => w.stops.map((s) => s.id));
    expect(plan).toEqual(wholeStory.sessions.map((s) => s.id));
  });

  it("asks a question from one of the week's own stops", () => {
    for (const w of lentPlan(2027))
      expect(w.stops.map((s) => s.id)).toContain(w.ask);
  });
});
