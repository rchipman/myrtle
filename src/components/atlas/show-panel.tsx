"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { Globe2 } from "lucide-react";
import { CloseButton } from "@/components/myrtle/close-button";
import { EventMark } from "@/components/myrtle/event-type-icon";
import { SwitchButton } from "@/components/myrtle/reading-settings";
import { cn } from "@/lib/cn";
import {
  EVENT_TYPE_LABEL,
  EVENT_TYPES,
  type EventType,
} from "@/lib/event-types";
import { KICKER, SHEET } from "@/lib/ui";

/** The Atlas's pin layers a reader can turn off, kept on this device. */
export type AtlasLayers = {
  places: boolean;
  journeys: boolean;
  powers: boolean;
  world: boolean;
  /** Kinds of event switched off; the rest show while `world` is on. */
  hidden: EventType[];
};

export const ALL_LAYERS: AtlasLayers = {
  places: true,
  journeys: true,
  powers: true,
  world: false,
  hidden: [],
};

const KEY = "myrtle:atlas-show";

/** The reader's layers from this device, or everything as it starts. */
export function storedLayers(): AtlasLayers {
  try {
    const got = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (!got || typeof got !== "object") return ALL_LAYERS;
    return {
      ...ALL_LAYERS,
      ...got,
      hidden: Array.isArray(got.hidden)
        ? got.hidden.filter((t: string) =>
            (EVENT_TYPES as readonly string[]).includes(t),
          )
        : [],
    };
  } catch {
    return ALL_LAYERS;
  }
}

export function storeLayers(l: AtlasLayers) {
  try {
    localStorage.setItem(KEY, JSON.stringify(l));
  } catch {
    // private windows: the switches still work for this visit
  }
}

/**
 * "Show on the map" (atlas-show-hide-pins, Rob's mock A with his changes):
 * a small switch per pin layer, Bible places, journeys, powers' outlines and
 * Elsewhere in the world, each with its map mark and count. The Elsewhere
 * switch is every event's; while it is on, each kind of event has its own
 * switch under it. A panel down the left on a wide screen, a bottom sheet
 * on a phone. Era and sheet maps keep showing everything.
 */
export function ShowPanel({
  open,
  layers,
  counts,
  kindCounts,
  onChange,
  onClose,
  className,
}: {
  open: boolean;
  layers: AtlasLayers;
  counts: { places: number; journeys: number; events: number };
  /** Events of each kind in the era shown; kinds with none are left out. */
  kindCounts: Partial<Record<EventType, number>>;
  onChange: (next: AtlasLayers) => void;
  onClose: () => void;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const title = useId();
  // non-modal: the map stays live beside it
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.show();
    if (!open && d.open) d.close();
  }, [open]);
  const kinds = EVENT_TYPES.filter((t) => kindCounts[t]).sort(
    (a, b) => kindCounts[b]! - kindCounts[a]!,
  );
  const set = (patch: Partial<AtlasLayers>) =>
    onChange({ ...layers, ...patch });
  return (
    <dialog
      ref={ref}
      id="atlas-show"
      aria-labelledby={title}
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        e.stopPropagation();
        onClose();
      }}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className={cn(
        SHEET,
        "z-40",
        // a wide screen: where the Kinds of event key was, down the left
        "sm:absolute sm:inset-x-auto sm:top-16 sm:bottom-auto sm:left-3 sm:max-h-[calc(100dvh-13rem)] sm:w-80 sm:rounded-2xl sm:shadow-lift",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3 px-4 pt-3.5 sm:px-3.5 sm:pt-3">
        <div>
          <h2 id={title} className="type-ui-label text-ink">
            Show on the map
          </h2>
          <p className="type-ui-caption text-ink-muted">Kept on this device</p>
        </div>
        <CloseButton label="Close Show on the map" onClick={onClose} />
      </div>
      <div className="overflow-y-auto overscroll-contain px-4 pt-1 pb-4 sm:px-3.5 sm:pb-3">
        <ul>
          <Layer
            mark={<span className="size-3 rounded-full border-2 border-ink" />}
            label="Bible places"
            count={counts.places}
            on={layers.places}
            onChange={(places) => set({ places })}
          />
          <Layer
            mark={
              <span className="w-4 -rotate-12 border-t-2 border-dashed border-ink" />
            }
            label="Journeys"
            count={counts.journeys}
            on={layers.journeys}
            onChange={(journeys) => set({ journeys })}
          />
          <Layer
            mark={
              <span className="size-3.5 rounded-full border-[1.5px] border-dashed border-ink-muted bg-ink/10" />
            }
            label="Powers’ outlines"
            on={layers.powers}
            onChange={(powers) => set({ powers })}
          />
          {counts.events > 0 && (
            <Layer
              mark={<Globe2 className="size-4 text-ink" strokeWidth={1.75} />}
              label="Elsewhere in the world"
              count={counts.events}
              on={layers.world}
              onChange={(world) => set({ world })}
            />
          )}
        </ul>
        {counts.events > 0 && kinds.length > 0 && (
          <section
            aria-label="Kinds of event"
            className={cn(
              "mt-2 border-t border-rule pt-3 transition-opacity motion-reduce:transition-none",
              !layers.world && "opacity-50",
            )}
          >
            <p className={KICKER}>Kinds of event</p>
            <ul className="mt-1">
              {kinds.map((t) => (
                <Layer
                  key={t}
                  small
                  mark={<EventMark type={t} size="xs" />}
                  label={EVENT_TYPE_LABEL[t]}
                  count={kindCounts[t]}
                  on={layers.world && !layers.hidden.includes(t)}
                  disabled={!layers.world}
                  onChange={(on) =>
                    set({
                      hidden: on
                        ? layers.hidden.filter((k) => k !== t)
                        : [...layers.hidden, t],
                    })
                  }
                />
              ))}
            </ul>
          </section>
        )}
      </div>
    </dialog>
  );
}

/** One layer's row: its map mark, name, count and the small switch. */
function Layer({
  mark,
  label,
  count,
  on,
  onChange,
  disabled,
  small,
}: {
  mark: ReactNode;
  label: string;
  count?: number;
  on: boolean;
  onChange: (on: boolean) => void;
  disabled?: boolean;
  small?: boolean;
}) {
  const id = useId();
  return (
    <li
      className={cn(
        "flex items-center gap-2.5",
        small ? "min-h-9 gap-2" : "min-h-11",
      )}
    >
      <span
        aria-hidden
        className="grid w-5 shrink-0 place-items-center text-ink"
      >
        {mark}
      </span>
      <span
        id={id}
        className={cn(
          "min-w-0 flex-1 text-ink",
          small ? "type-ui-caption" : "type-ui-body",
        )}
      >
        {label}
        {count !== undefined && (
          <span className="ml-1.5 text-ink-muted tabular-nums">{count}</span>
        )}
      </span>
      <SwitchButton
        size="sm"
        checked={on}
        onChange={onChange}
        disabled={disabled}
        aria-labelledby={id}
      />
    </li>
  );
}
