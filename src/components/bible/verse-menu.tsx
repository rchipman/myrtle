"use client";
/**
 * The verse menu (Rob, 2026-12-07: "start audio from any verse"; notes;
 * "highlight contiguous verses"; copy, since a tap no longer starts a
 * selection). Tap a verse, or drag across verses, and a small sheet opens for
 * those verses: play from here, copy, highlight in a tone, save, or write a
 * note. While it is open, tapping another verse takes in every verse
 * between, so a run of verses is one mark.
 *
 * Marks live in the progress store (MarkRecord), keyed by verse numbers, so
 * the BSB and the KJV show the same ones. They are drawn by setting data
 * attributes on the verse spans (globals.css), leaving the text untouched.
 */
import { Check, Copy, NotebookPen, Play, Trash2, X } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { useProgress } from "@/lib/progress/hooks";
import {
  MARK_TONES,
  liveMarks,
  type MarkRecord,
  type MarkTone,
} from "@/lib/progress/model";
import { newMarkId, removeMark, saveMark } from "@/lib/progress/store";
import { sendNowVerse } from "@/lib/now-verse";
import { readTranslation } from "@/lib/translation";

const VERSE_ID = /^(bsb|kjv)-v(\d+)$/;
/** What inside a verse has a click of its own. */
const OWN_CLICKS = "a, button, input, textarea, select, summary, [popover]";
/** What inside a verse is not its words (as read-along.tsx's NOT_TEXT). */
const NOT_WORDS =
  'sup, svg, [popover], [aria-hidden="true"], [role="tooltip"], .sr-only';
const PREFIXES = ["bsb", "kjv"];
export const TONE_NAMES: Record<MarkTone, string> = {
  gilt: "Gold",
  sage: "Green",
  sky: "Blue",
  rose: "Rose",
};
/** Asks the verse menu to open on a verse (my-marks.tsx). */
export const OPEN_AT = "myrtle:open-at";
/** Asks the read-along to play from a verse. */
export const PLAY_FROM = "myrtle:play-from";

/** The verse a node is in, if it is in one. */
function verseOf(n: Node | null): number | undefined {
  const el = n instanceof Element ? n : n?.parentElement;
  for (let e = el?.closest("[id]"); e; e = e.parentElement?.closest("[id]")) {
    const m = e.id.match(VERSE_ID);
    if (m) return Number(m[2]);
  }
  return undefined;
}

const verseEls = (v: number) =>
  PREFIXES.flatMap((p) => document.getElementById(`${p}-v${v}`) ?? []);

type Picked = { anchor: number; from: number; to: number; id?: string };

export function VerseMenu({
  book,
  chapter,
  title,
  listen,
}: {
  /** The book's slug, as marks are kept. */
  book: string;
  chapter: number;
  /** "Genesis 1". */
  title: string;
  /** The chapter has a reading to play (the BSB's). */
  /** The versions with a reading of this chapter. */
  listen: string[];
}) {
  const progress = useProgress();
  const marks = progress
    ? liveMarks(progress).filter(
        (m) => m.book === book && m.chapter === chapter,
      )
    : [];
  const [picked, setPicked] = useState<Picked | null>(null);
  const [writing, setWriting] = useState(false);
  const [draft, setDraft] = useState("");
  const sheet = useRef<HTMLDivElement>(null);
  const mark = picked?.id ? marks.find((m) => m.id === picked.id) : undefined;

  // draw the marks on the verses
  const key = JSON.stringify(
    marks.map((m) => [m.from, m.to, m.tone, !!m.note]),
  );
  useEffect(() => {
    for (const el of document.querySelectorAll("[data-mark], [data-kept]")) {
      el.removeAttribute("data-mark");
      el.removeAttribute("data-mark-edge");
      el.removeAttribute("data-kept");
    }
    for (const m of marks) {
      for (let v = m.from; v <= m.to; v++)
        for (const el of verseEls(v)) {
          if (!m.tone) continue;
          el.setAttribute("data-mark", m.tone);
          // only a run's outer ends are rounded, so its verses join flush
          // (Rob, 2026-12-07)
          const edge = [v === m.from && "start", v === m.to && "end"];
          const e = edge.filter(Boolean).join(" ");
          if (e) el.setAttribute("data-mark-edge", e);
        }
      for (const el of verseEls(m.from))
        el.setAttribute("data-kept", m.note ? "note" : "saved");
    }
    // marks is read through key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // and the verses picked, while the menu is open
  useEffect(() => {
    if (!picked) return;
    const els: Element[] = [];
    for (let v = picked.from; v <= picked.to; v++) els.push(...verseEls(v));
    for (const el of els) el.setAttribute("data-picked", "");
    return () => els.forEach((el) => el.removeAttribute("data-picked"));
  }, [picked]);

  /** The mark a verse belongs to (the latest, where marks overlap). */
  const markAt = (v: number) => marks.findLast((m) => m.from <= v && v <= m.to);

  function open(v: number, to = v) {
    sendNowVerse(v, "tap");
    const m = to === v ? markAt(v) : undefined;
    setWriting(false);
    setDraft(m?.note ?? "");
    setPicked(
      m
        ? { anchor: m.from, from: m.from, to: m.to, id: m.id }
        : { anchor: v, from: Math.min(v, to), to: Math.max(v, to) },
    );
  }

  /** Saves the picked verses with these changes. */
  function keep(
    change: Partial<Pick<MarkRecord, "tone" | "note">>,
    p = picked,
  ) {
    if (!p) return;
    const id = p.id ?? newMarkId();
    saveMark({
      id,
      book,
      chapter,
      from: p.from,
      to: p.to,
      tone: "tone" in change ? change.tone : mark?.tone,
      note: "note" in change ? change.note : mark?.note,
    });
    if (!p.id) setPicked({ ...p, id });
  }

  // a verse opens the menu, or takes in more verses while it is open
  // (Rob, 2026-12-07: "the verses should be a hand and should highlight
  // the verse on hover"). Names, Then & Now chips and their cards keep
  // their own clicks.
  const onClick = useEffectEvent((e: MouseEvent) => {
    // the path, not contains(): a button that hides itself on click
    // (Add a note) has left the sheet by now
    if (sheet.current && e.composedPath().includes(sheet.current)) return;
    if (dragged.current) return void (dragged.current = false);
    const t = e.target as Element;
    const v = t.closest?.(OWN_CLICKS) ? undefined : verseOf(t);
    if (v === undefined) {
      if (picked) close();
      return;
    }
    if (!picked) return open(v);
    if (v === picked.anchor && picked.from === picked.to) return close();
    const next = {
      ...picked,
      from: Math.min(picked.anchor, v),
      to: Math.max(picked.anchor, v),
    };
    setPicked(next);
    if (next.id) keep({}, next);
  });

  // Dragging across verses picks whole verses, not words (Rob, 2026-12-07:
  // "click and drag should highlight whole verses"). Mouse and pen only: on
  // touch a drag scrolls, and tap then tap again does the same job.
  // a ref, not state: a quick drag can end before a render
  const drag = useRef<{
    from: number;
    to: number;
    x: number;
    y: number;
    moving: boolean;
  }>(null);
  const dragged = useRef(false);
  const [dragging, setDragging] = useState(false);

  const onDown = useEffectEvent((e: PointerEvent) => {
    drag.current = null;
    if (e.button !== 0 || e.pointerType === "touch") return;
    if (sheet.current && e.composedPath().includes(sheet.current)) return;
    const t = e.target as Element;
    const v = t.closest?.(OWN_CLICKS) ? undefined : verseOf(t);
    if (v !== undefined)
      drag.current = {
        from: v,
        to: v,
        x: e.clientX,
        y: e.clientY,
        moving: false,
      };
  });

  const onMove = useEffectEvent((e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    if (!d.moving) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return;
      if (picked) close();
      d.moving = true;
      setDragging(true);
    }
    const v = verseOf(document.elementFromPoint(e.clientX, e.clientY));
    if (v === undefined || v === d.to) return;
    d.to = v;
    setWriting(false);
    setPicked({
      anchor: d.from,
      from: Math.min(d.from, v),
      to: Math.max(d.from, v),
    });
  });

  const onUp = useEffectEvent(() => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moving) return;
    setDragging(false);
    dragged.current = true; // the click that follows is the drag's own
    setTimeout(() => (dragged.current = false), 0);
    open(Math.min(d.from, d.to), Math.max(d.from, d.to));
  });

  // a row in "Your notes" (the panel), or #mark-N from a book's prologue
  const openAt = useEffectEvent((v: number) => {
    if (!verseEls(v).length) return;
    verseEls(v)
      .find((el) => el.checkVisibility())
      ?.scrollIntoView({ block: "center", behavior: "smooth" });
    open(v);
  });
  useEffect(() => {
    const on = (e: Event) => openAt((e as CustomEvent<{ v: number }>).detail.v);
    window.addEventListener(OPEN_AT, on);
    const m = /^#mark-(\d+)$/.exec(location.hash);
    // after the first paint, once the verses are laid out
    const t = m ? setTimeout(() => openAt(Number(m[1])), 0) : undefined;
    return () => {
      window.removeEventListener(OPEN_AT, on);
      clearTimeout(t);
    };
  }, []);

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.key === "Escape" && picked) close();
  });

  useEffect(() => {
    document.addEventListener("click", onClick);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerup", onUp);
    document.addEventListener("pointercancel", onUp);
    document.addEventListener("keyup", onKey);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointercancel", onUp);
      document.removeEventListener("keyup", onKey);
    };
  }, []);

  const [copied, setCopied] = useState(false);
  /** The picked verses' words in the translation shown, with the reference. */
  async function copy() {
    if (!picked) return;
    const tr = readTranslation();
    const words: string[] = [];
    for (let v = picked.from; v <= picked.to; v++) {
      const el = document.getElementById(`${tr.toLowerCase()}-v${v}`);
      if (!el) continue;
      const c = el.cloneNode(true) as Element;
      c.querySelectorAll(NOT_WORDS).forEach((x) => x.remove());
      words.push(c.textContent ?? "");
    }
    const text = words.join(" ").replace(/\s+/g, " ").trim();
    try {
      await navigator.clipboard.writeText(`${text}\n${ref} (${tr})`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // clipboard refused (an old browser or a denied permission)
    }
  }

  function close() {
    if (writing && picked && draft.trim() !== (mark?.note ?? ""))
      keep({ note: draft });
    setPicked(null);
    setWriting(false);
  }

  const ref = !picked
    ? ""
    : picked.from === picked.to
      ? `${title}:${picked.from}`
      : `${title}:${picked.from}–${picked.to}`;
  if (!picked || dragging) return null;
  const canPlay = listen.includes(readTranslation());
  const reading = !!document.querySelector('[aria-label="Chapter reading"]');
  return (
    <div
      ref={sheet}
      role="dialog"
      aria-label={`Verse menu: ${ref}`}
      className={cn(
        "fixed inset-x-0 z-50 flex justify-center px-3",
        reading ? "bottom-36" : "bottom-20",
      )}
    >
      <div className="w-full max-w-sm rounded-2xl border border-rule bg-surface-raised/95 p-3 font-ui shadow-raised backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <p className="flex-1 type-ui-label font-semibold text-ink">{ref}</p>
          <button
            type="button"
            onClick={close}
            aria-label="Close the verse menu"
            className="grid size-8 place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
          >
            <X aria-hidden className="size-4" />
          </button>
        </div>
        <p className="mb-2 type-ui-caption text-ink-muted">
          Tap another verse to take in the verses between.
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          {canPlay && (
            <Action
              onClick={() => {
                window.dispatchEvent(
                  new CustomEvent(PLAY_FROM, { detail: { v: picked.from } }),
                );
                close();
              }}
            >
              <Play aria-hidden className="size-4" />
              Play from here
            </Action>
          )}
          <div
            role="group"
            aria-label="Highlight"
            className="flex items-center gap-1 px-1"
          >
            {MARK_TONES.map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={mark?.tone === t}
                aria-label={`Highlight in ${TONE_NAMES[t].toLowerCase()}`}
                title={TONE_NAMES[t]}
                onClick={() => keep({ tone: mark?.tone === t ? undefined : t })}
                className="grid size-8 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-focus"
              >
                <span
                  className={cn(
                    "grid size-6 place-items-center rounded-full border border-rule-strong",
                    mark?.tone === t && "border-2 border-ink",
                  )}
                  style={{ background: `var(--mark-${t})` }}
                >
                  {mark?.tone === t && (
                    <Check aria-hidden className="size-3.5 text-ink" />
                  )}
                </span>
              </button>
            ))}
          </div>
          <Action onClick={copy}>
            {copied ? (
              <Check aria-hidden className="size-4" />
            ) : (
              <Copy aria-hidden className="size-4" />
            )}
            {copied ? "Copied" : "Copy"}
          </Action>
          {!mark && (
            <Action onClick={() => keep({})}>
              <Check aria-hidden className="size-4" />
              Save
            </Action>
          )}
          {!writing && (
            <Action
              onClick={() => {
                setDraft(mark?.note ?? "");
                setWriting(true);
              }}
            >
              <NotebookPen aria-hidden className="size-4" />
              {mark?.note ? "Edit note" : "Add a note"}
            </Action>
          )}
        </div>
        {mark?.note && !writing && (
          <p className="mt-2 max-h-40 overflow-y-auto border-l-2 border-rule-strong pl-3 font-read text-read-0 whitespace-pre-wrap text-ink">
            {mark.note}
          </p>
        )}
        {writing && (
          <div className="mt-2">
            <textarea
              autoFocus
              value={draft}
              maxLength={4000}
              rows={4}
              onChange={(e) => setDraft(e.target.value)}
              aria-label={`Your note on ${ref}`}
              placeholder="What strikes you here?"
              className="w-full rounded-lg border border-rule bg-page p-2 font-read text-read-0 text-ink focus-visible:outline-2 focus-visible:outline-focus"
            />
            <div className="mt-1 flex justify-end gap-1.5">
              <Action onClick={() => setWriting(false)}>Cancel</Action>
              <Action
                onClick={() => {
                  keep({ note: draft });
                  setWriting(false);
                }}
              >
                <Check aria-hidden className="size-4" />
                Keep the note
              </Action>
            </div>
          </div>
        )}
        {mark && (
          <div className="mt-2 flex items-center justify-between border-t border-rule pt-2 type-ui-caption text-ink-muted">
            <span>Saved to My Journey</span>
            <button
              type="button"
              onClick={() => {
                removeMark(mark.id);
                setPicked({ ...picked, id: undefined });
                setWriting(false);
              }}
              className="inline-flex items-center gap-1 rounded-full px-2 py-1 hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
            >
              <Trash2 aria-hidden className="size-3.5" />
              Remove
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function Action({
  onClick,
  children,
}: {
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded-full border border-rule px-3 py-1.5 type-ui-label text-ink hover:border-ink-muted focus-visible:outline-2 focus-visible:outline-focus"
    >
      {children}
    </button>
  );
}
