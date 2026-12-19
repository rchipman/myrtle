import type { Metadata } from "next";
import { canonical, describe, pathTitle } from "@/lib/seo";
import { notFound } from "next/navigation";
import { PathBoard } from "@/components/path/path-board";
import { PathProvider } from "@/components/path/path-context";
import { pathIndex, visiblePath, visiblePaths } from "@/lib/content/paths";
import { MAIN_PATH, pathHref } from "@/lib/path-href";

/** With Cache Components a dynamic route needs at least one param; a placeholder 404s. */
export function generateStaticParams() {
  const params = visiblePaths()
    .filter((p) => p.id !== MAIN_PATH)
    .map((p) => ({ path: p.id }));
  return params.length > 0 ? params : [{ path: "__none__" }];
}

export async function generateMetadata({
  params,
}: PageProps<"/paths/[path]">): Promise<Metadata> {
  const path = visiblePath((await params).path);
  return path
    ? {
        title: pathTitle(path.title, path.sessions.length),
        description: describe(path.summary),
        ...canonical(pathHref(path.id)),
      }
    : {};
}

export const instant = false;

/** Every path but The Whole Story (which is /path): the same game board. */
export default async function Page({ params }: PageProps<"/paths/[path]">) {
  const { path: id } = await params;
  const path = id === MAIN_PATH ? null : visiblePath(id);
  if (!path) notFound();
  return (
    <PathProvider path={pathIndex(path.id)}>
      <PathBoard path={path} />
    </PathProvider>
  );
}
