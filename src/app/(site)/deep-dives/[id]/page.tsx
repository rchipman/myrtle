import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { canonical, describe, diveTitle } from "@/lib/seo";
import { DivePage, findDive } from "@/components/deep-dive/dive-page";
import { visibleDives } from "@/lib/content/site-content";

/** With Cache Components a dynamic route needs at least one param; a placeholder 404s. */
export function generateStaticParams() {
  const params = visibleDives().map((d) => ({ id: d.id }));
  return params.length > 0 ? params : [{ id: "__none__" }];
}

export async function generateMetadata({
  params,
}: PageProps<"/deep-dives/[id]">): Promise<Metadata> {
  const found = findDive((await params).id);
  return found
    ? {
        title: diveTitle(found.subject.name),
        description: describe(found.dive.dek),
        ...canonical(`/deep-dives/${found.dive.id}`),
      }
    : {};
}

/** The page depends wholly on the URL; opting out lets `notFound()` return a real 404. */
export const instant = false;

export default async function Page({ params }: PageProps<"/deep-dives/[id]">) {
  const found = findDive((await params).id);
  if (!found) notFound();
  return <DivePage found={found} />;
}
