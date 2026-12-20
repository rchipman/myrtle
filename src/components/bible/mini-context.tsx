"use client";
/**
 * The mini reader's "In this chapter" (src/lib/content/mini-context.ts):
 * the chapter's era, the places and people it names, and the deep dives and
 * Atlas journeys it touches, each a way out to the rest of the site while
 * the reading carries on. What the verse being read names is lit, and shown
 * first under "Now".
 */
import Image from "@/components/myrtle/media-image";
import Link from "@/components/myrtle/link";
import {
  Compass,
  Map as MapIcon,
  MapPin,
  Route,
  UserRound,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { openListenTour } from "@/lib/listen-tour";
import type { MiniContext, MiniLink, MiniName } from "@/lib/mini-reader";

/** How many of a long list (a genealogy) show before "and N more". */
const SHOWN = 8;

export function MiniContextPanel({
  context,
  loading,
  verse,
  follow,
}: {
  context?: MiniContext;
  loading: boolean;
  verse: number;
  /** On the Atlas: whether the map follows the reading, and the switch. */
  follow?: { on: boolean; set: (on: boolean) => void };
}) {
  const box =
    "max-h-[min(22rem,45dvh)] overflow-y-auto border-b border-rule px-4 py-3";
  if (!context)
    return (
      <div className={cn(box, "py-6 text-center text-sm text-ink-muted")}>
        {loading ? "Looking through the chapter…" : "Nothing to show here."}
      </div>
    );
  const names = [...context.places, ...context.people];
  const now = names.filter((n) => n.verses.includes(verse) && n.href);
  const ways = [context.era, context.book].filter(Boolean) as MiniLink[];
  return (
    <div className={cn(box, "space-y-4 text-sm")}>
      {follow && (
        <label className="flex cursor-pointer items-center gap-2.5 rounded-lg bg-ink/5 px-3 py-2">
          <input
            type="checkbox"
            checked={follow.on}
            onChange={(e) => follow.set(e.target.checked)}
            className="size-4 accent-[var(--color-ink)]"
          />
          <span className="min-w-0 flex-1">
            <span className="block text-ink">
              Follow the reading on the map
            </span>
            <span className="block text-xs text-ink-muted">
              The map turns to the era and goes to each place as it is read,
              with notes as they come up.
            </span>
          </span>
        </label>
      )}
      {ways.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {context.era && (
            <Pill href={context.era.href} label="Era">
              {context.era.title}
            </Pill>
          )}
          {context.book && (
            <Pill href={context.book.href} label="Book">
              {context.book.title}
            </Pill>
          )}
        </div>
      )}
      {now.length > 0 && (
        <Group title={`Now · verse ${verse}`}>
          <ul className="flex flex-wrap gap-1.5">
            {now.map((n) => (
              <li key={n.id}>
                <Link
                  href={n.href!}
                  className="inline-flex items-center gap-1.5 rounded-full bg-ink px-2.5 py-1 text-xs text-on-ink hover:bg-ink/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  {n.name}
                </Link>
              </li>
            ))}
          </ul>
        </Group>
      )}
      <Names title="Places" names={context.places} verse={verse} place />
      <Names title="People" names={context.people} verse={verse} />
      {context.dives.length > 0 && (
        <Group title="Deep dives">
          <Links links={context.dives} icon={Compass} />
        </Group>
      )}
      {context.journeys.length > 0 && (
        <Group title="Atlas journeys">
          <Links links={context.journeys} icon={Route} />
        </Group>
      )}
      <button
        type="button"
        onClick={openListenTour}
        className="text-xs text-ink-muted underline decoration-rule underline-offset-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
      >
        How listening works
      </button>
    </div>
  );
}

function Group({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h3 className="type-ui-heading text-ink">{title}</h3>
      <div className="mt-1.5">{children}</div>
    </section>
  );
}

function Pill({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="inline-flex items-baseline gap-1.5 rounded-full border border-rule px-2.5 py-1 text-xs text-ink hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-focus"
    >
      <span className="text-ink-muted">{label}</span>
      {children}
    </Link>
  );
}

function Names({
  title,
  names,
  verse,
  place = false,
}: {
  title: string;
  names: MiniName[];
  verse: number;
  place?: boolean;
}) {
  if (!names.length) return null;
  const ours = names.filter((n) => n.href);
  const rest = names.filter((n) => !n.href);
  const shown = ours.slice(0, SHOWN);
  const more = ours.length - shown.length;
  const Icon = place ? MapPin : UserRound;
  return (
    <Group title={title}>
      <ul className="-mx-2">
        {shown.map((n) => {
          const lit = n.verses.includes(verse);
          return (
            <li
              key={n.id}
              className={cn(
                "flex items-center gap-2 rounded-lg px-2 py-1 transition-colors duration-300",
                lit && "bg-surface-sunken",
              )}
            >
              {n.img ? (
                <Image
                  src={n.img}
                  alt=""
                  width={28}
                  height={28}
                  className="size-7 shrink-0 rounded-full object-cover"
                />
              ) : (
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-ink/5 text-ink-muted">
                  <Icon aria-hidden className="size-3.5" />
                </span>
              )}
              <Link
                href={n.href!}
                className="min-w-0 flex-1 rounded focus-visible:outline-2 focus-visible:outline-focus"
              >
                <span
                  className={cn(
                    "block truncate",
                    lit ? "font-medium text-ink" : "text-ink",
                  )}
                >
                  {n.name}
                </span>
                {n.about && (
                  <span className="block truncate text-xs text-ink-muted">
                    {n.about}
                  </span>
                )}
              </Link>
              {n.atlas && (
                <Link
                  href={n.atlas}
                  aria-label={`${n.name} on the Atlas`}
                  title="On the Atlas"
                  className="grid size-8 shrink-0 place-items-center rounded-full text-ink-muted hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-focus"
                >
                  <MapIcon aria-hidden className="size-4" />
                </Link>
              )}
            </li>
          );
        })}
      </ul>
      {(more > 0 || rest.length > 0) && (
        <p className="mt-1 text-xs text-ink-muted">
          {more > 0 && `And ${more} more. `}
          {rest.length > 0 &&
            `Also named: ${rest
              .slice(0, 6)
              .map((n) => n.name)
              .join(
                ", ",
              )}${rest.length > 6 ? `, and ${rest.length - 6} more` : ""}.`}
        </p>
      )}
    </Group>
  );
}

function Links({
  links,
  icon: Icon,
}: {
  links: MiniLink[];
  icon: typeof Compass;
}) {
  return (
    <ul className="-mx-2">
      {links.map((l) => (
        <li key={l.href}>
          <Link
            href={l.href}
            className="flex items-center gap-2 rounded-lg px-2 py-1 text-ink hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-focus"
          >
            <Icon aria-hidden className="size-4 shrink-0 text-ink-muted" />
            <span className="truncate">{l.title}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
