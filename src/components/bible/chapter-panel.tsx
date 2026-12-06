import Link from "next/link";
import type { ReactNode } from "react";
import type {
  CastMember,
  ChapterLink,
  ChapterLinks,
} from "@/lib/content/chapter-links";

const KIND: Record<CastMember["kind"], string> = {
  person: "Person",
  place: "Place",
  group: "People",
  being: "Spirit or god",
  other: "Word or name",
};

/** How many of a long list (a genealogy) show before "and N more". */
const SHOWN = 12;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-6 first:mt-0">
      <h3 className="type-ui-overline text-ink-muted">{title}</h3>
      <div className="mt-2">{children}</div>
    </section>
  );
}

function Links({ links }: { links: ChapterLink[] }) {
  return (
    <ul className="space-y-1">
      {links.map((l) => (
        <li key={l.href}>
          <Link
            href={l.href}
            className="block rounded-md px-2 py-1.5 -mx-2 hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-focus"
          >
            <span className="type-ui-body text-ink underline decoration-rule-strong underline-offset-4">
              {l.title}
            </span>
            {l.note && (
              <span className="block type-ui-caption text-ink-muted">
                {l.note}
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}

const verseList = (v: number[]) =>
  `${v.length === 1 ? "Verse" : "Verses"} ${v.join(", ")}`;

function Member({ m }: { m: CastMember }) {
  return (
    <li className="py-2">
      <p className="type-ui-body text-ink">
        {m.name}
        <span className="ml-2 type-ui-caption text-ink-muted">
          {KIND[m.kind]}
        </span>
      </p>
      {m.about && <p className="type-ui-caption text-ink-muted">{m.about}</p>}
      <p className="type-ui-caption text-ink-faint">{verseList(m.verses)}</p>
      {m.links.length > 0 && (
        <p className="mt-1 flex flex-wrap gap-x-4 type-ui-caption">
          {m.links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
            >
              {l.title}
            </Link>
          ))}
        </p>
      )}
    </li>
  );
}

function Cast({ members }: { members: CastMember[] }) {
  // Ours first: they have somewhere to go.
  const sorted = [
    ...members.filter((m) => m.ours),
    ...members.filter((m) => !m.ours),
  ];
  const head = sorted.slice(0, SHOWN);
  const rest = sorted.slice(SHOWN);
  return (
    <>
      <ul className="divide-y divide-rule">
        {head.map((m) => (
          <Member key={m.id} m={m} />
        ))}
      </ul>
      {rest.length > 0 && (
        <details className="mt-1">
          <summary className="cursor-pointer py-2 type-ui-label text-ink-muted hover:text-ink">
            And {rest.length} more
          </summary>
          <ul className="divide-y divide-rule">
            {rest.map((m) => (
              <Member key={m.id} m={m} />
            ))}
          </ul>
        </details>
      )}
    </>
  );
}

/**
 * The reader's side panel: where this chapter is in the rest of Myrtle (its
 * book in Read, key ideas, Path sessions, Atlas journeys), then who and
 * where the chapter names.
 */
export function ChapterPanel({ links }: { links: ChapterLinks }) {
  const myrtle = [...(links.book ? [links.book] : []), ...links.ideas];
  return (
    <div>
      {myrtle.length > 0 && (
        <Section title="Read more">
          <Links links={myrtle} />
        </Section>
      )}
      {links.sessions.length > 0 && (
        <Section title="On the Path">
          <Links links={links.sessions} />
        </Section>
      )}
      {links.journeys.length > 0 && (
        <Section title="On the Atlas">
          <Links links={links.journeys} />
        </Section>
      )}
      {myrtle.length + links.sessions.length + links.journeys.length === 0 && (
        <p className="type-ui-caption text-ink-muted">
          Myrtle hasn&apos;t written about this chapter yet. Its key ideas,
          sessions and journeys arrive book by book; until then, here is who and
          where it names.
        </p>
      )}
      {links.people.length > 0 && (
        <Section title={`Who (${links.people.length})`}>
          <Cast members={links.people} />
        </Section>
      )}
      {links.places.length > 0 && (
        <Section title={`Where (${links.places.length})`}>
          <Cast members={links.places} />
        </Section>
      )}
      <p className="mt-8 type-ui-caption text-ink-faint">
        Names from STEPBible.org (CC BY 4.0).
      </p>
    </div>
  );
}
