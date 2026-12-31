/**
 * How long everything a reading plan can hold takes to read, for the plan
 * panel on My Journey (reading-plans-page). The paths are left out: the hub
 * has them already, for its passports. Prerendered; fetched once per tab, and
 * only where accounts are open.
 */
import { planCatalog } from "@/lib/content/plan-catalog";
import type { PlanCatalog } from "@/lib/progress/plans";

export type PlanSizes = Pick<PlanCatalog, "books" | "ideas">;

export async function GET() {
  const { books, ideas } = planCatalog();
  return Response.json({ books, ideas } satisfies PlanSizes);
}
