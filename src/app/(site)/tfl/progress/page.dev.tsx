import type { Metadata } from "next";
import Link from "@/components/myrtle/link";
import { notFound } from "next/navigation";
import { AUDIT, BUILT } from "@/lib/content/mvp-status";
import { cn } from "@/lib/cn";
import { BooksView, GoalsView } from "./counts";

export const metadata: Metadata = {
  title: "Progress",
  robots: { index: false },
};

/**
 * Myrtle's counted progress: the MVP goals and the books and Atlas, counted
 * from the content itself, and the site audit. These read Myrtle's own
 * content, so they stay here; the plan, status and checks moved to the
 * studio hub (Rob, 2026-12-14: "lets make the move"). Dev only.
 */
export const instant = false;

const VIEWS = [
  ["goals", "MVP goals, counted"],
  ["books", "Books and Atlas, counted"],
  ["audit", "Site audit and what is built"],
] as const;

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.TFL_REVIEW_BUILD !== "1"
  )
    notFound();
  const q = await searchParams;
  const v = VIEWS.some(([id]) => id === q.view) ? q.view : "goals";
  return (
    <div className="space-y-(--space-5) py-10">
      <header className="max-w-3xl space-y-2">
        <h1 className="font-reading text-4xl font-medium">Progress</h1>
        <p className="text-ink-muted">
          What is built, counted from the content. The plan, status and checks
          live in the{" "}
          <a href="http://studio.localhost:4400/p/myrtle" className="underline">
            studio hub
          </a>
          ; <Link href="/tfl/progress/everything">everything built</Link> lists
          each piece with a link.
        </p>
      </header>
      <nav aria-label="Progress views" className="flex flex-wrap gap-2">
        {VIEWS.map(([id, label]) => (
          <Link
            key={id}
            href={id === "goals" ? "/tfl/progress" : `/tfl/progress?view=${id}`}
            // The counted views take minutes: never fetch them unasked.
            prefetch={false}
            aria-current={v === id ? "page" : undefined}
            className={cn(
              "rounded-full border px-3 py-1 text-xs",
              v === id
                ? "border-ink bg-ink text-on-ink"
                : "border-rule text-ink-muted hover:border-ink",
            )}
          >
            {label}
          </Link>
        ))}
      </nav>
      {v === "goals" && <GoalsView />}
      {v === "books" && <BooksView />}
      {v === "audit" && (
        <div className="max-w-4xl space-y-6 text-sm">
          <ol className="space-y-3">
            {AUDIT.map((a) => (
              <li key={a.title} className="space-y-1">
                <p className="font-medium">
                  {a.title}{" "}
                  <span className="font-normal text-ink-muted">{a.date}</span>
                </p>
                <p className="text-ink-muted">{a.summary}</p>
              </li>
            ))}
          </ol>
          <ul className="list-disc space-y-1 pl-5">
            {BUILT.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
