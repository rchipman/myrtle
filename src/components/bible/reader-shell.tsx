"use client";
/**
 * The Bible reader in focus mode: the chapter fills the screen, and "In this
 * chapter" slides a panel out (from the right on wide screens, pushing the
 * text aside; a sheet from the bottom on phones). On wide screens the panel
 * stays open from chapter to chapter once opened; on phones it closes each
 * time, so the text comes first. Escape closes it before it leaves the
 * reader.
 *
 * On wide screens a name in the text opens its entry in the panel, with a way
 * back to the chapter, and a place docks the chapter's map at the panel's
 * foot (Rob, 2026-12-07: "click sets the context panel to open if its not
 * open, and navigates to the entry ... if the thing clicked has a map, put it
 * on the bottom right stickied in the column").
 */
import type { BookArtImage } from "@/lib/content/schema";
import { ArrowLeft, PanelRightClose, PanelRightOpen } from "lucide-react";
import { MAP_EVENT, type MapAsk } from "./map-link";
import {
  createContext,
  useContext,
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { cn } from "@/lib/cn";

const KEY = "myrtle:reader-panel";
const WIDE = "(min-width: 64rem)";

function subscribe(onChange: () => void) {
  const mq = window.matchMedia(WIDE);
  mq.addEventListener("change", onChange);
  window.addEventListener("storage", onChange);
  window.addEventListener(KEY, onChange);
  return () => {
    mq.removeEventListener("change", onChange);
    window.removeEventListener("storage", onChange);
    window.removeEventListener(KEY, onChange);
  };
}
const wideSnapshot = () => window.matchMedia(WIDE).matches;
const keptSnapshot = () => localStorage.getItem(KEY) === "open";

/** True where the panel is a column beside the text, not a sheet. */
export const panelIsColumn = () => window.matchMedia(WIDE).matches;

/** A name's entry, as the panel shows it in place of the chapter. */
export type PanelEntry = {
  key: string;
  node: ReactNode;
  /** The place's index id, when it can be pinned on the chapter's map. */
  map?: string;
};

type Panel = {
  open: boolean;
  toggle: () => void;
  id: string;
  /** Opens the panel on a name's entry. */
  show: (e: PanelEntry) => void;
  /** The chapter's map at the panel's foot, and what it marks. */
  map: { focus: string | null } | null;
  closeMap: () => void;
  /** While listening, a picture over the map (cue files' pictures). */
  picture: BookArtImage | null;
  setPicture: (p: BookArtImage | null) => void;
  /** While listening, the key idea the verse reads, offered in the map's
   * dock (Rob, 2026-12-07: "triggerable from ... where the map or art
   * would be ... that ties everything together"). */
  idea: DockIdea | null;
  setIdea: (i: DockIdea | null) => void;
  /** In place of the panel's title: while listening, where the story is. */
  setHeading: (h: ReactNode) => void;
  /** Controls beside the title: the follow-along's view switch. */
  setTools: (t: ReactNode) => void;
};
export type DockIdea = { href: string; title: string; card: boolean };
const PanelContext = createContext<Panel | null>(null);
export const useReaderPanel = () => useContext(PanelContext);

export function ReaderShell({
  panel,
  title,
  dock,
  children,
}: {
  panel: ReactNode;
  /** The panel's heading, e.g. "In Genesis 22". */
  title: string;
  /** Docked at the panel's foot: the chapter's map. */
  dock?: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  const wide = useSyncExternalStore(subscribe, wideSnapshot, () => false);
  const kept = useSyncExternalStore(subscribe, keptSnapshot, () => false);
  const [sheet, setSheet] = useState(false);
  const open = wide ? kept : sheet;
  const heading = useRef<HTMLHeadingElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const aside = useRef<HTMLDivElement>(null);
  const sheetBox = useRef<HTMLElement>(null);
  const entryBox = useRef<HTMLDivElement>(null);
  const [entry, setEntry] = useState<PanelEntry | null>(null);
  const [map, setMap] = useState<{ focus: string | null } | null>(null);
  const [picture, setPicture] = useState<BookArtImage | null>(null);
  const [idea, setIdea] = useState<DockIdea | null>(null);
  const [said, setHeading] = useState<ReactNode>(null);
  const [tools, setTools] = useState<ReactNode>(null);
  /** The reader closed the map: the read-along doesn't open it again. */
  const shut = useRef(false);

  // Phones: the sheet's height as --sheet-h, so the scene sits on top of it
  // and the read-along's typewriter line centres in the screen still showing
  // (Rob, 2026-12-10).
  useEffect(() => {
    const box = sheetBox.current;
    if (!open || wide || !box) return;
    const root = document.documentElement;
    // A sheet over half the screen leaves too little reading for the scene
    // and its veil: they drop to faint (Rob, 2026-12-20, release-2 walkthrough).
    const mark = () => {
      root.style.setProperty("--sheet-h", `${box.offsetHeight}px`);
      root.toggleAttribute(
        "data-sheet-tall",
        box.offsetHeight >= window.innerHeight / 2,
      );
    };
    mark();
    const watch = new ResizeObserver(mark);
    watch.observe(box);
    return () => {
      watch.disconnect();
      root.style.removeProperty("--sheet-h");
      root.removeAttribute("data-sheet-tall");
    };
  }, [open, wide]);

  /** Set while the panel opens on an entry: the entry takes the focus. */
  const quiet = useRef(false);
  /** Opens the panel if it is closed, without moving the focus to its title. */
  function reveal() {
    if (open) return;
    opener.current = document.activeElement as HTMLElement | null;
    quiet.current = true;
    if (wide) {
      localStorage.setItem(KEY, "open");
      window.dispatchEvent(new Event(KEY));
    } else setSheet(true);
  }

  function show(e: PanelEntry) {
    reveal();
    setEntry(e);
    setMap(e.map ? { focus: e.map } : null);
    requestAnimationFrame(() => {
      aside.current?.scrollTo({ top: 0 });
      entryBox.current?.focus({ preventScroll: true });
    });
  }
  function back() {
    setEntry(null);
    setMap(null);
    requestAnimationFrame(() =>
      heading.current?.focus({ preventScroll: true }),
    );
  }

  // "On the map" links: the map docks in the panel (wide screens only)
  const onMapAsk = useEffectEvent((e: Event) => {
    e.preventDefault();
    const ask = (e as CustomEvent<MapAsk>).detail;
    if (ask?.auto && shut.current) return;
    if (!ask?.auto) shut.current = false;
    setMap({ focus: ask?.focus ?? null });
    if (!ask?.auto) reveal();
  });
  useEffect(() => {
    window.addEventListener(MAP_EVENT, onMapAsk);
    return () => window.removeEventListener(MAP_EVENT, onMapAsk);
  }, []);

  function toggle() {
    if (!open) opener.current = document.activeElement as HTMLElement | null;
    if (wide) {
      localStorage.setItem(KEY, open ? "closed" : "open");
      window.dispatchEvent(new Event(KEY));
    } else setSheet(!open);
  }

  // Opening moves focus into the panel; Escape closes it first.
  useEffect(() => {
    if (!open) return;
    if (quiet.current) quiet.current = false;
    else heading.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || document.querySelector(":popover-open")) return;
      e.preventDefault();
      if (wide) {
        localStorage.setItem(KEY, "closed");
        window.dispatchEvent(new Event(KEY));
      } else setSheet(false);
      opener.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, wide]);

  return (
    <PanelContext
      value={{
        open,
        toggle,
        id,
        show,
        map,
        closeMap: () => {
          shut.current = true;
          setMap(null);
        },
        picture,
        setPicture,
        idea,
        setIdea,
        setHeading,
        setTools,
      }}
    >
      <div
        data-panel={open || undefined}
        className={cn(
          "tr-pair flex min-h-dvh flex-col transition-[padding] lg:duration-200",
          open && "lg:pr-[22rem] xl:pr-[24rem]",
        )}
      >
        {children}
      </div>
      {open && !wide && (
        <button
          type="button"
          aria-label="Close the panel"
          onClick={toggle}
          className="fixed inset-0 z-40 bg-ink/20"
        />
      )}
      <aside
        ref={sheetBox}
        id={id}
        aria-labelledby={`${id}-title`}
        hidden={!open}
        className={cn(
          "fixed z-50 flex flex-col bg-page",
          // phones: a sheet from the bottom
          "inset-x-0 bottom-0 max-h-[80dvh] rounded-t-2xl border-t border-rule-strong shadow-lift",
          // wide: a full-height column on the right, its heading level with the top bar
          "lg:top-0 lg:right-0 lg:bottom-0 lg:left-auto lg:max-h-none lg:w-[22rem] lg:rounded-none lg:border-t-0 lg:border-l lg:border-rule lg:shadow-none xl:w-[24rem]",
        )}
      >
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-rule bg-page/95 px-5 py-2 backdrop-blur-sm lg:py-1.5">
          <h2
            id={`${id}-title`}
            ref={heading}
            tabIndex={-1}
            className="min-w-0 flex-1 type-ui-label text-ink outline-none"
          >
            {(!entry && said) || title}
          </h2>
          {!entry && tools}
          <button
            type="button"
            onClick={toggle}
            aria-label="Close the panel"
            className="grid size-11 place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <PanelRightClose aria-hidden className="size-5" />
          </button>
        </div>
        {/* the panel splits: what it shows scrolls, the map stays at its foot */}
        <div
          ref={aside}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-4 pb-10"
        >
          {entry ? (
            <div
              key={entry.key}
              ref={entryBox}
              tabIndex={-1}
              className="focus:outline-none"
            >
              <button
                type="button"
                onClick={back}
                className="-ml-2 mb-3 inline-flex min-h-9 items-center gap-1.5 rounded-full px-2 type-ui-label text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
              >
                <ArrowLeft aria-hidden className="size-4" />
                Back
                <span className="sr-only"> to {title}</span>
              </button>
              {/* the map is docked below already: no link to it */}
              <div
                className={cn(
                  "font-ui text-ink",
                  map && "[&_[data-map-link]]:hidden",
                )}
              >
                {entry.node}
              </div>
            </div>
          ) : (
            panel
          )}
        </div>
        {dock}
      </aside>
    </PanelContext>
  );
}

/** Opens and closes the panel; place it in the top or bottom bar. */
export function PanelToggle({ className }: { className?: string }) {
  const panel = useContext(PanelContext);
  if (!panel) return null;
  const Icon = panel.open ? PanelRightClose : PanelRightOpen;
  return (
    <button
      type="button"
      onClick={panel.toggle}
      aria-expanded={panel.open}
      aria-controls={panel.id}
      className={cn(
        "inline-flex min-h-11 items-center gap-2 rounded-pill px-3 type-ui-label text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus aria-expanded:text-ink",
        className,
      )}
    >
      <Icon aria-hidden className="size-4" />
      <span className="panel-toggle-label">In this chapter</span>
    </button>
  );
}
