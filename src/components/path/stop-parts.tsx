"use client";
/**
 * A Path stop's parts, in the order they are told (path-slides-follow-
 * narration, mock B; Rob, 2026-12-21: "we should be able to minimize the
 * left side navigation"). Each step of the stop, and under it each of its
 * slides: an idea's paragraphs as one line ("Three idea cards"), each
 * reading by its reference, a quiz by its questions. Done, here and still
 * to come; a tap goes there.
 *
 * From 1024 wide it stands down the card's left side and folds to a thin
 * rail (the choice kept for the visit); below, a button in the card's head
 * opens it as a bottom sheet (the SHEET recipe, as SourcesSheet), and
 * picking a part closes it.
 */
import {
  Check,
  Circle,
  Diamond,
  ListOrdered,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { KICKER, SHEET } from "@/lib/ui";
import { CloseButton } from "@/components/myrtle/close-button";
import { formatRef, isValidRef } from "@/lib/bible/reference";

/** One step of the stop as the list shows it. */
export type StopPart = {
  /** The step's name ("Read 1"). */
  label: string;
  /** What it is about, after its name ("Noah and the flood"). */
  about?: string;
  /** Its one line when it is a single slide ("3 questions"). */
  slide?: string;
  quiz?: boolean;
  /** Its slides' names when it is a deck: "idea" for an idea's paragraph,
   * a reading's ref, or a name of its own. */
  names: string[] | null;
};

type Entry = { name: string; at: number; to: number };

const WORDS = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
];

/** A step's lines: its paragraphs as one, every other slide its own. */
export function entries(p: StopPart): Entry[] {
  if (!p.names?.length) return p.slide ? [{ name: p.slide, at: 0, to: 1 }] : [];
  const out: Entry[] = [];
  p.names.forEach((n, i) => {
    const last = out.at(-1);
    if (n === "idea" && last?.name === "idea") last.to = i + 1;
    else out.push({ name: n, at: i, to: i + 1 });
  });
  return out.map((e) => ({
    ...e,
    name:
      e.name === "idea"
        ? `${WORDS[e.to - e.at] ?? e.to - e.at} idea card${e.to - e.at === 1 ? "" : "s"}`
        : isValidRef(e.name)
          ? formatRef(e.name)
          : e.name,
  }));
}

/** A line of the stop still unread, as the stamp slide lists it. */
export type UnreadLine = {
  /** The step, and the first slide of the line not read yet. */
  step: number;
  slide: number;
  /** The step's name ("Read 2"), and the line's ("Three idea cards"). */
  label: string;
  name: string;
  /** How many of its slides are unread. */
  count: number;
  quiz: boolean;
};

/** The lines with a slide not read, in order: the parts list's own lines,
 * so the stamp slide and the list call each slide the same. */
export function unreadLines(
  parts: StopPart[],
  read: (step: number, slide: number) => boolean,
): UnreadLine[] {
  return parts.flatMap((p, step) => {
    const lines = entries(p);
    return (
      lines.length ? lines : [{ name: p.about ?? "", at: 0, to: 1 }]
    ).flatMap((e) => {
      const left = Array.from({ length: e.to - e.at }, (_, k) => e.at + k);
      const unread = left.filter((slide) => !read(step, slide));
      return unread.length
        ? [
            {
              step,
              slide: unread[0],
              label: p.label,
              name: e.name,
              count: unread.length,
              quiz: !!p.quiz,
            },
          ]
        : [];
    });
  });
}

/** One slide's name for a reader: a reading's reference written out, an
 * idea paragraph by the step's own name. */
export const slideLabel = (name: string | undefined, step: string) =>
  !name || name === "idea" ? step : isValidRef(name) ? formatRef(name) : name;

/** How many slides a step holds: one unless it is a deck. */
export const slideCount = (p: StopPart | undefined) =>
  Math.max(1, p?.names?.length ?? 1);

const KEEP = "myrtle:stop-parts";

function PartsList({
  parts,
  index,
  at,
  pick,
  read,
}: {
  parts: StopPart[];
  /** The step shown, and the slide shown in it. */
  index: number;
  at: number;
  pick: (step: number, slide: number) => void;
  /** Whether a slide carries its read mark (stamp-needs-every-slide-read):
   * given, a line is ticked once its slides are read, not for being passed. */
  read?: (step: number, slide: number) => boolean;
}) {
  return (
    <ol className="space-y-4">
      {parts.map((p, i) => {
        const lines = entries(p);
        return (
          <li key={i}>
            <button
              type="button"
              onClick={() => pick(i, 0)}
              aria-current={i === index && !lines.length ? "step" : undefined}
              className="w-full rounded-md px-2 py-0.5 text-left type-ui-caption text-ink-muted hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-focus"
            >
              <span className="font-medium text-ink">{p.label}</span>
              {p.about && <span> · {p.about}</span>}
            </button>
            {lines.length > 0 && (
              <ol className="mt-1 space-y-0.5">
                {lines.map((e, j) => {
                  const here = i === index && at >= e.at && at < e.to;
                  const done = read
                    ? Array.from({ length: e.to - e.at }, (_, k) =>
                        read(i, e.at + k),
                      ).every(Boolean)
                    : i < index || (i === index && at >= e.to);
                  const Mark = here
                    ? null
                    : done
                      ? Check
                      : p.quiz
                        ? Diamond
                        : Circle;
                  return (
                    <li key={j}>
                      <button
                        type="button"
                        onClick={() => pick(i, e.at)}
                        aria-current={here ? "step" : undefined}
                        className={cn(
                          "flex min-h-9 w-full items-center gap-2 rounded-r-md border-l-3 px-2 text-left type-ui-caption focus-visible:outline-2 focus-visible:outline-focus",
                          here
                            ? "border-ink bg-surface-sunken font-medium text-ink"
                            : "border-transparent text-ink-muted hover:bg-ink/5 hover:text-ink",
                        )}
                      >
                        <span
                          aria-hidden
                          className="grid size-3.5 shrink-0 place-items-center"
                        >
                          {Mark ? (
                            <Mark
                              className={cn(
                                "size-3",
                                done ? "size-3.5" : "size-2.5",
                              )}
                            />
                          ) : (
                            <span className="size-1.5 rounded-full bg-ink" />
                          )}
                        </span>
                        <span className="min-w-0">{e.name}</span>
                        {done && (
                          <span className="sr-only">
                            {read ? "(read)" : "(done)"}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ol>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** Down the card's left side from 1024 wide, folding to a thin rail. */
export function StopPartsAside(props: Parameters<typeof PartsList>[0]) {
  const [open, setOpen] = useState(true);
  const listId = useId();
  // a fade at the foot only while more of the list lies below
  const scroll = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  const measure = () => {
    const el = scroll.current;
    if (el) setMore(el.scrollTop + el.clientHeight < el.scrollHeight - 4);
  };
  useEffect(() => {
    const el = scroll.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    // and the list in it, which grows or shrinks as steps come and go
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, [open]);
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the reader's choice, kept for the visit
      if (sessionStorage.getItem(KEEP) === "closed") setOpen(false);
    } catch {}
  }, []);
  const toggle = () => {
    setOpen(!open);
    try {
      sessionStorage.setItem(KEEP, open ? "closed" : "open");
    } catch {}
  };
  return (
    <aside
      aria-label="Parts of this stop"
      data-stop-list
      data-open={open || undefined}
      className={cn(
        "hidden shrink-0 flex-col border-r border-rule lg:flex",
        open ? "w-64" : "w-12 items-center",
      )}
    >
      <div
        className={cn(
          "flex shrink-0 items-center gap-1 pt-3",
          open ? "pr-1 pl-5" : "",
        )}
      >
        {open && (
          <h2 className={cn(KICKER, "flex-1")}>In the order it is told</h2>
        )}
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-controls={listId}
          aria-label={open ? "Fold the parts list away" : "Show the parts list"}
          data-tip={open ? "Fold the list away" : "Parts of this stop"}
          className="grid size-10 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
        >
          {open ? (
            <PanelLeftClose aria-hidden className="size-4" />
          ) : (
            <PanelLeftOpen aria-hidden className="size-4" />
          )}
        </button>
      </div>
      <div
        ref={scroll}
        onScroll={measure}
        data-more={more || undefined}
        id={listId}
        hidden={!open}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:none] data-more:mask-b-from-90% px-3 pt-2 pb-6"
      >
        <PartsList {...props} />
      </div>
    </aside>
  );
}

/** Below 1024: a button in the card's head that opens the list as a sheet. */
export function StopPartsSheet(props: Parameters<typeof PartsList>[0]) {
  const box = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label="Parts of this stop"
        data-tip="Parts of this stop"
        onClick={() => box.current?.showModal()}
        className="grid size-11 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-focus lg:hidden"
      >
        <ListOrdered aria-hidden className="size-5" />
      </button>
      <dialog
        ref={box}
        aria-labelledby={titleId}
        onClick={(e) => {
          // a click on the dialog itself is a click on the backdrop
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
        className={SHEET}
      >
        <div className="flex shrink-0 items-center gap-2 border-b border-rule py-1 pr-2 pl-5">
          <ListOrdered aria-hidden className="size-4 text-ink-muted" />
          <h2 id={titleId} className="flex-1 type-ui-heading text-ink">
            In the order it is told
          </h2>
          <CloseButton
            label="Close the parts list"
            onClick={(e) => e.currentTarget.closest("dialog")?.close()}
            size="md"
          />
        </div>
        <div className="overflow-y-auto overscroll-contain [scrollbar-width:none] px-3 pt-3 pb-6">
          <PartsList
            {...props}
            pick={(step, slide) => {
              box.current?.close();
              props.pick(step, slide);
            }}
          />
        </div>
      </dialog>
    </>
  );
}
