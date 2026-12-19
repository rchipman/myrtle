import { describe, expect, it } from "vitest";
import {
  LEDGER,
  SAMPLE_LEDGER,
  covered,
  coveredPercent,
  dollars,
  latestMonth,
  monthCost,
  monthName,
  type LedgerMonth,
} from "./support-ledger";

const month = (m: string, costs: number[], cameIn: number): LedgerMonth => ({
  month: m,
  cameInCents: cameIn,
  costs: costs.map((cents) => ({
    kind: "hosting",
    title: "Hosting",
    note: "",
    cents,
  })),
});

describe("latestMonth", () => {
  it("is null for an empty ledger", () => {
    expect(latestMonth([])).toBeNull();
  });

  it("picks the newest month in any order", () => {
    const l = [
      month("2026-12", [100], 0),
      month("2027-02", [100], 0),
      month("2027-01", [100], 0),
    ];
    expect(latestMonth(l)?.month).toBe("2027-02");
  });
});

describe("totals", () => {
  it("adds a month's costs in cents", () => {
    expect(monthCost(month("2026-12", [2156, 1400, 100, 0], 0))).toBe(3656);
  });

  it("formats dollars with cents", () => {
    expect(dollars(3656)).toBe("$36.56");
    expect(dollars(0)).toBe("$0.00");
    expect(dollars(102400)).toBe("$1,024.00");
  });

  it("says how much tips covered", () => {
    expect(coveredPercent(month("2026-12", [3656], 2400))).toBe(65);
    expect(coveredPercent(month("2026-12", [1000], 2500))).toBe(250);
    expect(coveredPercent(month("2026-12", [], 0))).toBe(100);
  });

  it("never calls a month a cent short covered", () => {
    const short = month("2026-12", [3656], 3655);
    expect(covered(short)).toBe(false);
    expect(coveredPercent(short)).toBe(99);
    expect(covered(month("2026-12", [3656], 3656))).toBe(true);
  });

  it("keeps an exact whole percent", () => {
    expect(coveredPercent(month("2026-12", [10000], 2900))).toBe(29);
    expect(coveredPercent(month("2026-12", [10000], 5700))).toBe(57);
  });

  it("names the month", () => {
    expect(monthName("2026-12")).toBe("December 2026");
    expect(monthName("2027-01")).toBe("January 2027");
  });
});

describe("the kept ledger", () => {
  it("holds one entry per month, each well formed", () => {
    for (const l of [LEDGER, SAMPLE_LEDGER]) {
      const months = l.map((m) => m.month);
      expect(new Set(months).size).toBe(months.length);
      for (const m of l) {
        expect(m.month).toMatch(/^\d{4}-(0[1-9]|1[0-2])$/);
        expect(Number.isInteger(m.cameInCents)).toBe(true);
        for (const c of m.costs) expect(Number.isInteger(c.cents)).toBe(true);
      }
    }
  });
});
