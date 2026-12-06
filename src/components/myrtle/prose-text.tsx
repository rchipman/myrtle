import type { ReactNode } from "react";
import { emphasise } from "@/lib/emphasis";
import type { Segment } from "@/lib/then-now";
import { ThenNowChip, type ThenNowView } from "./then-now-chip";

/**
 * An idea paragraph as the reader sees it: its one `**key phrase**` in bold
 * (`.key-phrase`) and, when given, its Then & Now chips. A chip inside the
 * phrase is bold with it. Without chips, pass the paragraph as one string.
 */
export function ProseText({
  segments,
  views,
  idPrefix = "",
}: {
  segments: Segment[] | string;
  views?: Map<string, ThenNowView>;
  idPrefix?: string;
}) {
  const runs = emphasise(typeof segments === "string" ? [segments] : segments);
  const render = (s: Segment, key: number): ReactNode => {
    if (typeof s === "string") return s;
    const view = views?.get(s.entry);
    if (!view) return s.text;
    return (
      <ThenNowChip
        key={key}
        text={s.text}
        view={view}
        popId={`${idPrefix}-tn-${s.entry}`}
      />
    );
  };
  // Group neighbouring runs so a bold phrase is one <strong>.
  const out: ReactNode[] = [];
  for (let i = 0; i < runs.length;) {
    if (!runs[i].strong) {
      out.push(render(runs[i].part, i));
      i++;
      continue;
    }
    const start = i;
    const inner: ReactNode[] = [];
    while (i < runs.length && runs[i].strong) {
      inner.push(render(runs[i].part, i));
      i++;
    }
    out.push(
      <strong key={`s${start}`} className="key-phrase">
        {inner}
      </strong>,
    );
  }
  return out;
}
