import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { ArrowLeft, ArrowRight, Library, X } from "lucide-react";
import { BookStamp } from "@/components/myrtle/book-stamp";
import { GrowingSprig } from "@/components/myrtle/growing-sprig";
import { SourcesList } from "@/components/myrtle/sources-list";
import { claimSourceIds } from "@/lib/content/read";
import { sourcesById, visibleIdeas } from "@/lib/content/site-content";

/**
 * Mock (Rob, 2026-12-11): the Explorer stamp in the quiz's medallion, and
 * quiet places to show an idea's sources in the card reader and on a path
 * step. Dev only.
 */

function Frame({
  page = "Page 3 of 5",
  topExtra,
  children,
  footExtra,
  forward = "Next",
}: {
  page?: string;
  topExtra?: ReactNode;
  children: ReactNode;
  footExtra?: ReactNode;
  forward?: string;
}) {
  return (
    <div className="w-full max-w-[34rem] overflow-hidden rounded-xl border border-rule bg-surface-raised shadow-sm">
      <div className="flex items-center gap-3 border-b border-rule px-5 py-3 font-ui text-sm text-ink-muted">
        <X aria-hidden className="size-4" />
        <span>Genesis · idea 1 of 17</span>
        <span className="ml-auto flex items-center gap-3">
          {topExtra}
          <span>{page}</span>
        </span>
      </div>
      <div className="px-6 py-5">{children}</div>
      <div className="flex items-center gap-3 border-t border-rule px-5 py-3 font-ui text-sm">
        <span className="flex items-center gap-1.5 text-ink-muted">
          <ArrowLeft aria-hidden className="size-4" /> Previous page
        </span>
        {footExtra}
        <span className="ml-auto flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-on-ink">
          {forward} <ArrowRight aria-hidden className="size-4" />
        </span>
      </div>
    </div>
  );
}

const PAGE_TEXT =
  "Chapter 2 gives a second account, where God forms a man from the dust and plants a garden. Many readers see two angles on one story. Babylonian texts such as the Enuma Elish also begin with order coming out of chaos, but they speak of many gods. Genesis speaks of one.";

function Quiz({ medallion }: { medallion: ReactNode }) {
  return (
    <Frame page="Question 2 of 4" forward="Next question">
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1">
          <p className="type-kicker text-ink">Check your understanding</p>
          <p className="mt-2 font-reading text-[1.3125rem] leading-snug text-ink">
            According to Genesis 1, what did God say about the world after
            making it?
          </p>
        </div>
        {medallion}
      </div>
      <ul className="mt-4 space-y-2 font-ui text-sm">
        {["It was very good", "It was in need of repair"].map((c) => (
          <li key={c} className="rounded-lg border border-rule px-3 py-2">
            {c}
          </li>
        ))}
      </ul>
    </Frame>
  );
}

/** The stamp inks in: grey and faint at none right, full green at all right. */
function StampFilter({ x }: { x: number }) {
  return (
    <div
      aria-hidden
      className="grid size-20 shrink-0 place-items-center"
      style={{
        filter: `grayscale(${1 - x}) opacity(${0.35 + 0.65 * x})`,
      }}
    >
      <BookStamp book="Genesis" disc size={80} />
    </div>
  );
}

function Option({
  letter,
  title,
  note,
  children,
}: {
  letter: string;
  title: string;
  note: string;
  children: ReactNode;
}) {
  return (
    <section className="mt-10">
      <h3 className="type-ui-heading text-ink">
        {letter}. {title}
      </h3>
      <p className="mt-1 max-w-3xl font-ui text-sm text-ink-muted">{note}</p>
      <div className="mt-4 flex flex-wrap items-start gap-6">{children}</div>
    </section>
  );
}

function Sheet({ sources }: { sources: ReturnType<typeof sourcesById> }) {
  return (
    <div className="w-full max-w-[34rem] rounded-xl border border-rule bg-surface p-5 shadow-md">
      <div className="mb-3 flex items-center gap-2">
        <Library aria-hidden className="size-4 text-ink-muted" />
        <p className="type-ui-heading text-ink">
          Where this idea’s outside facts come from
        </p>
        <X aria-hidden className="ml-auto size-4 text-ink-muted" />
      </div>
      <SourcesList sources={sources.slice(0, 5)} heading={null} />
      <p className="mt-3 font-ui text-xs text-ink-muted">
        + {sources.length - 5} more · each links to the source and to its entry
        on Our sources
      </p>
    </div>
  );
}

export default function QuizAndSourcesMock() {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.TFL_REVIEW_BUILD !== "1"
  )
    notFound();
  const idea = visibleIdeas("genesis").find((i) => i.id === "good-world");
  const sources = idea ? sourcesById(claimSourceIds(idea.claims)) : [];
  const n = sources.length;
  const quietLink =
    "inline-flex items-center gap-1.5 text-ink-muted link-underline";

  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <h1 className="type-headline-m">Quiz stamp and sources (mock)</h1>
      <p className="mt-2 max-w-3xl font-reading text-lg text-ink-muted">
        Genesis, “A good world”, with its {n} real sources. Nothing here is
        live.
      </p>

      <h2 className="mt-12 type-headline-s">1. The quiz medallion</h2>
      <Option
        letter="Now"
        title="The growing sprig"
        note="A leaf pair unfurls for each right answer."
      >
        <Quiz
          medallion={
            <div className="grid size-20 shrink-0 place-items-center rounded-full border border-rule bg-surface-sunken">
              <GrowingSprig grown={2 / 4} bloom={false} size={60} />
            </div>
          }
        />
      </Option>
      <Option
        letter="A"
        title="The Explorer stamp, inking in"
        note="The book’s green stamp, grey and faint at the start, gaining colour with each right answer. Same size as the sprig. Shown at 0, 2 and 4 of 4."
      >
        {[0, 2, 4].map((r) => (
          <div key={r} className="flex flex-col items-center gap-2">
            <div className="rounded-xl border border-rule bg-surface-raised p-4">
              <StampFilter x={r / 4} />
            </div>
            <span className="font-ui text-xs text-ink-muted">{r} of 4</span>
          </div>
        ))}
        <Quiz medallion={<StampFilter x={2 / 4} />} />
      </Option>
      <Option
        letter="B"
        title="The Explorer stamp, pressed at the end"
        note="Faint the whole way through; when the last answer is right it presses in at full colour, with a small stamp motion."
      >
        <Quiz medallion={<StampFilter x={0} />} />
        <div className="flex flex-col items-center gap-2">
          <div className="rounded-xl border border-rule bg-surface-raised p-4">
            <StampFilter x={1} />
          </div>
          <span className="font-ui text-xs text-ink-muted">
            after the last right answer
          </span>
        </div>
      </Option>

      <h2 className="mt-16 type-headline-s">2. Sources in the key idea deck</h2>
      <p className="mt-2 max-w-3xl font-ui text-sm text-ink-muted">
        Each opens the same small sheet (shown at the end). The sources are the
        idea’s, not the page’s, since the pages don’t say which fact is on which
        page yet.
      </p>
      <Option
        letter="C"
        title="In the top bar, beside the page count"
        note="Always there, never in the reading. Recommended: it is where people look for “about this” and it costs the page nothing."
      >
        <Frame
          topExtra={
            <span className={quietLink}>
              <Library aria-hidden className="size-4" />
              Sources
            </span>
          }
        >
          <p className="font-reading text-lg leading-relaxed text-ink">
            {PAGE_TEXT}
          </p>
        </Frame>
      </Option>
      <Option
        letter="D"
        title="In the footer, between back and next"
        note="Next to the controls; a count tells the reader there is something there."
      >
        <Frame
          footExtra={
            <span className={`${quietLink} mx-auto`}>
              <Library aria-hidden className="size-4" />
              {n} sources
            </span>
          }
        >
          <p className="font-reading text-lg leading-relaxed text-ink">
            {PAGE_TEXT}
          </p>
        </Frame>
      </Option>
      <Option
        letter="E"
        title="A hairline under the last page"
        note="Only on the last page, before the questions, like the end of a book chapter."
      >
        <Frame page="Page 5 of 5" forward="Check your understanding">
          <p className="font-reading text-lg leading-relaxed text-ink">
            {PAGE_TEXT}
          </p>
          <p className="mt-6 border-t border-rule pt-3 font-ui text-sm">
            <span className={quietLink}>
              <Library aria-hidden className="size-4" />
              How we know: {n} sources
            </span>
          </p>
        </Frame>
      </Option>

      <h2 className="mt-16 type-headline-s">3. Sources on a path step</h2>
      <Option
        letter="F"
        title="Beside “Read the full idea” at the step’s foot"
        note="Path steps already end with a quiet link; sources join it in the same style. The session’s own claims (from PR 5) are added to the idea’s."
      >
        <div className="w-full max-w-[34rem] rounded-xl border border-rule bg-surface-raised px-6 py-5">
          <p className="type-kicker text-ink">Idea 1 of 3 · Genesis</p>
          <p className="mt-2 font-reading text-lg leading-relaxed text-ink">
            {PAGE_TEXT}
          </p>
          <p className="mt-5 flex flex-wrap gap-x-4 gap-y-1 font-ui text-sm">
            <span className={quietLink}>Read the full idea</span>
            <span className={quietLink}>
              <Library aria-hidden className="size-4" />
              {n} sources
            </span>
          </p>
        </div>
      </Option>

      <h2 className="mt-16 type-headline-s">The sheet they all open</h2>
      <div className="mt-4">
        <Sheet sources={sources} />
      </div>
    </main>
  );
}
