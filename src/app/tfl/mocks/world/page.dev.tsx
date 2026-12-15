import type { Metadata } from "next";
import Link from "@/components/myrtle/link";
import { notFound } from "next/navigation";
import { ElsewhereMap } from "@/components/world/elsewhere-map";
import { elsewhere } from "@/lib/content/elsewhere";
import { cn } from "@/lib/cn";
import { ERA_YEARS, ERAS, type EraId } from "@/lib/story";

// a dev page reading ?era=: render on request
export const instant = false;

export const metadata: Metadata = {
  title: "Elsewhere in the world · Design system",
  robots: { index: false },
};

const SAMPLE: EraId[] = [
  "patriarchs",
  "exodus",
  "kingdom",
  "jesus",
  "early-church",
];

/**
 * The "Elsewhere in the world" map (Rob, 2026-12-12), as era and book pages
 * show it, for any era. Tried first: leader lines to cards round the map (too
 * busy), bare dots with hover cards (nothing to scan). Dev only.
 */
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ era?: string }>;
}) {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.TFL_REVIEW_BUILD !== "1"
  )
    notFound();
  const { era: asked } = await searchParams;
  const era = (SAMPLE as string[]).includes(asked ?? "")
    ? (asked as EraId)
    : "kingdom";

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="type-headline-l">Elsewhere in the world, on a map</h1>
      <p className="mt-2 max-w-prose font-ui text-ink-muted">
        Numbered dots on a small world map, the Bible&rsquo;s lands ringed, and
        the events listed below by number. Numbers that would overlap merge into
        one plain dot whose card lists them. Events in the Bible&rsquo;s own
        lands are left out, and no place shows more than two.
      </p>
      <nav className="mt-4 flex flex-wrap gap-2 font-ui text-sm">
        {SAMPLE.map((id) => (
          <Link
            key={id}
            href={`/tfl/mocks/world?era=${id}`}
            className={cn(
              "rounded-full border px-3 py-1",
              id === era
                ? "border-ink bg-ink text-page"
                : "border-rule text-ink hover:border-ink",
            )}
          >
            {ERAS.find((e) => e.id === id)?.label}
          </Link>
        ))}
      </nav>
      <section className="mt-8">
        <h2 className="type-headline-s">Elsewhere in the world</h2>
        <div className="mt-4">
          <ElsewhereMap
            events={elsewhere(ERA_YEARS[era])}
            atlasHref={`/atlas?era=${era}&world=1`}
          />
        </div>
      </section>
    </main>
  );
}
