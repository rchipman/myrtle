import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { IdeaReading } from "@/components/myrtle/idea-reading";
import { PathBridge } from "@/components/path/path-bridge";
import { ViewRecorder } from "@/components/progress/reading";
import { Breadcrumb } from "@/components/shell/breadcrumb";
import { neighbours } from "@/lib/content/read";
import {
  visibleBook,
  visibleBooks,
  visibleIdeas,
} from "@/lib/content/site-content";
import { stripEmphasis } from "@/lib/emphasis";

/** With Cache Components a dynamic route needs at least one param; a placeholder 404s. */
export function generateStaticParams() {
  const params = visibleBooks().flatMap((b) =>
    visibleIdeas(b.id).map((i) => ({ book: b.id, idea: i.id })),
  );
  return params.length > 0 ? params : [{ book: "__none__", idea: "__none__" }];
}

function find(bookId: string, ideaId: string) {
  const book = visibleBook(bookId);
  if (!book) return undefined;
  const ideas = visibleIdeas(book.id);
  const idea = ideas.find((i) => i.id === ideaId);
  return idea ? { book, ideas, idea } : undefined;
}

export async function generateMetadata({
  params,
}: PageProps<"/read/[book]/[idea]">): Promise<Metadata> {
  const p = await params;
  const found = find(p.book, p.idea);
  return found
    ? {
        title: `${found.idea.title} · ${found.book.title}`,
        description: stripEmphasis(found.idea.body[0]).slice(0, 180),
      }
    : {};
}

/**
 * The whole page depends on the URL, so there is no shared shell to prefetch; opting out
 * of instant-navigation validation lets `notFound()` return a real 404 status.
 */
export const instant = false;

export default async function Page({
  params,
}: PageProps<"/read/[book]/[idea]">) {
  const p = await params;
  const found = find(p.book, p.idea);
  if (!found) notFound();
  const { book, ideas, idea } = found;

  const { prev, next } = neighbours(ideas, idea.id);
  const base = `/read/${book.id}`;

  return (
    <div className="pb-16">
      <Breadcrumb
        items={[
          { label: "Read", href: "/read" },
          { label: book.title, href: base },
          { label: idea.title },
        ]}
      />

      <ViewRecorder
        kind="idea"
        id={`${book.id}/${idea.id}`}
        title={idea.title}
        href={`${base}/${idea.id}`}
      />
      <IdeaReading
        book={book}
        idea={idea}
        afterTitle={<PathBridge idea={idea.id} />}
      />

      <nav
        aria-label="Ideas in this book"
        className="mt-12 grid max-w-3xl gap-4 border-t border-rule pt-6 sm:grid-cols-2"
      >
        {prev ? (
          <Link
            href={`${base}/${prev.id}`}
            rel="prev"
            className="group flex items-start gap-3 rounded-xl border border-rule bg-surface p-4 transition-colors hover:border-ink-muted"
          >
            <ArrowLeft aria-hidden className="mt-1 size-4 shrink-0" />
            <span>
              <span className="block font-sans text-xs tracking-[0.12em] text-ink-muted uppercase">
                Previous idea
              </span>
              <span className="mt-0.5 block font-serif text-lg leading-snug">
                {prev.title}
              </span>
            </span>
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link
            href={`${base}/${next.id}`}
            rel="next"
            className="group flex items-start justify-end gap-3 rounded-xl border border-rule bg-surface p-4 text-right transition-colors hover:border-ink-muted"
          >
            <span>
              <span className="block font-sans text-xs tracking-[0.12em] text-ink-muted uppercase">
                Next idea
              </span>
              <span className="mt-0.5 block font-serif text-lg leading-snug">
                {next.title}
              </span>
            </span>
            <ArrowRight aria-hidden className="mt-1 size-4 shrink-0" />
          </Link>
        ) : (
          <Link
            href={base}
            className="flex items-start justify-end gap-3 rounded-xl border border-rule bg-surface p-4 text-right transition-colors hover:border-ink-muted"
          >
            <span>
              <span className="block font-sans text-xs tracking-[0.12em] text-ink-muted uppercase">
                The last idea in this book
              </span>
              <span className="mt-0.5 block font-serif text-lg leading-snug">
                Back to {book.title}
              </span>
            </span>
          </Link>
        )}
      </nav>
    </div>
  );
}
