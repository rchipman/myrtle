/**
 * Pieces shared by /tfl and /tfl/status: the milestone bar, the figures row
 * and an item's row, all drawn from status.yaml (src/lib/tfl/status.ts).
 * Dev only, like everything under /tfl.
 */
import type { ReactNode } from "react";
import Link from "@/components/myrtle/link";
import { cn } from "@/lib/cn";
import { PANEL_RAISED } from "@/lib/ui";
import {
  isOpen,
  points,
  STATES,
  type Item,
  type Milestone,
  type State,
  type Status,
} from "@/lib/tfl/status";

export const STATE_LABEL: Record<State, string> = {
  done: "Done",
  review: "In review",
  doing: "In progress",
  blocked: "Blocked",
  todo: "To do",
};
/** Fill per state: settled ink, work in hand gilt, blocked in the cite red. */
export const STATE_FILL: Record<State, string> = {
  done: "bg-ink",
  review: "bg-gilt/55",
  doing: "bg-gilt",
  blocked: "bg-cite",
  todo: "bg-rule-strong/50",
};
const BAR_ORDER: State[] = ["done", "review", "doing", "blocked", "todo"];

const DAY = 86_400_000;
export const today = () => new Date().toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string) =>
  Math.round((Date.parse(b) - Date.parse(a)) / DAY);

/** "today", "3 days ago", "2 weeks ago", then the date. */
export function ago(iso: string, now = Date.now()) {
  const d = Math.floor((now - Date.parse(iso)) / DAY);
  if (d <= 0) {
    const h = Math.floor((now - Date.parse(iso)) / 3_600_000);
    return h <= 0 ? "just now" : `${h} h ago`;
  }
  if (d === 1) return "yesterday";
  if (d < 14) return `${d} days ago`;
  if (d < 60) return `${Math.floor(d / 7)} weeks ago`;
  return iso.slice(0, 10);
}

/** The milestone a dashboard opens on: the first one not yet done. */
export function currentMilestone(s: Status): Milestone | undefined {
  return s.milestones.find((m) => !m.done) ?? s.milestones.at(-1);
}

export function tally(items: Item[]) {
  const by = Object.fromEntries(STATES.map((x) => [x, 0])) as Record<
    State,
    number
  >;
  for (const i of items) by[i.state] += points(i);
  const total = Object.values(by).reduce((a, b) => a + b, 0);
  return { by, total };
}

/** One bar, a segment per state, sized by points (s 1, m 2, l 3). */
export function StateBar({
  items,
  label,
  tall,
}: {
  items: Item[];
  label: string;
  tall?: boolean;
}) {
  const { by, total } = tally(items);
  const pct = total ? Math.round((by.done / total) * 100) : 0;
  return (
    <div
      role="img"
      aria-label={`${label}: ${pct}% done, ${BAR_ORDER.filter((s) => by[s])
        .map((s) => `${by[s]} points ${STATE_LABEL[s].toLowerCase()}`)
        .join(", ")}`}
      className={cn(
        "flex w-full gap-0.5 overflow-hidden rounded-full bg-surface-sunken",
        tall ? "h-3" : "h-1.5",
      )}
    >
      {BAR_ORDER.filter((s) => by[s]).map((s) => (
        <span
          key={s}
          data-tip={`${STATE_LABEL[s]}: ${by[s]} points`}
          className={cn("h-full", STATE_FILL[s])}
          style={{ width: `${(by[s] / total) * 100}%` }}
        />
      ))}
    </div>
  );
}

export function BarKey() {
  return (
    <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
      {BAR_ORDER.map((s) => (
        <span key={s} className="inline-flex items-center gap-1.5">
          <span
            className={cn("inline-block size-2.5 rounded-sm", STATE_FILL[s])}
          />
          {STATE_LABEL[s]}
        </span>
      ))}
      <span>Sized by points: small 1, medium 2, large 3.</span>
    </p>
  );
}

export function Figure({
  n,
  label,
  href,
}: {
  n: ReactNode;
  label: string;
  href?: string;
}) {
  const body = (
    <>
      <span className="block font-reading text-3xl font-medium tabular-nums">
        {n}
      </span>
      <span className="block text-xs text-ink-muted">{label}</span>
    </>
  );
  return href ? (
    <Link
      href={href}
      prefetch={false}
      className="block rounded-md hover:bg-surface-sunken"
    >
      {body}
    </Link>
  ) : (
    <div>{body}</div>
  );
}

/** The header on every dashboard: where the current milestone stands. */
export function MilestoneHeader({
  s,
  updated,
}: {
  s: Status;
  updated: string;
}) {
  const m = currentMilestone(s);
  const now = today();
  const mine = m ? s.items.filter((i) => i.milestone === m.id) : [];
  const { by, total } = tally(mine);
  const left = m?.target ? daysBetween(now, m.target) : undefined;
  const open = s.items.filter(isOpen);
  const shipped = s.items.filter(
    (i) =>
      i.state === "done" && i.done && daysBetween(String(i.done), now) <= 14,
  );
  return (
    <section className={cn(PANEL_RAISED, "space-y-4 p-5")}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 className="font-reading text-2xl font-medium">
          {m?.name ?? "No milestone"}
          {m?.target && (
            <span className="ml-3 text-base text-ink-muted">
              due {m.target}
            </span>
          )}
        </h2>
        <span className="text-sm text-ink-muted tabular-nums">
          {total ? Math.round((by.done / total) * 100) : 0}% done · status.yaml
          changed {ago(updated)}
        </span>
      </div>
      {m && <p className="max-w-3xl text-sm text-ink-muted">{m.goal}</p>}
      <StateBar items={mine} label={m?.name ?? "Milestone"} tall />
      <BarKey />
      <div className="grid grid-cols-2 gap-4 border-t border-rule pt-4 sm:grid-cols-4">
        <Figure
          n={left === undefined ? "–" : left < 0 ? `${-left} late` : left}
          label={
            left !== undefined && left < 0 ? "days past target" : "days left"
          }
        />
        <Figure
          n={open.filter((i) => i.waitingOn === "rob").length}
          label="waiting on you"
          href="/tfl/status?tab=needs"
        />
        <Figure
          n={open.filter((i) => i.state === "doing").length}
          label="in progress"
          href="/tfl/status"
        />
        <Figure
          n={shipped.length}
          label="done in 14 days"
          href="/tfl/status?tab=done"
        />
      </div>
    </section>
  );
}

export function StateChip({ state }: { state: State }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 text-xs text-ink-muted">
      <span
        className={cn("inline-block size-2 rounded-full", STATE_FILL[state])}
      />
      {STATE_LABEL[state]}
    </span>
  );
}

export function RefLink({ to, children }: { to: string; children: ReactNode }) {
  if (to.startsWith("http"))
    return (
      <a href={to} className="underline">
        {children}
      </a>
    );
  if (to.startsWith("/"))
    return (
      <Link href={to} prefetch={false} className="underline">
        {children}
      </Link>
    );
  return <code className="text-xs">{to}</code>;
}

/** One item as a row: title, state, stream and size, its ask or detail. */
export function ItemRow({
  i,
  streams,
  show = "detail",
}: {
  i: Item;
  streams: Record<string, string>;
  show?: "detail" | "ask" | "none";
}) {
  const note =
    show === "ask"
      ? i.ask
      : show === "detail"
        ? (i.why ?? i.detail)
        : undefined;
  return (
    <li className="space-y-1 px-4 py-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="min-w-0 flex-1 font-medium">
          {i.ref?.startsWith("/") || i.ref?.startsWith("http") ? (
            <RefLink to={i.ref}>{i.title}</RefLink>
          ) : (
            i.title
          )}
        </p>
        <span className="flex shrink-0 items-center gap-3 text-xs text-ink-muted">
          {i.state === "done" ? i.done : <StateChip state={i.state} />}
          <span>{streams[i.stream] ?? i.stream}</span>
          <span className="w-4 text-right uppercase">{i.size}</span>
        </span>
      </div>
      {/* The id, so Rob can name an item in chat without a screenshot. */}
      <div>
        <code className="text-xs text-ink-muted select-all">{i.id}</code>
      </div>
      {note && <p className="text-sm text-ink-muted">{note}</p>}
      {i.quote && show !== "none" && (
        <p className="text-sm text-ink-muted italic">
          Rob, {i.asked}: “{i.quote}”
        </p>
      )}
      {i.ref && !i.ref.startsWith("/") && !i.ref.startsWith("http") && (
        <p className="text-xs text-ink-muted">
          <RefLink to={i.ref}>{i.ref}</RefLink>
        </p>
      )}
    </li>
  );
}

export function Rows({ children }: { children: ReactNode }) {
  return (
    <ul className="divide-y divide-rule rounded-lg border border-rule bg-page text-sm">
      {children}
    </ul>
  );
}

export function SectionTitle({
  children,
  note,
}: {
  children: ReactNode;
  note?: ReactNode;
}) {
  return (
    <div className="space-y-0.5">
      <h2 className="text-sm font-semibold tracking-wide text-ink-muted uppercase">
        {children}
      </h2>
      {note && <p className="text-xs text-ink-muted">{note}</p>}
    </div>
  );
}
