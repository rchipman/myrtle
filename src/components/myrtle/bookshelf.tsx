"use client";
/**
 * The Read shelf: all 66 books as spines in Bible order, grouped by genre,
 * on one shelf that scrolls sideways. A book Myrtle has written is a button:
 * it slides up off the shelf and opens below as a two-page spread (about the
 * book on the left, the short version and its ideas on the right). Books not
 * yet written stand quiet on the shelf, so the whole Bible is always in view.
 *
 * The open book is kept in the URL hash (#mark), so a link or a reload opens
 * it. Escape closes it and returns focus to its spine.
 */
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { CertaintyBadge } from "./certainty-badge";
import { DraftTag } from "./draft-tag";
import type { Certainty } from "@/lib/content/schema";
import { cn } from "@/lib/cn";

export type OpenBook = {
  id: string;
  title: string;
  draft: boolean;
  bigIdea: string;
  readingMinutes: number;
  context: Array<{ label: string; text: string; certainty: Certainty }>;
  ideas: Array<{ id: string; title: string }>;
};

export type ShelfBook = {
  osis: string;
  name: string;
  chapters: number;
  size: { height: number; width: number };
  /** Present when Myrtle has written the book. */
  book?: OpenBook;
};

export type ShelfGroup = { genre: string; label: string; books: ShelfBook[] };

const TONES = ["spine-tone-0", "spine-tone-1", "spine-tone-2"];

export function Bookshelf({ groups }: { groups: ShelfGroup[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const shelf = useRef<HTMLDivElement>(null);
  const spines = useRef(new Map<string, HTMLButtonElement>());
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const [edges, setEdges] = useState({ start: true, end: false });

  const written = groups.flatMap((g) => g.books.flatMap((b) => b.book ?? []));
  const open = written.find((b) => b.id === openId);

  const choose = useCallback((id: string | null) => {
    moved.current = true;
    setOpenId(id);
    history.replaceState(
      history.state,
      "",
      id ? `#${id}` : location.pathname + location.search,
    );
  }, []);

  // Open the book named in the hash, and follow later hash changes.
  useEffect(() => {
    const fromHash = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      if (!written.some((b) => b.id === id)) return;
      setOpenId(id);
      spines.current
        .get(id)
        ?.scrollIntoView({ inline: "center", block: "nearest" });
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
    // `written` is derived from props that don't change on this page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A book chosen by hand: take focus to its title once it has opened.
  useEffect(() => {
    if (!moved.current || !openId) return;
    heading.current?.focus({ preventScroll: true });
    heading.current
      ?.closest("section")
      ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [openId]);

  useEffect(() => {
    const el = shelf.current;
    if (!el) return;
    const update = () =>
      setEdges({
        start: el.scrollLeft <= 4,
        end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4,
      });
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  function close() {
    const id = openId;
    choose(null);
    if (id) spines.current.get(id)?.focus();
  }

  const scrollBy = (dir: 1 | -1) =>
    shelf.current?.scrollBy({
      left: dir * shelf.current.clientWidth * 0.8,
      behavior: "smooth",
    });

  let tone = 0;

  return (
    <div>
      <div className="relative">
        <div
          ref={shelf}
          className="bookshelf -mx-6 overflow-x-auto px-6 pt-8 sm:mx-0 sm:px-0"
          role="group"
          aria-label="The books of the Bible"
        >
          <div className="flex w-max items-end gap-(--space-5)">
            {groups.map((g) => (
              <section
                key={g.genre}
                aria-labelledby={`shelf-${g.genre}`}
                className="flex flex-col"
              >
                <ul className="flex items-end gap-0.5 border-b-[6px] border-rule-strong px-1">
                  {g.books.map((b) => {
                    const style = {
                      height: `${b.size.height}rem`,
                      width: `${b.size.width}rem`,
                    };
                    if (!b.book)
                      return (
                        <li key={b.osis}>
                          <span
                            style={style}
                            title={`${b.name}: not written yet`}
                            className="spine spine-unwritten"
                          >
                            <span className="spine-title">{b.name}</span>
                            <span className="sr-only">, not written yet</span>
                          </span>
                        </li>
                      );
                    const id = b.book.id;
                    const out = id === openId;
                    return (
                      <li key={b.osis}>
                        <button
                          type="button"
                          ref={(el) => {
                            if (el) spines.current.set(id, el);
                            else spines.current.delete(id);
                          }}
                          style={style}
                          onClick={() => choose(out ? null : id)}
                          aria-expanded={out}
                          aria-controls="shelf-open-book"
                          className={cn(
                            "spine spine-written",
                            TONES[tone++ % TONES.length],
                            out && "is-out",
                          )}
                        >
                          <span className="spine-title">{b.name}</span>
                          <span aria-hidden className="spine-mark" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <h2
                  id={`shelf-${g.genre}`}
                  className="mt-2 px-1 type-ui-overline text-ink-muted"
                >
                  {g.label}
                </h2>
              </section>
            ))}
          </div>
        </div>
        <div className="pointer-events-none absolute inset-y-0 -right-2 hidden items-center sm:flex">
          {!edges.end && (
            <button
              type="button"
              onClick={() => scrollBy(1)}
              className="shelf-arrow pointer-events-auto"
            >
              <ChevronRight aria-hidden className="size-5" />
              <span className="sr-only">Scroll the shelf right</span>
            </button>
          )}
        </div>
        <div className="pointer-events-none absolute inset-y-0 -left-2 hidden items-center sm:flex">
          {!edges.start && (
            <button
              type="button"
              onClick={() => scrollBy(-1)}
              className="shelf-arrow pointer-events-auto"
            >
              <ChevronLeft aria-hidden className="size-5" />
              <span className="sr-only">Scroll the shelf left</span>
            </button>
          )}
        </div>
      </div>

      <div id="shelf-open-book">
        {open ? (
          <OpenSpread
            key={open.id}
            book={open}
            headingRef={heading}
            onClose={close}
          />
        ) : (
          <p className="mt-(--space-5) type-ui-body text-ink-muted">
            The darker spines are written. Pick one to take it off the shelf.
          </p>
        )}
      </div>
    </div>
  );
}

function OpenSpread({
  book,
  headingRef,
  onClose,
}: {
  book: OpenBook;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  onClose: () => void;
}) {
  return (
    <section
      aria-labelledby="shelf-book-title"
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
      }}
      className="book-spread mt-(--space-6)"
    >
      <div className="book-page book-page-left">
        <p className="type-ui-overline text-ink-muted">About the book</p>
        <h2
          id="shelf-book-title"
          ref={headingRef}
          tabIndex={-1}
          className="mt-(--space-1) flex items-baseline gap-2 type-headline-m outline-none"
        >
          {book.title}
          {book.draft && <DraftTag />}
        </h2>
        <dl className="mt-(--space-5) space-y-(--space-4)">
          {book.context.map((c) => (
            <div key={c.label}>
              <dt className="flex flex-wrap items-center gap-2 type-ui-label text-ink">
                {c.label}
                <CertaintyBadge level={c.certainty} compact />
              </dt>
              <dd className="mt-1 font-reading text-[1.0625rem] leading-relaxed text-ink">
                {c.text}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="book-page book-page-right">
        <div className="flex items-start justify-between gap-4">
          <p className="type-ui-overline text-ink-muted">In brief</p>
          <button
            type="button"
            onClick={onClose}
            className="-mt-2 -mr-2 inline-flex size-11 items-center justify-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <X aria-hidden className="size-5" />
            <span className="sr-only">Put {book.title} back on the shelf</span>
          </button>
        </div>
        <p className="mt-(--space-1) type-lead text-pretty">{book.bigIdea}</p>
        <p className="mt-(--space-2) type-ui-caption text-ink-muted">
          {book.readingMinutes} min read · {book.ideas.length}{" "}
          {book.ideas.length === 1 ? "idea" : "ideas"}
        </p>

        {book.ideas.length > 0 && (
          <>
            <h3 className="mt-(--space-5) type-ui-overline text-ink-muted">
              The ideas
            </h3>
            <ol className="mt-(--space-2) divide-y divide-rule border-y border-rule">
              {book.ideas.map((idea, i) => (
                <li key={idea.id}>
                  <Link
                    href={`/read/${book.id}/${idea.id}`}
                    className="group flex items-baseline gap-3 py-2.5 font-reading text-[1.0625rem] leading-snug text-ink hover:bg-surface-sunken/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  >
                    <span className="w-5 shrink-0 text-right type-ui-caption text-ink-muted tabular-nums">
                      {i + 1}
                    </span>
                    <span className="underline decoration-transparent underline-offset-4 group-hover:decoration-rule-strong">
                      {idea.title}
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </>
        )}

        <Link
          href={`/read/${book.id}`}
          className="mt-(--space-5) inline-flex min-h-11 items-center gap-2 rounded-pill border border-ink bg-ink px-5 type-ui-label text-on-ink shadow-raised transition duration-200 hover:bg-ink/85 hover:shadow-lift focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus motion-reduce:transition-none"
        >
          Open {book.title}
          <ArrowRight aria-hidden className="size-4" />
        </Link>
      </div>
    </section>
  );
}
