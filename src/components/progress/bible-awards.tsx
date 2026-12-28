import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { BookAward } from "@/components/myrtle/book-stamp";
import { Wreath } from "@/components/myrtle/wreath";
import { TierMark, type BookWon } from "@/components/progress/journey-row";
import { cn } from "@/lib/cn";
import {
  BIBLE_AWARDS_TOTAL,
  BIBLE_TIERS,
  bibleAwardsEarned,
  type BibleAward,
  type BibleTier,
} from "@/lib/progress/bible-awards";
import {
  testamentTestHref,
  type TestamentTestStanding,
} from "@/lib/progress/testament-test";
import { BOOKS, bookSlug, type Testament } from "@/lib/bible/books";
import Link from "@/components/myrtle/link";
import { buttonClass } from "@/components/myrtle/button";
import { PANEL_RAISED } from "@/lib/ui";

type TierWords = {
  name: string;
  /** What its picture is, for a screen reader. */
  award: string;
  /** What it takes, for a testament and for the whole Bible. */
  testament: string;
  whole: string;
  /** The same as the next thing to do, in the row's standing line. */
  nextTestament: string;
  nextWhole: string;
};

const TIER: Record<BibleTier, TierWords> = {
  explorer: {
    name: "Explorer",
    award: "Explorer stamp",
    testament: "Every chapter read",
    whole: "Both testaments read",
    nextTestament: "every chapter read",
    nextWhole: "both testaments read",
  },
  plus: {
    name: "Explorer plus",
    award: "Explorer plus stamp",
    testament: "Read and reflected on",
    whole: "Read and reflected on",
    nextTestament: "a reflection on every book",
    nextWhole: "a reflection on every book",
  },
  bronze: {
    name: "Scholar bronze",
    award: "bronze seal",
    testament: "80% on its test",
    whole: "Bronze on both tests",
    nextTestament: "80% on its test",
    nextWhole: "Scholar bronze on both testament tests",
  },
  silver: {
    name: "Scholar silver",
    award: "silver seal",
    testament: "90% on its test",
    whole: "Silver on both tests",
    nextTestament: "90% on its test",
    nextWhole: "Scholar silver on both testament tests",
  },
  gold: {
    name: "Scholar gold",
    award: "gold seal",
    testament: "Every answer right",
    whole: "Gold on both tests",
    nextTestament: "every answer right on its test",
    nextWhole: "Scholar gold on both testament tests",
  },
};

/** The bar mark a tier wears: a finished book's own diamonds. */
const mark = (tier: BibleTier): { won: BookWon; reflected?: boolean } =>
  tier === "explorer" || tier === "plus"
    ? { won: "stamp", reflected: tier === "plus" }
    : { won: tier };

/** "Explorer plus. Next: 80% on its test". A test that is open and not yet
 * passed comes first once its chapters are read, as its button stands under
 * this line. */
function standing({ id, highest, next }: BibleAward, testWaits: boolean) {
  const words = testWaits && highest ? TIER.bronze : next && TIER[next];
  return [
    highest ? `${TIER[highest].name}.` : "Not earned yet.",
    words
      ? `Next: ${id === "whole" ? words.nextWhole : words.nextTestament}`
      : "Every tier earned",
  ].join(" ");
}

/**
 * The Bible's awards (awards-look; Rob, 2026-12-28): the whole Bible and each
 * testament, five tiers side by side, the ones to come drawn faint. The whole
 * Bible alone wears the wreath. Where the
 * five don't fit beside the name (a phone, a tablet), a row's tiers swipe sideways.
 * A testament's row is also the way to its test (`tests`, testament-tests).
 */
export function BibleAwards({
  awards,
  tests,
}: {
  awards: readonly BibleAward[];
  tests?: Record<Testament, TestamentTestStanding>;
}) {
  return (
    <div
      className={cn(
        PANEL_RAISED,
        "@container px-(--pad) py-5 [--pad:1.25rem] sm:[--pad:1.5rem]",
      )}
    >
      <p className="text-right font-ui text-sm text-ink-muted tabular-nums">
        {bibleAwardsEarned(awards)} of {BIBLE_AWARDS_TOTAL} earned
      </p>
      <ul className="mt-2 divide-y divide-rule">
        {awards.map((a) => (
          <li
            key={a.id}
            className="grid grid-cols-[minmax(0,1fr)] gap-(--space-3) py-(--space-5) @5xl:grid-cols-[13rem_minmax(0,1fr)] @5xl:items-center"
          >
            <div>
              <h3
                className={
                  a.id === "whole" ? "type-headline-m" : "type-headline-s"
                }
              >
                {a.name}
              </h3>
              <p className="font-ui text-xs text-ink-muted tabular-nums">
                {a.books} books, {a.chapters.toLocaleString("en-US")} chapters
              </p>
              <p className="mt-1 font-ui text-xs text-ink-muted">
                {standing(a, a.id !== "whole" && waits(tests?.[a.id]))}
              </p>
              {tests && a.id !== "whole" && (
                <TestLink testament={a.id} award={a} test={tests[a.id]} />
              )}
            </div>
            <ul
              // so the keyboard can reach a row that swipes, in Safari too
              tabIndex={0}
              aria-label={`${a.name}, five awards`}
              className="grid grid-cols-5 gap-(--space-2) [scrollbar-width:none] @max-5xl:-mx-(--pad) @max-5xl:flex @max-5xl:snap-x @max-5xl:snap-mandatory @max-5xl:scroll-px-(--pad) @max-5xl:overflow-x-auto @max-5xl:px-(--pad)"
            >
              {BIBLE_TIERS.map((t) => (
                <TierItem key={t} award={a} tier={t} />
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A test that is open, with no tier yet. */
const waits = (t?: TestamentTestStanding) => !!t?.open && !t.tier;

/**
 * The way to a testament's test, under its standing. A Scholar sees how many
 * books are sealed, with a link to the next one, then a button once the test
 * opens; after a tier, a quiet link to sit it again. An Explorer who has a
 * stamp here gets a link to the test's page, which says who it is for.
 */
function TestLink({
  testament,
  award,
  test,
}: {
  testament: Testament;
  award: BibleAward;
  test: TestamentTestStanding;
}) {
  const { sealed, total, next } = test.books;
  if (!test.open && !award.highest && !sealed) return null;
  const href = testamentTestHref(testament);
  const quiet =
    "inline-flex min-h-11 items-center font-ui text-sm text-ink link-underline";
  if (test.tier || !test.scholar) {
    const words = test.tier ? "Take its test again" : "See how its test opens";
    return (
      <Link
        href={href}
        aria-label={`${words}: ${award.name}`}
        className={quiet}
      >
        {words}
      </Link>
    );
  }
  return (
    <>
      <p className="mt-1 font-ui text-xs text-ink-muted tabular-nums">
        {sealed} of {total} books sealed.{" "}
        {test.open ? "The test is open." : `The test opens at all ${total}.`}
      </p>
      {test.open ? (
        <Link
          href={href}
          aria-label={`Take the test: ${award.name}`}
          className={cn("mt-(--space-3)", buttonClass("primary"))}
        >
          Take the test
          <ArrowRight aria-hidden className="size-4" />
        </Link>
      ) : (
        next && (
          <Link href={`/read/${next}#test`} className={quiet}>
            Go to {BOOKS.find((b) => bookSlug(b) === next)?.name}
          </Link>
        )
      )}
    </>
  );
}

function TierItem({ award, tier }: { award: BibleAward; tier: BibleTier }) {
  const whole = award.id === "whole";
  const has = award.earned.has(tier);
  const words = TIER[tier];
  return (
    <li className="flex flex-col items-center gap-(--space-1) text-center @max-5xl:w-32 @max-5xl:shrink-0 @max-5xl:snap-start">
      <span
        role="img"
        aria-label={`${award.name}, ${words.award}${has ? "" : ", not yet"}`}
        className={cn(
          "grid w-full grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] place-items-center",
          whole ? "h-33 @5xl:h-42" : "h-23 @5xl:h-28",
        )}
      >
        <BibleTierArt award={award} tier={tier} earned={has} />
      </span>
      {!whole && (
        <svg
          aria-hidden
          viewBox="-26 -7 52 14"
          className={cn(
            "h-3.5 w-13",
            has ? "text-ink" : "text-ink-faint grayscale",
          )}
        >
          <TierMark
            {...mark(tier)}
            bar={has ? undefined : "var(--rule-strong)"}
          />
        </svg>
      )}
      <span
        className={cn(
          "font-reading text-xs leading-tight @5xl:text-sm",
          !has && "text-ink-muted",
        )}
      >
        {words.name}
      </span>
      <span className="font-ui text-xs text-ink-muted">
        {whole ? words.whole : words.testament}
      </span>
    </li>
  );
}

/** One tier's stamp or seal, in its own metal; faint until it is earned. */
function BibleTierArt({
  award,
  tier,
  earned,
}: {
  award: BibleAward;
  tier: BibleTier;
  earned: boolean;
}) {
  const whole = award.id === "whole";
  const { won, reflected } = mark(tier);
  // drawn as if earned: what is to come shows its own tier, only fainter
  const stamp = (size: number): ReactNode => (
    <span
      className={cn(
        "grid",
        !earned && "opacity-35 grayscale",
        // on ink the cream disc would still glow; the dark wax doesn't
        !earned && won !== "gold" && "ink:opacity-20",
      )}
    >
      <BookAward
        book={award.name}
        tier={won === "stamp" ? null : won}
        earned
        size={size}
      />
    </span>
  );
  return (
    <span
      className={cn(
        "grid place-items-center",
        // a narrow panel's are the same drawing, smaller
        whole ? "@max-5xl:scale-[0.78]" : "@max-5xl:scale-[0.825]",
      )}
    >
      {whole ? (
        <Wreath won={won} reflected={reflected} size={156} faint={!earned}>
          {stamp(won === "gold" ? 99 : 112)}
        </Wreath>
      ) : (
        stamp(92)
      )}
    </span>
  );
}
