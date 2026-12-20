/**
 * What Myrtle costs each month beside what came in from tips, kept by hand
 * (keep-free-page; brief in docs/plans/mvp.md, Keep Myrtle free page). Rob
 * adds a month at the end of each one; the page shows the latest. Amounts
 * are in cents so nothing rounds. While LEDGER is empty the section renders
 * nothing: no figure goes live that Rob hasn't given.
 */

export type CostKind = "hosting" | "ai" | "address" | "accounts";

export type Cost = {
  kind: CostKind;
  title: string;
  /** One line under the title: what it is, or why it is $0 for now. */
  note: string;
  cents: number;
};

export type LedgerMonth = {
  /** YYYY-MM. */
  month: string;
  costs: Cost[];
  /** Tips that came in that month (Ko-fi, after its fees). */
  cameInCents: number;
  /** The month isn't over yet: "so far". */
  partial?: boolean;
};

/** Rob's figures, one entry per month. Empty until he gives the first. */
export const LEDGER: LedgerMonth[] = [];

/**
 * Made-up figures shown only on the dev server, labelled as such, so the
 * section can be seen and reviewed before Rob's first month is in. Never
 * rendered in a production build.
 */
export const SAMPLE_LEDGER: LedgerMonth[] = [
  {
    month: "2026-12",
    partial: true,
    cameInCents: 2400,
    costs: [
      {
        kind: "hosting",
        title: "Hosting",
        note: "Vercel Pro, with tax",
        cents: 2156,
      },
      {
        kind: "ai",
        title: "AI models",
        note: "Pictures and voices, made in batches",
        cents: 1400,
      },
      {
        kind: "address",
        title: "The address",
        note: "myrtlebible.org, paid yearly",
        cents: 100,
      },
      {
        kind: "accounts",
        title: "Accounts",
        note: "Not on yet; Supabase and Resend, about $25 a month once they open",
        cents: 0,
      },
    ],
  },
];

/** The newest month, whatever order the list is kept in. */
export function latestMonth(ledger: LedgerMonth[]): LedgerMonth | null {
  return ledger.reduce<LedgerMonth | null>(
    (best, m) => (best === null || m.month > best.month ? m : best),
    null,
  );
}

export function monthCost(m: LedgerMonth): number {
  return m.costs.reduce((sum, c) => sum + c.cents, 0);
}

/** "$21.56", "$1,024.00". */
export function dollars(cents: number): string {
  return `$${(cents / 100).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/** "December 2026". */
export function monthName(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Tips paid the whole month, to the cent. */
export function covered(m: LedgerMonth): boolean {
  return m.cameInCents >= monthCost(m);
}

/**
 * How much of the month's costs tips covered, as a whole percent, rounded
 * down so a month a cent short never reads as 100.
 */
export function coveredPercent(m: LedgerMonth): number {
  const cost = monthCost(m);
  if (cost === 0) return 100;
  // Multiply first: 2900 / 10000 * 100 is 28.999… in floating point.
  return Math.floor((m.cameInCents * 100) / cost);
}
