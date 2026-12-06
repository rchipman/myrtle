"use client";
/**
 * The Bible reader in focus mode: the chapter fills the screen, and "In this
 * chapter" slides a panel out (from the right on wide screens, pushing the
 * text aside; a sheet from the bottom on phones). On wide screens the panel
 * stays open from chapter to chapter once opened; on phones it closes each
 * time, so the text comes first. Escape closes it before it leaves the
 * reader.
 */
import { PanelRightClose, PanelRightOpen } from "lucide-react";
import {
  createContext,
  useContext,
  useEffect,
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

type Panel = { open: boolean; toggle: () => void; id: string };
const PanelContext = createContext<Panel | null>(null);

export function ReaderShell({
  panel,
  title,
  children,
}: {
  panel: ReactNode;
  /** The panel's heading, e.g. "In Genesis 22". */
  title: string;
  children: ReactNode;
}) {
  const id = useId();
  const wide = useSyncExternalStore(subscribe, wideSnapshot, () => false);
  const kept = useSyncExternalStore(subscribe, keptSnapshot, () => false);
  const [sheet, setSheet] = useState(false);
  const open = wide ? kept : sheet;
  const heading = useRef<HTMLHeadingElement>(null);
  const opener = useRef<HTMLElement | null>(null);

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
    heading.current?.focus({ preventScroll: true });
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
    <PanelContext value={{ open, toggle, id }}>
      <div
        className={cn(
          "passage-switch flex min-h-dvh flex-col transition-[padding] lg:duration-200",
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
        id={id}
        aria-labelledby={`${id}-title`}
        hidden={!open}
        className={cn(
          "fixed z-50 overflow-y-auto overscroll-contain bg-page",
          // phones: a sheet from the bottom
          "inset-x-0 bottom-0 max-h-[80dvh] rounded-t-2xl border-t border-rule-strong shadow-lift",
          // wide: a full-height column on the right, its heading level with the top bar
          "lg:top-0 lg:right-0 lg:bottom-0 lg:left-auto lg:max-h-none lg:w-[22rem] lg:rounded-none lg:border-t-0 lg:border-l lg:border-rule lg:shadow-none xl:w-[24rem]",
        )}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-rule bg-page/95 px-5 py-2 backdrop-blur-sm lg:py-1.5">
          <h2
            id={`${id}-title`}
            ref={heading}
            tabIndex={-1}
            className="type-ui-label text-ink outline-none"
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={toggle}
            aria-label="Close the panel"
            className="grid size-11 place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <PanelRightClose aria-hidden className="size-5" />
          </button>
        </div>
        <div className="px-5 pt-4 pb-10">{panel}</div>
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
      In this chapter
    </button>
  );
}
