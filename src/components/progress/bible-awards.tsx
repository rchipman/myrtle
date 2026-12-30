import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";
import { BookAward } from "@/components/myrtle/book-stamp";
import { Wreath } from "@/components/myrtle/wreath";
import {
  AWARD,
  AWARD_NAME,
  AWARD_PANEL,
  FAINT,
  EARNED_WIDE,
  ONE_LEFT,
  awardsClass,
  earnedNameLines,
  NOTHING_EARNED,
  NOTHING_EARNED_LINE,
  ROW,
  sectionNameLines,
} from "@/components/progress/award-row";
import { TierLine, type BookWon } from "@/components/progress/tier-mark";
import { cn } from "@/lib/cn";
import type { ArcAward, BiblePanel } from "@/components/progress/bible-panel";
import {
  BIBLE_TIERS,
  type BibleAward,
  type BibleTier,
  type SectionAward,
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
 * The Bible's awards (awards-look, awards-arc-row), hardest first
 * (awards-hardest-first; Rob, 2026-12-29): the whole Bible, then each
 * testament, five tiers side by side, then The Whole Story's seven arcs, one
 * stamp each. Under a testament's tiers, one stamp for each of its sections
 * (awards-section-stamps). What is to come is drawn faint. The whole Bible alone wears the wreath. Where a row doesn't fit
 * beside its name (a phone, a tablet), its awards swipe sideways.
 * A testament's row is also the way to its test (`tests`, testament-tests).
 * With `hideUnearned` (awards-hide-unearned) only what is earned shows, and a
 * testament whose test is open or passed keeps its row for the way to it.
 */
export function BibleAwards({
  panel: { arcs, awards, sections, earned, total },
  tests,
  hideUnearned = false,
}: {
  panel: BiblePanel;
  tests?: Record<Testament, TestamentTestStanding>;
  hideUnearned?: boolean;
}) {
  const shown = <T extends { earned: boolean }>(list: readonly T[]) =>
    hideUnearned ? list.filter((x) => x.earned) : list;
  const rows = awards
    .map((a) => ({
      a,
      tiers: BIBLE_TIERS.filter((t) => !hideUnearned || a.earned.has(t)),
      stamps: shown(sections.filter((s) => s.testament === a.id)),
      all: sections.filter((s) => s.testament === a.id).length,
      test: a.id === "whole" ? undefined : tests?.[a.id],
    }))
    .filter(
      ({ tiers, stamps, test }) =>
        tiers.length > 0 || stamps.length > 0 || test?.open || test?.tier,
    );
  const arcsShown = shown(arcs);
  return (
    <div className={cn(PANEL_RAISED, AWARD_PANEL)}>
      <p className="text-right font-ui text-sm text-ink-muted tabular-nums">
        {earned} of {total} earned
      </p>
      {rows.length + arcsShown.length === 0 && (
        <p className={NOTHING_EARNED_LINE}>{NOTHING_EARNED}</p>
      )}
      <ul className="mt-2 divide-y divide-rule">
        {rows.map(({ a, tiers, stamps, all, test }) => (
          <li
            key={a.id}
            className={cn(ROW, tiers.length + stamps.length === 1 && ONE_LEFT)}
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
                {tiers.length || !stamps.length || test?.open
                  ? standing(a, waits(test))
                  : `${stamps.length} ${stamps.length === 1 ? "section" : "sections"} read`}
              </p>
              {test && a.id !== "whole" && (
                <TestLink testament={a.id} award={a} test={test} />
              )}
            </div>
            {tiers.length > 0 && (
              <ul
                // so the keyboard can reach a row that swipes, in Safari too
                tabIndex={0}
                aria-label={`${a.name}, ${hideUnearned ? "awards earned" : "five awards"}`}
                className={cn(
                  awardsClass(tiers.length, BIBLE_TIERS.length, "grid-cols-5"),
                  a.id === "whole" &&
                    tiers.length < BIBLE_TIERS.length &&
                    EARNED_WIDE,
                )}
              >
                {tiers.map((t) => (
                  <TierItem key={t} award={a} tier={t} />
                ))}
              </ul>
            )}
            {stamps.length > 0 && (
              <SectionStamps
                name={a.name}
                sections={stamps}
                total={all}
                headed={tiers.length > 0}
              />
            )}
          </li>
        ))}
        {arcsShown.length > 0 && <ArcRow arcs={arcs} shown={arcsShown} />}
      </ul>
    </div>
  );
}

/** A testament's sections, under its tiers: the same two columns. */
function SectionStamps({
  name,
  sections,
  total,
  headed,
}: {
  name: string;
  sections: readonly SectionAward[];
  /** How many the testament has, shown or not. */
  total: number;
  /** Under the tiers they need a heading; alone they stand beside the name. */
  headed: boolean;
}) {
  return (
    <>
      {headed && (
        <div className="mt-(--space-3)">
          <h4 className="font-ui text-sm font-medium">Its sections</h4>
          <p className="font-ui text-xs text-ink-muted">
            A stamp for each one you read through
          </p>
        </div>
      )}
      <ul
        tabIndex={0}
        aria-label={`${name}, section stamps`}
        className={cn(
          awardsClass(
            sections.length,
            total,
            total > 3 ? "grid-cols-6" : "grid-cols-3",
          ),
          headed && "@5xl:mt-(--space-3)",
        )}
      >
        {sections.map((s) => (
          <StampItem
            key={s.id}
            name={s.name}
            earned={s.earned}
            size={72}
            bare
            nameLines={
              sections.length === total
                ? sectionNameLines(total)
                : earnedNameLines(sections.map((x) => x.name))
            }
            progress={`${s.read} of ${s.chapters} chapters`}
          />
        ))}
      </ul>
    </>
  );
}

/** An award of one stamp, no tiers: an arc or a section. */
function StampItem({
  name,
  earned,
  size,
  bare,
  nameLines,
  progress,
}: {
  name: string;
  earned: boolean;
  size: number;
  /** No name round the rim, where it would be too small to read. */
  bare?: boolean;
  /** Room for the row's longest name, so the counts line up. */
  nameLines: string;
  progress: string;
}) {
  return (
    <li className={AWARD}>
      <span
        role="img"
        aria-label={`${name} stamp${earned ? "" : ", not yet"}`}
        className={cn(
          // under a testament's stamp in size, as the lesser award
          "mb-(--space-2) grid @max-5xl:scale-[0.825]",
          !earned && FAINT,
        )}
      >
        <BookAward book={name} earned size={size} bare={bare} />
      </span>
      <span className={cn(AWARD_NAME, nameLines, !earned && "text-ink-muted")}>
        {name}
      </span>
      <span className="font-ui text-xs text-ink-muted tabular-nums">
        {progress}
      </span>
    </li>
  );
}

/** The Whole Story's arcs, each finished when its visa is in the passport. */
function ArcRow({
  arcs,
  shown,
}: {
  arcs: readonly ArcAward[];
  shown: readonly ArcAward[];
}) {
  const done = arcs.filter((a) => a.earned).length;
  return (
    <li className={cn(ROW, shown.length === 1 && ONE_LEFT)}>
      <div>
        <h3 className="type-headline-s">The Whole Story</h3>
        <p className="font-ui text-xs text-ink-muted tabular-nums">
          {arcs.length} arcs, {arcs.reduce((n, a) => n + a.steps, 0)} steps
        </p>
        <p className="mt-1 font-ui text-xs text-ink-muted tabular-nums">
          {done || "No"} {done === 1 ? "arc" : "arcs"} finished
          {done ? "" : " yet"}
        </p>
      </div>
      <ul
        tabIndex={0}
        aria-label={`The Whole Story, ${shown.length === arcs.length ? "seven stamps" : "stamps earned"}`}
        className={awardsClass(shown.length, arcs.length, "grid-cols-7")}
      >
        {shown.map((a) => (
          <StampItem
            key={a.title}
            name={a.title}
            earned={a.earned}
            size={80}
            nameLines={
              shown.length === arcs.length
                ? "@5xl:min-h-[2lh]"
                : earnedNameLines(shown.map((x) => x.title))
            }
            progress={`${a.stamped ? `${a.stamped} of ` : ""}${a.steps} steps`}
          />
        ))}
      </ul>
    </li>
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
    <li className={AWARD}>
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
      {!whole && <TierLine {...mark(tier)} earned={has} />}
      <span className={cn(AWARD_NAME, !has && "text-ink-muted")}>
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
  const stamp = (size: number): ReactNode => (
    <span
      className={cn(
        "grid",
        !earned && (won === "gold" ? "opacity-35 grayscale" : FAINT),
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
