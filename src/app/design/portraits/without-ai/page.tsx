import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  BicepsFlexed,
  Crown,
  Gem,
  Globe,
  Tent,
  TreeDeciduous,
} from "lucide-react";
import data from "../../../../../data/art/stand-ins-without-ai.json";

export const metadata: Metadata = {
  title: "Stand-ins without AI · Design system",
};

const ICONS = { BicepsFlexed, Crown, Gem, Globe, Tent, TreeDeciduous };

type Pick = {
  sketch: string;
  uses: number;
  src?: string;
  title?: string;
  focus?: number[];
  zoom?: number;
  aspect?: number;
  icon?: string;
};

/** Place the picture so its focus point sits in the middle of the circle,
 *  its shorter side zoom times the circle, never leaving a gap. */
function crop(aspect: number, fx: number, fy: number, zoom: number) {
  const w = (aspect >= 1 ? aspect : 1) * zoom * 100;
  const h = (aspect >= 1 ? 1 : 1 / aspect) * zoom * 100;
  const left = Math.min(0, Math.max(100 - w, 50 - fx * w));
  const top = Math.min(0, Math.max(100 - h, 50 - fy * h));
  return {
    width: `${w}%`,
    height: `${h}%`,
    left: `${left}%`,
    top: `${top}%`,
  };
}

export default function WithoutAiPage() {
  if (process.env.NODE_ENV === "production") notFound();
  const picks = data.picks as Pick[];
  const art = picks.filter((p) => p.src).length;
  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <Link
        href="/design/portraits"
        className="font-ui text-sm text-ink-muted underline underline-offset-4"
      >
        Portraits
      </Link>
      <h1 className="mt-2 font-display text-4xl text-ink">
        Stand-ins without new AI art
      </h1>
      <p className="mt-3 max-w-2xl font-ui text-base text-ink-muted">
        The portraits page asks for 29 new stand-in sketches. Instead, {art} of
        them take a crop from an openly licensed picture already on the site,
        and {picks.length - art} with no good picture get a plain icon. Nothing
        is downloaded or generated, and nothing is wired in yet. The number is
        how many speakers would wear it.
      </p>
      <ul className="mt-10 grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
        {picks.map((p) => {
          const Icon = p.icon ? ICONS[p.icon as keyof typeof ICONS] : null;
          const [fx, fy] = p.focus ?? [0.5, 0.5];
          return (
            <li
              key={p.sketch}
              className="flex flex-col items-center text-center"
            >
              <span className="relative block size-28 overflow-hidden rounded-full bg-page-raised ring-2 ring-gilt/60">
                {p.src ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={p.src}
                    alt=""
                    className="absolute max-w-none"
                    style={crop(p.aspect ?? 1, fx, fy, p.zoom ?? 1)}
                  />
                ) : Icon ? (
                  <span className="flex size-full items-center justify-center text-gilt">
                    <Icon className="size-12" strokeWidth={1.25} aria-hidden />
                  </span>
                ) : null}
              </span>
              <span className="mt-3 font-ui text-sm text-ink">{p.sketch}</span>
              <span className="mt-1 font-ui text-xs text-ink-faint">
                {p.uses ? `${p.uses} speakers · ` : ""}
                {p.title ?? `Icon: ${p.icon}`}
              </span>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
