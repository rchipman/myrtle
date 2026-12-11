import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ThemeToggle } from "@/components/myrtle/theme-toggle";
import { allPortraits, getPortrait } from "@/lib/art";
import { getContent } from "@/lib/content/site-content";
import { nameOfPortrait } from "@/lib/generated-art";
import { glossaryKey } from "@/lib/glossary";
import { PortraitBoard, type CastMember, type StandInOption } from "./board";

export const metadata: Metadata = {
  title: "Portraits · Design system",
  robots: { index: false },
};

/**
 * The portrait picker (Rob, 2026-12-11: "build a portrait picker as well -
 * so i can at least highlight when things seem wrong"). Every person in the
 * cast with the portrait they wear, with the AI sketches on and off side by
 * side, sorted by my confidence that the portrait fits the name and the
 * person's part in the Bible (data/art/portrait-ratings.json). Picks, flags
 * and notes stay on this device and go back as JSON, as on /design/eyebrows
 * and /design/sound-beds. Dev only: nothing here changes a portrait.
 */

type Rating = {
  wears: string;
  confidence: number;
  why: string;
  suggest?: string;
};
type RatingsFile = { rated: string; ratings: Record<string, Rating> };

function ratings(): RatingsFile {
  return JSON.parse(
    readFileSync(join(process.cwd(), "data/art/portrait-ratings.json"), "utf8"),
  ) as RatingsFile;
}

function load() {
  const { rated, ratings: byId } = ratings();
  const people = getContent().entities.filter((e) => e.kind === "person");
  const worn = new Map<string, number>();
  const wears = (portrait: string | undefined) =>
    portrait ? getPortrait(portrait)?.id : undefined;
  for (const e of people) {
    const id = wears(e.portrait);
    if (id) worn.set(id, (worn.get(id) ?? 0) + 1);
  }
  const named = new Map<string, string>();
  const nameOf = (id: string) => {
    let n = named.get(id);
    if (n === undefined) {
      const p = getPortrait(id);
      n = p ? nameOfPortrait(p) : id;
      named.set(id, n);
    }
    return n;
  };

  const cast: CastMember[] = people.map((e) => {
    const id = wears(e.portrait);
    const asset = id ? getPortrait(id) : undefined;
    const r = byId[e.id];
    const stale = Boolean(r && id && r.wears !== id);
    return {
      id: e.id,
      name: e.name,
      summary: e.summary,
      href: `/glossary/${glossaryKey(e.kind, e.id)}`,
      portrait: id ?? null,
      wears: id ? nameOf(id) : "No portrait",
      own: Boolean(asset && (!asset.placeholder || id?.startsWith("sketch-"))),
      sharedBy: id ? (worn.get(id) ?? 1) : 0,
      confidence: r && !stale ? r.confidence : null,
      why: r ? r.why : "Not rated yet.",
      stale,
      suggest: r?.suggest ?? null,
      suggestName: r?.suggest ? nameOf(r.suggest) : null,
    };
  });

  const standIns: StandInOption[] = allPortraits()
    .filter(
      (p) => p.id.startsWith("placeholder-") && p.entity.startsWith("person:"),
    )
    .map((p) => ({ id: p.id, name: nameOf(p.id) }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return { cast, standIns, rated };
}

export default function PortraitsPage() {
  if (process.env.NODE_ENV === "production") notFound();
  const { cast, standIns, rated } = load();
  const low = cast.filter((c) => c.confidence !== null && c.confidence < 60);
  return (
    <main className="mx-auto max-w-[96rem] px-5 pt-10 pb-56 sm:px-8">
      <header className="mb-10 flex flex-wrap items-start justify-between gap-6 border-b border-rule pb-8">
        <div>
          <Link
            href="/design"
            className="font-ui text-sm text-ink-muted underline-offset-4 hover:text-ink hover:underline"
          >
            ← Design system
          </Link>
          <h1 className="mt-4 font-reading text-4xl font-medium">
            Portraits: flag what looks wrong
          </h1>
          <p className="mt-2 max-w-3xl font-ui text-sm text-ink-muted">
            Development only. Every person in the cast ({cast.length}) with the
            portrait they wear, the AI sketch on the left and what a reader with
            AI sketches off sees on the right. The number is my confidence that
            the portrait fits the name and the person’s part in the Bible (rated{" "}
            {rated}, {low.length} below 60), so the shakiest come first. Tick
            “Looks wrong” where it does, pick AI on or AI off for the person, or
            pick “Something else” and choose another stand-in; where I have one
            in mind it is already chosen there. Your changes stay on this
            device. When you are done, copy or download the JSON from the box at
            the bottom right and hand it back. Nothing here changes a portrait
            until the JSON is applied.
          </p>
        </div>
        <ThemeToggle />
      </header>
      <PortraitBoard cast={cast} standIns={standIns} />
    </main>
  );
}
