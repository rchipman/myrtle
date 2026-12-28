import { breadcrumbs } from "@/lib/seo";

export type Crumb = { label: string; href: string };

/**
 * The trail over the Bible timeline and everything under it: Read first,
 * never the Atlas (seo-landing-pages, Rob, 2026-12-28). One list feeds both
 * the trail on the page (`Breadcrumb`) and the one given to Google
 * (`googleTrail`), so the two can't say different things.
 */
export const timelineTrail = (...below: Crumb[]): Crumb[] => [
  { label: "Read", href: "/read" },
  { label: "Bible timeline", href: "/eras" },
  ...below,
];

/** The Four Gospels pages sit under the era they belong to. */
export const gospelsTrail = (...below: Crumb[]): Crumb[] =>
  timelineTrail({ label: "The Life of Jesus", href: "/eras/jesus" }, ...below);

/** The same trail as search results' breadcrumbs, from the front page down. */
export const googleTrail = (trail: Crumb[]) =>
  breadcrumbs([
    ["Home", "/"],
    ...trail.map((c): [string, string] => [c.label, c.href]),
  ]);
