import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ReactNode } from "react";
import Image from "@/components/myrtle/media-image";
import { Check, X } from "lucide-react";
import { Button } from "@/components/myrtle/button";
import { DraftBadge } from "@/components/myrtle/draft-badge";
import { Footnote } from "@/components/myrtle/footnote";
import { Portrait } from "@/components/myrtle/portrait";
import { QuizChoice } from "@/components/myrtle/quiz-choice";
import { CollectibleCard } from "@/components/progress/collectible-card";
import { displayFace } from "@/lib/card-faces";
import { cn } from "@/lib/cn";
import { cardFaces } from "@/lib/content/site-content";
import {
  CARD,
  CARD_LINK,
  KICKER,
  PANEL_HEADING,
  PANEL_INSET,
  PANEL_RAISED,
} from "@/lib/ui";
import { ruleLine } from "./patterns-doc";

/**
 * Dos and don'ts (patterns-catalogue, Rob 2026-12-16: "Live pair, rule under
 * it"): for a RULES.md rule with a look, the right way beside the wrong one,
 * each built from the real components, with the rule's line and its why
 * under them, read from RULES.md so they never drift. `rule` is an excerpt
 * of the rule's line; check:design fails when RULES.md no longer holds it.
 * Each Don't breaks its rule on purpose, so this file is allowed the breaks
 * design-rules.ts would otherwise catch (design-rules-baseline.json).
 */
type Pair = { rule: string; do: ReactNode; dont: ReactNode };

const NOTES = { a: { n: 3 }, b: { n: 4 } };

function pairs(): Pair[] {
  const face = cardFaces()
    .map(displayFace)
    .find((f) => f.image);
  return [
    {
      rule: "A lone or leading action is the filled ink pill.",
      do: (
        <div className="flex flex-wrap gap-3">
          <Button>Continue reading</Button>
          <Button variant="secondary">Back to Ruth</Button>
        </div>
      ),
      dont: <Button variant="secondary">Back to The Exodus</Button>,
    },
    {
      rule: "never a grey or taupe fill",
      do: <Button>Start the path</Button>,
      dont: (
        <button
          type="button"
          className="inline-flex min-h-11 items-center rounded-pill border border-rule bg-surface-sunken px-5 type-ui-label text-ink-muted"
        >
          Start the path
        </button>
      ),
    },
    {
      rule: "Gold has three jobs and no others",
      do: <Button>Level up your card</Button>,
      dont: (
        <Button className="border-gilt bg-gilt text-ink hover:bg-gilt">
          Level up your card
        </Button>
      ),
    },
    {
      rule: "Cards and panels are `surface-raised`, never pure white.",
      do: (
        <div className={cn(PANEL_RAISED, "p-5")}>
          <p className={PANEL_HEADING}>Where you left off</p>
          <p className="mt-1 type-ui-caption text-ink-muted">Ruth 2</p>
        </div>
      ),
      dont: (
        <div className="rounded-lg border border-rule bg-white p-5 text-black">
          <p className={PANEL_HEADING}>Where you left off</p>
          <p className="mt-1 type-ui-caption">Ruth 2</p>
        </div>
      ),
    },
    {
      rule: "No semantic red or green",
      do: (
        <div className="grid gap-2">
          <QuizChoice letter="A" label="Moab" state="correct" lively={false} />
          <QuizChoice
            letter="B"
            label="Edom"
            state="incorrect"
            lively={false}
          />
        </div>
      ),
      dont: (
        <div className="grid gap-2 font-ui text-sm">
          <p className="rounded-lg border border-green-700 bg-green-100 px-4 py-3 text-green-900">
            A. Moab
          </p>
          <p className="rounded-lg border border-red-700 bg-red-100 px-4 py-3 text-red-900">
            B. Edom
          </p>
        </div>
      ),
    },
    {
      rule: "Portrait medallions always wear a solid ring",
      do: <Portrait id="ruth" size={96} />,
      dont: <Portrait id="ruth" size={96} ring={false} />,
    },
    {
      rule: "Text never sits on a painting inside a box",
      do: (
        <div>
          <Painting src={face?.image?.src} />
          <p className="mt-3 type-body-reading">
            God made people in his own image.
          </p>
        </div>
      ),
      dont: (
        <div className="relative">
          <Painting src={face?.image?.src} />
          <p
            className={cn(
              PANEL_RAISED,
              "absolute inset-x-6 bottom-4 p-3 type-ui-label",
            )}
          >
            God made people in his own image.
          </p>
        </div>
      ),
    },
    {
      rule: "Uncollected cards are face down, collected face up, everywhere",
      do: face ? (
        <div className="max-w-56">
          <CollectibleCard face={face} collected={false} heading="h4" />
        </div>
      ) : null,
      dont: face ? (
        <div className="max-w-56 opacity-40 grayscale">
          <CollectibleCard face={face} collected heading="h4" />
        </div>
      ) : null,
    },
    {
      rule: "Sentence case for headings, counts and badges",
      do: (
        <div>
          <p className={KICKER}>The book of Ruth</p>
          <p className="type-headline-s">Where you belong</p>
        </div>
      ),
      dont: (
        <div>
          <p className="font-ui text-xs font-semibold tracking-[0.16em] text-ink-muted uppercase">
            The book of Ruth
          </p>
          <p className="type-headline-s">Where You Belong</p>
        </div>
      ),
    },
    {
      rule: "Badges are one pill, `BADGE`",
      do: (
        <p className="type-ui-label">
          The Exile <DraftBadge />
        </p>
      ),
      dont: (
        <p className="type-ui-label">
          The Exile{" "}
          <span className="rounded-sm bg-ink px-1.5 py-0.5 text-xs font-bold tracking-widest text-on-ink uppercase">
            Draft
          </span>
        </p>
      ),
    },
    {
      rule: "Cite numbers and ranges",
      do: (
        <p className="type-body-reading">
          Boaz was a kinsman of Elimelech&rsquo;s clan.
          <Footnote id="a" notes={NOTES} />
          <Footnote id="b" notes={NOTES} />
        </p>
      ),
      dont: (
        <p className="type-body-reading">
          Boaz was a kinsman of Elimelech&rsquo;s clan.
          <sup className="text-gilt">3</sup>
          <sup className="text-gilt">4</sup>
        </p>
      ),
    },
    {
      rule: "Key phrases: one per idea, 8 words or fewer, weight 600, no colour.",
      do: (
        <p className="type-body-reading">
          Ruth chooses Naomi&rsquo;s people, and{" "}
          <strong className="key-phrase">the outsider becomes family</strong>.
        </p>
      ),
      dont: (
        <p className="type-body-reading">
          <strong className="text-gilt">Ruth chooses</strong> Naomi&rsquo;s
          people, and{" "}
          <strong className="text-gilt">
            the outsider becomes family in the line of the king
          </strong>
          .
        </p>
      ),
    },
    {
      rule: "Tooltips: the one shared `data-tip` tooltip",
      do: (
        <div className="flex items-center gap-3">
          <Button variant="quiet" data-tip="Hear the verse read aloud">
            Listen
          </Button>
          <span className="type-ui-caption text-ink-muted">
            Hover: the shared tip, at once
          </span>
        </div>
      ),
      dont: (
        <div className="flex items-center gap-3">
          <Button variant="quiet" title="Hear the verse read aloud">
            Listen
          </Button>
          <span className="type-ui-caption text-ink-muted">
            Hover: the browser&rsquo;s slow title
          </span>
        </div>
      ),
    },
    {
      rule: "A card that looks clickable has a visible action",
      do: (
        <a href="#dos" className={CARD_LINK}>
          <p className={PANEL_HEADING}>Ruth and Naomi</p>
          <p className="mt-1 type-ui-caption text-ink-muted">Step 3 of 16</p>
          <p className="mt-3 type-ui-label">Continue →</p>
        </a>
      ),
      dont: (
        <a href="#dos" className={cn(CARD, "block")}>
          <p className={PANEL_HEADING}>Ruth and Naomi</p>
          <p className="mt-1 type-ui-caption text-ink-muted">Step 3 of 16</p>
        </a>
      ),
    },
    {
      rule: "Never a lopsided half-empty row",
      do: (
        <div className="flex justify-center">
          <div className={cn(PANEL_INSET, "w-1/2 p-4 type-ui-caption")}>
            A narrow block, centred
          </div>
        </div>
      ),
      dont: (
        <div className="flex">
          <div className={cn(PANEL_INSET, "w-1/2 p-4 type-ui-caption")}>
            A narrow block, left alone
          </div>
        </div>
      ),
    },
    {
      rule: "Never scold:",
      do: (
        <p className={cn(PANEL_INSET, "p-4 type-ui-body")}>
          Not quite. Look again at verse 16.
        </p>
      ),
      dont: (
        <p className={cn(PANEL_INSET, "p-4 type-ui-body")}>
          Wrong! Incorrect answer.
        </p>
      ),
    },
    {
      rule: "Dates are BC and AD, never BCE or CE.",
      do: <p className="type-body-reading">About 1100 BC</p>,
      dont: <p className="type-body-reading">About 1100 BCE</p>,
    },
  ];
}

/** One of Myrtle's paintings, cropped wide. */
function Painting({ src }: { src?: string }) {
  if (!src) return null;
  return (
    <div className="relative aspect-video overflow-hidden rounded-md">
      <Image src={src} alt="" fill sizes="28rem" className="object-cover" />
    </div>
  );
}

/** The rule's words as plain text: backticks become code, emphasis goes. */
function RuleText({ text }: { text: string }) {
  return (
    <>
      {text
        .replace(/\*/g, "")
        .split("`")
        .map((part, i) =>
          i % 2 ? (
            <code key={i} className="font-mono">
              {part}
            </code>
          ) : (
            part
          ),
        )}
    </>
  );
}

function Side({ good, children }: { good: boolean; children: ReactNode }) {
  const Icon = good ? Check : X;
  return (
    <div
      className={cn(
        "min-w-0 rounded-lg border p-5",
        good ? "border-ink" : "border-dashed border-rule-strong",
      )}
    >
      <p
        className={cn(
          "mb-4 flex items-center gap-1.5 type-ui-label-s",
          good ? "text-ink" : "text-ink-muted",
        )}
      >
        <Icon aria-hidden className="size-4" strokeWidth={good ? 2.5 : 2} />
        {good ? "Do" : "Don’t"}
      </p>
      {children}
    </div>
  );
}

export function DosAndDonts() {
  const rules = readFileSync(
    join(process.cwd(), "docs/design-system/RULES.md"),
    "utf8",
  );
  return (
    <div className="grid grid-cols-1 gap-10">
      {pairs().map((p) => {
        const line = ruleLine(rules, p.rule);
        if (!line || !p.do) return null;
        return (
          <article key={p.rule}>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Side good>{p.do}</Side>
              <Side good={false}>{p.dont}</Side>
            </div>
            <p className="mt-3 max-w-3xl type-ui-body text-ink">
              <RuleText text={line.rule} />
            </p>
            <p className="mt-1 max-w-3xl type-ui-caption text-ink-muted">
              {line.why ? (
                <>
                  Why: <RuleText text={line.why} />{" "}
                </>
              ) : null}
              RULES.md, {line.section}.
            </p>
          </article>
        );
      })}
    </div>
  );
}
