import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { canonical, describe } from "@/lib/seo";
import { DivePage, findDive } from "@/components/deep-dive/dive-page";
import { visibleDives } from "@/lib/content/site-content";

/** With Cache Components a dynamic route needs at least one param; a placeholder 404s. */
export function generateStaticParams() {
  const params = visibleDives().flatMap((d) =>
    (d.sittings ?? []).map((s) => ({ id: d.id, sitting: s.id })),
  );
  return params.length > 0 ? params : [{ id: "__none__", sitting: "__none__" }];
}

export async function generateMetadata({
  params,
}: PageProps<"/deep-dives/[id]/[sitting]">): Promise<Metadata> {
  const { id, sitting } = await params;
  const found = findDive(id);
  const s = found?.dive.sittings?.find((x) => x.id === sitting);
  return found && s
    ? {
        title: `${s.title} · ${found.subject.name} in the Bible`,
        description: describe(s.question),
        ...canonical(`/deep-dives/${id}/${sitting}`),
      }
    : {};
}

/** The page depends wholly on the URL; opting out lets `notFound()` return a real 404. */
export const instant = false;

export default async function Page({
  params,
}: PageProps<"/deep-dives/[id]/[sitting]">) {
  const { id, sitting } = await params;
  const found = findDive(id);
  if (!found) notFound();
  return <DivePage found={found} sittingId={sitting} />;
}
