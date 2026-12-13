import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PathTestPage } from "@/components/path/path-test-page";
import { visiblePath, visiblePaths } from "@/lib/content/paths";
import { MAIN_PATH } from "@/lib/path-href";

/** With Cache Components a dynamic route needs at least one param; a placeholder 404s. */
export function generateStaticParams() {
  const params = visiblePaths()
    .filter((p) => p.id !== MAIN_PATH)
    .map((p) => ({ path: p.id }));
  return params.length > 0 ? params : [{ path: "__none__" }];
}

export async function generateMetadata({
  params,
}: PageProps<"/paths/[path]/test">): Promise<Metadata> {
  const path = visiblePath((await params).path);
  return path ? { title: `${path.title} test`, robots: { index: false } } : {};
}

export const instant = false;

/** A path's test; The Whole Story's is /path/test. */
export default async function Page({
  params,
}: PageProps<"/paths/[path]/test">) {
  const { path: id } = await params;
  if (id === MAIN_PATH) notFound();
  return <PathTestPage id={id} />;
}
