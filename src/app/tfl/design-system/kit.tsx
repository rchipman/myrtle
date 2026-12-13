"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Segmented } from "@/components/myrtle/segmented";
import { FilterPill } from "@/components/myrtle/filter-pill";

/**
 * Mounts its children only once they come near the screen, and keeps them
 * after: the page stays light however many specimens it holds.
 */
export function Lazy({
  children,
  height = 480,
}: {
  children: ReactNode;
  /** The space held before it mounts, so the sidebar's links land true. */
  height?: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el || on) return;
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          setOn(true);
          io.disconnect();
        }
      },
      { rootMargin: "800px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [on]);
  return (
    <div ref={box} style={on ? undefined : { minHeight: height }}>
      {on ? children : null}
    </div>
  );
}

export type DesignState = { id: string; label: string; node: ReactNode };

/**
 * The one way to step a specimen through its states: the same switcher, in
 * the same place (above it, left), for every component that changes by stage.
 */
export function States({
  label,
  states,
  initial,
}: {
  label: string;
  states: DesignState[];
  initial?: string;
}) {
  const [id, setId] = useState(initial ?? states[0]?.id ?? "");
  const shown = states.find((s) => s.id === id) ?? states[0];
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <span className="font-ui text-[0.6875rem] font-semibold tracking-[0.16em] text-ink-muted uppercase">
          State
        </span>
        <Segmented
          size="sm"
          label={`${label} state`}
          options={states.map((s) => ({ value: s.id, label: s.label }))}
          value={shown?.id ?? ""}
          onChange={setId}
        />
      </div>
      <div key={shown?.id}>{shown?.node}</div>
    </div>
  );
}

/** A live Segmented switch for a specimen, holding its own choice. */
export function SwitchSample({
  options,
  size,
  label = "Sample",
}: {
  options: string[];
  size?: "sm" | "md" | "lg";
  label?: string;
}) {
  const [v, setV] = useState(options[0]);
  return (
    <Segmented
      label={label}
      size={size}
      options={options.map((o) => ({ value: o, label: o }))}
      value={v}
      onChange={setV}
    />
  );
}

/** A row of filter pills that really toggle, several on at once. */
export function FilterSample({
  options,
  size,
}: {
  options: Array<[string, number?]>;
  size?: "sm" | "md" | "lg";
}) {
  const [on, setOn] = useState<string[]>([options[0][0]]);
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map(([o, n]) => (
        <FilterPill
          key={o}
          size={size}
          on={on.includes(o)}
          count={n}
          onClick={() =>
            setOn(on.includes(o) ? on.filter((x) => x !== o) : [...on, o])
          }
        >
          {o}
        </FilterPill>
      ))}
    </div>
  );
}
