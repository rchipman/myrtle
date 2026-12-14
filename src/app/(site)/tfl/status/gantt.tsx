/**
 * The Roadmap Gantt (Rob, 2026-12-13): each milestone's plan against what
 * happened. Plan is start to target (and the first target, if it slipped);
 * reality is start to the day it landed, or to today while open, with a tick
 * for each item done; open milestones also get a forecast from recent pace.
 */
import { cn } from "@/lib/cn";
import { isOpen, points, type Milestone, type Status } from "@/lib/tfl/status";
import { daysBetween, today } from "@/app/tfl/status-ui";

const DAY = 86_400_000;
const addDays = (d: string, n: number) =>
  new Date(Date.parse(d) + n * DAY).toISOString().slice(0, 10);
const short = (d: string) =>
  new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });

/** Points done per day over the last two weeks (or since work began). */
export function pace(s: Status, now: string) {
  const dates = s.items.filter((i) => i.done).map((i) => String(i.done));
  const began = [...s.milestones.map((m) => m.start), ...dates]
    .filter((d): d is string => !!d)
    .sort()[0];
  if (!began) return 0;
  const span = Math.min(14, daysBetween(began, now) + 1);
  const from = addDays(now, -span + 1);
  const pts = s.items
    .filter((i) => i.done && String(i.done) >= from)
    .reduce((a, i) => a + points(i), 0);
  return pts / span;
}

type Row = {
  m: Milestone;
  start?: string;
  target?: string;
  planned?: string;
  end?: string; // landed
  forecast?: string; // open: when it should land at the current pace
  ticks: string[];
  left: number; // open points
};

export function plan(s: Status, now = today()): { rows: Row[]; rate: number } {
  const rate = pace(s, now);
  let cursor = now;
  const rows: Row[] = [];
  for (const m of s.milestones) {
    const mine = s.items.filter((i) => i.milestone === m.id);
    const left = mine.filter(isOpen).reduce((a, i) => a + points(i), 0);
    const ticks = mine.filter((i) => i.done).map((i) => String(i.done));
    // An undated milestone starts when the one before it lands or is forecast to.
    const prev = rows.at(-1);
    const start = m.start ?? prev?.end ?? prev?.forecast;
    let forecast: string | undefined;
    if (!m.done && rate > 0) {
      const from = [cursor, start ?? cursor].sort().at(-1)!;
      forecast = addDays(from, Math.max(1, Math.ceil(left / rate)));
      cursor = forecast;
    }
    rows.push({
      m,
      start,
      target: m.target,
      planned: m.planned,
      end: m.done,
      forecast,
      ticks,
      left,
    });
  }
  return { rows, rate };
}

export function Gantt({ s }: { s: Status }) {
  const now = today();
  const { rows, rate } = plan(s, now);
  const dates = rows
    .flatMap((r) => [r.start, r.target, r.planned, r.end, r.forecast])
    .filter((d): d is string => !!d)
    .concat(now)
    .sort();
  const from = addDays(dates[0], -1);
  const to = addDays(dates.at(-1)!, 2);
  const span = daysBetween(from, to);
  const x = (d: string) => `${(daysBetween(from, d) / span) * 100}%`;
  const w = (a: string, b: string) =>
    `${(Math.max(0.5, daysBetween(a, b)) / span) * 100}%`;
  // A week line every 7 days from the first Monday.
  const weeks: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1))
    if (new Date(d + "T00:00:00Z").getUTCDay() === 1) weeks.push(d);

  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-sm font-semibold tracking-wide text-ink-muted uppercase">
          Plan against reality
        </h2>
        <p className="max-w-3xl text-xs text-ink-muted">
          The forecast assumes the last two weeks&apos; pace, {rate.toFixed(1)}{" "}
          points a day, and only counts items already in status.yaml: a
          milestone with a thin backlog will look closer than it is.
        </p>
      </div>
      <Key />
      <div className="overflow-x-auto">
        <div className="min-w-[44rem]">
          <div className="grid grid-cols-[8rem_1fr] gap-x-3">
            <div />
            <div className="relative h-5 text-[0.65rem] text-ink-muted">
              {weeks.map((d) => (
                <span
                  key={d}
                  className="absolute -translate-x-1/2"
                  style={{ left: x(d) }}
                >
                  {short(d)}
                </span>
              ))}
            </div>
            {rows.map((r) => (
              <GanttRow
                key={r.m.id}
                r={r}
                now={now}
                x={x}
                w={w}
                weeks={weeks}
              />
            ))}
          </div>
        </div>
      </div>
      <table className="w-full max-w-3xl text-left text-xs">
        <caption className="sr-only">
          Milestone dates, planned and actual
        </caption>
        <thead className="text-ink-muted">
          <tr className="border-b border-rule">
            <th className="py-1.5 font-medium">Milestone</th>
            <th className="font-medium">Started</th>
            <th className="font-medium">Planned</th>
            <th className="font-medium">Landed or forecast</th>
            <th className="text-right font-medium">Against plan</th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {rows.map((r) => {
            const actual = r.end ?? r.forecast;
            const goal = r.planned ?? r.target;
            const off = actual && goal ? daysBetween(goal, actual) : undefined;
            return (
              <tr key={r.m.id} className="border-b border-rule">
                <td className="py-1.5">{r.m.name}</td>
                <td>{r.start ? short(r.start) : "–"}</td>
                <td>
                  {r.target ? short(r.target) : "no date"}
                  {r.planned &&
                    r.planned !== r.target &&
                    ` (first ${short(r.planned)})`}
                </td>
                <td>
                  {r.end
                    ? short(r.end)
                    : r.forecast
                      ? `~${short(r.forecast)}`
                      : "–"}
                </td>
                <td className="text-right">
                  {off === undefined
                    ? "–"
                    : off === 0
                      ? "on time"
                      : off > 0
                        ? `${off} days late`
                        : `${-off} days early`}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}

function GanttRow({
  r,
  now,
  x,
  w,
  weeks,
}: {
  r: Row;
  now: string;
  x: (d: string) => string;
  w: (a: string, b: string) => string;
  weeks: string[];
}) {
  const real = r.start
    ? (r.end ?? (r.start <= now ? now : undefined))
    : undefined;
  const late = r.target && real && real > r.target ? r.target : undefined;
  return (
    <>
      <div className="flex flex-col justify-center border-t border-rule py-3 text-sm">
        {r.m.name}
        <span className="text-xs text-ink-muted">
          {r.end ? "landed" : r.left ? `${r.left} pts open` : "nothing open"}
        </span>
      </div>
      <div className="relative h-14 border-t border-rule">
        {weeks.map((d) => (
          <span
            key={d}
            className="absolute inset-y-0 w-px bg-rule/60"
            style={{ left: x(d) }}
          />
        ))}
        <span
          className="absolute inset-y-0 z-10 w-0.5 bg-cite/70"
          style={{ left: x(now) }}
          data-tip={`Today, ${now}`}
        />
        {/* Plan: the thin outlined bar on top. */}
        {r.start && r.planned && r.planned !== r.target && (
          <span
            className="absolute top-2.5 h-2.5 rounded-sm border border-dashed border-ink-muted"
            style={{ left: x(r.start), width: w(r.start, r.planned) }}
            data-tip={`First plan: ${r.start} to ${r.planned}`}
          />
        )}
        {r.start && r.target && (
          <span
            className="absolute top-2.5 h-2.5 rounded-sm border border-ink-muted bg-surface-raised"
            style={{ left: x(r.start), width: w(r.start, r.target) }}
            data-tip={`Plan: ${r.start} to ${r.target}`}
          />
        )}
        {/* Reality: the solid bar below, red past the target. */}
        {r.start && real && (
          <span
            className="absolute top-7 h-3.5 rounded-sm bg-ink"
            style={{ left: x(r.start), width: w(r.start, late ?? real) }}
            data-tip={`${r.end ? "Landed" : "So far"}: ${r.start} to ${real}`}
          />
        )}
        {late && real && (
          <span
            className="absolute top-7 h-3.5 rounded-r-sm bg-cite"
            style={{ left: x(late), width: w(late, real) }}
            data-tip={`Past the target: ${late} to ${real}`}
          />
        )}
        {r.forecast && (
          <span
            className={cn(
              "absolute top-7 h-3.5 rounded-sm border-2 border-dashed",
              r.target && r.forecast > r.target
                ? "border-cite/70"
                : "border-gilt",
            )}
            style={{
              left: x([now, r.start ?? now].sort().at(-1)!),
              width: w([now, r.start ?? now].sort().at(-1)!, r.forecast),
            }}
            data-tip={`Forecast: lands about ${r.forecast}`}
          />
        )}
        {[...new Set(r.ticks)].map((d) => (
          <span
            key={d}
            className="absolute top-[2.6rem] h-1.5 w-0.5 bg-gilt"
            style={{ left: x(d) }}
            data-tip={`${r.ticks.filter((t) => t === d).length} done on ${d}`}
          />
        ))}
      </div>
    </>
  );
}

function Key() {
  const sw = "inline-block h-2.5 w-5 rounded-sm";
  return (
    <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
      <span className="inline-flex items-center gap-1.5">
        <span className={cn(sw, "border border-ink-muted bg-surface-raised")} />{" "}
        Plan
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className={cn(sw, "border border-dashed border-ink-muted")} />{" "}
        First plan, if it slipped
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className={cn(sw, "bg-ink")} /> Reality
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className={cn(sw, "bg-cite")} /> Past the target
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className={cn(sw, "border-2 border-dashed border-gilt")} />{" "}
        Forecast
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="inline-block h-2.5 w-0.5 bg-gilt" /> Items done
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="inline-block h-2.5 w-0.5 bg-cite/70" /> Today
      </span>
    </p>
  );
}
