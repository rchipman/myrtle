import { describe, expect, it } from "vitest";
import { supportDue } from "./support-note";

describe("supportDue", () => {
  it("waits 7 days of use", () => {
    expect(supportDue({}, "2026-12-01", "2026-12-07")).toBe(false);
    expect(supportDue({}, "2026-12-01", "2026-12-08")).toBe(true);
    expect(supportDue({}, null, "2026-12-08")).toBe(false);
  });
  it("shows at most once in 30 days", () => {
    const s = { last: "2026-12-08" };
    expect(supportDue(s, "2026-11-01", "2027-01-06")).toBe(false);
    expect(supportDue(s, "2026-11-01", "2027-01-07")).toBe(true);
  });
  it("stays hidden until its day", () => {
    const s = { hideUntil: "2027-03-08" };
    expect(supportDue(s, "2026-11-01", "2027-03-07")).toBe(false);
    expect(supportDue(s, "2026-11-01", "2027-03-08")).toBe(true);
  });
});
