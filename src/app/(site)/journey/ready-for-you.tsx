"use client";

import Link from "@/components/myrtle/link";
import {
  ChevronRight,
  Layers,
  ScrollText,
  type LucideIcon,
} from "lucide-react";
import type { BookTestRefs } from "@/app/api/journey/tests/route";
import { BOOKS, bookSlug } from "@/lib/bible/books";
import { cn } from "@/lib/cn";
import { bookTestStanding, TIERS } from "@/lib/progress/chapters";
import { useFetchedJson } from "@/lib/progress/hooks";
import type { OpenMilestone } from "@/lib/progress/milestones";
import type { PathInfo } from "@/lib/progress/path";
import { pathTestStanding } from "@/lib/progress/path-test";
import type { ProgressState } from "@/lib/progress/model";
import type { AwardFacts } from "@/lib/progress/rules";
import {
  TESTAMENTS,
  TESTAMENT_NAME,
  testamentTestHref,
  testamentTestId,
} from "@/lib/progress/testament-test";
import { CARD } from "@/lib/ui";

type Item = {
  key: string;
  href: string;
  icon: LucideIcon;
  title: string;
  detail: string;
};

const bookName = (id: string) =>
  BOOKS.find((b) => bookSlug(b) === id)?.name ?? id;
const pct = (n: number) => `${Math.round(n * 100)}%`;
const BRONZE = TIERS.at(-1)!.share;

/**
 * Every review and test that is open and not yet passed, each with its own
 * way in (Rob, 2026-12-13: "paths need a way to start their tests (same with
 * books) from the my journey page, a review and a test"). Hidden when there
 * is nothing waiting.
 */
export function ReadyForYou({
  progress,
  pending,
  canReview,
  paths,
  testaments,
}: {
  progress: ProgressState;
  pending: OpenMilestone[];
  canReview: boolean;
  paths: PathInfo[];
  testaments: AwardFacts["testamentTests"];
}) {
  const books = useFetchedJson<BookTestRefs[]>("/api/journey/tests");
  const items: Item[] = [];

  if (canReview)
    for (const m of pending)
      items.push({
        key: m.id,
        href: `/journey/review?m=${encodeURIComponent(m.id)}`,
        icon: Layers,
        title:
          m.kind === "book"
            ? `${bookName(m.of)} deck review`
            : m.kind === "cards"
              ? `Review of your ${m.of} cards`
              : "A look back at your cards",
        detail:
          m.kind === "book"
            ? "Every card in the book collected: a short review of them"
            : m.kind === "cards"
              ? "A short review of the cards you've collected"
              : "You reached a new step: a short review of your cards",
      });

  for (const b of books ?? []) {
    const s = bookTestStanding(progress, b.book, b.chapters);
    if (!s.open || s.tier) continue;
    items.push({
      key: `test:${b.book}`,
      href: `/read/${b.book}/test`,
      icon: ScrollText,
      title: `The ${b.title} test`,
      detail: s.best
        ? `Best so far ${pct(s.best.share)}; ${pct(BRONZE)} earns the bronze diamond`
        : "Every chapter question answered: the test is open",
    });
  }

  for (const p of paths) {
    const s = pathTestStanding(progress, p);
    if (!s.open || s.tier) continue;
    items.push({
      key: `path-test:${p.id}`,
      href: `/paths/${p.id}/test`,
      icon: ScrollText,
      title: `${/^the /i.test(p.title) ? "" : "The "}${p.title} test`,
      detail: s.best
        ? `Best so far ${pct(s.best.share)}; a good score seals your passport`
        : "Every step is gilt: the Scholar's test is open",
    });
  }

  for (const t of TESTAMENTS) {
    const s = testaments?.[t];
    if (!s?.open || s.tier) continue;
    items.push({
      key: testamentTestId(t),
      href: testamentTestHref(t),
      icon: ScrollText,
      title: `The ${TESTAMENT_NAME[t]} test`,
      detail: s.best
        ? `Best so far ${pct(s.best.share)}; ${pct(BRONZE)} earns Scholar bronze`
        : "Every book has its seal: the test is open",
    });
  }

  if (items.length === 0) return null;
  return (
    <section aria-labelledby="ready-for-you" className="mt-6">
      <h2 id="ready-for-you" className="type-kicker text-ink">
        Ready for you
      </h2>
      <ul className={cn(CARD, "mt-2 divide-y divide-rule p-0")}>
        {items.map(({ key, href, icon: Icon, title, detail }) => (
          <li key={key}>
            <Link
              href={href}
              className="flex min-h-16 items-center gap-4 px-5 py-4 transition-colors hover:bg-surface-sunken focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus sm:px-6"
            >
              <span
                aria-hidden
                className="flex size-11 shrink-0 items-center justify-center rounded-full border border-rule-strong bg-surface text-ink-muted shadow-[inset_0_0_0_3px_var(--color-surface-raised),inset_0_0_0_4px_var(--color-rule)]"
              >
                <Icon className="size-5" strokeWidth={1.5} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-reading text-xl leading-tight">
                  {title}
                </span>
                <span className="mt-0.5 block font-ui text-sm text-ink-muted">
                  {detail}
                </span>
              </span>
              <ChevronRight
                aria-hidden
                className="size-5 shrink-0 text-ink-muted"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
