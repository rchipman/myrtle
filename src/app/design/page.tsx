import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import {
  Lockup,
  MyrtleMark,
  MyrtleMarkSmall,
  Wordmark,
} from "@/components/myrtle/brand";
import { CertaintyBadge } from "@/components/myrtle/certainty-badge";
import { CollectionShelf } from "@/components/myrtle/collection-shelf";
import {
  DropCapParagraph,
  SPRIG_PLACEMENT,
} from "@/components/myrtle/drop-cap";
import { EntityChip } from "@/components/myrtle/entity-chip";
import { IdeaCard } from "@/components/myrtle/idea-card";
import { IdeaCards } from "@/components/myrtle/idea-cards";
import { Hero } from "@/components/home/hero";
import { Portrait, PortraitPlaceholder } from "@/components/myrtle/portrait";
import { SceneVignette } from "@/components/myrtle/scene";
import { QuizChoice } from "@/components/myrtle/quiz-choice";
import { ProseText } from "@/components/myrtle/prose-text";
import { QuoteBlock } from "@/components/myrtle/quote-block";
import { ReadingSettings } from "@/components/myrtle/reading-settings";
import { ReadingSurface } from "@/components/myrtle/reading-surface";
import { SourcesList } from "@/components/myrtle/sources-list";
import { ThemeToggle } from "@/components/myrtle/theme-toggle";
import { allPortraits } from "@/lib/art";
import { allScenes } from "@/lib/scenes";
import { fallbackPortrait } from "@/lib/card-art";
import { claimSourceIds } from "@/lib/content/read";
import { quoteSegments } from "@/lib/bible/text-core";
import { CollectibleCard } from "@/components/progress/collectible-card";
import { displayFace } from "@/lib/card-faces";
import {
  cardFaces,
  sourcesById,
  taggedEntities,
  visibleIdeas,
} from "@/lib/content/site-content";
import { ERAS } from "@/lib/story";
import { CERTAINTY_LEVELS } from "@/lib/content/schema";
import {
  CARD_TILES,
  ENTITIES,
  IDEA,
  SHELF,
  SOURCES,
  SPEECH_QUOTES,
} from "./fixtures";
import { MockMap } from "./mock-map";
import { ReadingPreview } from "./reading-preview";
import { Swatches } from "./swatches";
import { UnlockDemo } from "./unlock-demo";
import { ToastDemo } from "./toast-demo";
import { journeyStations } from "@/lib/content/site-content";

export const metadata: Metadata = {
  title: "Design system",
  robots: { index: false },
};

const THEMES = ["parchment", "ink"] as const;
type Theme = (typeof THEMES)[number];

/** Renders its children once per theme, side by side. */
function Both({
  children,
  className,
}: {
  children: ReactNode | ((theme: Theme) => ReactNode);
  className?: string;
}) {
  return (
    <div className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-rule bg-rule xl:grid-cols-2">
      {THEMES.map((t) => (
        <div
          key={t}
          data-theme={t}
          className={`min-w-0 p-6 sm:p-8 ${className ?? ""}`}
        >
          <p className="mb-5 font-ui text-[0.6875rem] font-semibold tracking-[0.16em] text-ink-muted uppercase">
            {t === "parchment" ? "Parchment" : "Ink"}
          </p>
          {typeof children === "function" ? children(t) : children}
        </div>
      ))}
    </div>
  );
}

function Section({
  id,
  title,
  note,
  children,
}: {
  id: string;
  title: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-6">
      <h2 id={`${id}-h`} className="font-reading text-2xl font-medium">
        {title}
      </h2>
      {note && (
        <p className="mt-1 mb-4 max-w-3xl font-ui text-sm text-ink-muted">
          {note}
        </p>
      )}
      <div className={note ? "" : "mt-4"}>{children}</div>
    </section>
  );
}

const TYPE_SCALE: Array<[string, string, string]> = [
  ["text-read-4", "font-read", "Display · step 4"],
  ["text-read-3", "font-read", "Title · step 3"],
  ["text-read-2", "font-read", "Heading · step 2"],
  ["text-read-1", "font-read", "Subhead · step 1"],
  ["text-read-0", "font-read", "Body · step 0 — the reading size"],
  ["text-read--1", "font-ui", "UI small · step −1"],
];

const SECTIONS = [
  ["brand", "Brand"],
  ["palette", "Palettes"],
  ["type", "Type & reading tokens"],
  ["aa", "Reading settings (Aa)"],
  ["dropcaps", "Drop caps"],
  ["speech", "Speech & key phrases"],
  ["portraits", "Portraits"],
  ["scenes", "Hero scenes"],
  ["chips", "Entity chips & certainty"],
  ["idea", "Idea card"],
  ["idea-cards", "Idea cards"],
  ["quiz", "Quiz states"],
  ["map", "Map pins"],
  ["journey", "Journey & collection"],
  ["toasts", "Welcome & award toasts"],
] as const;

/** A real idea (and what its cards need) for the "Idea cards" specimens. */
function designIdea(book: string, id: string) {
  const idea = visibleIdeas(book).find((i) => i.id === id);
  if (!idea) return undefined;
  return {
    idea,
    entities: taggedEntities(idea.tags),
    sources: sourcesById(claimSourceIds(idea.claims)),
  };
}

export default function DesignPage() {
  if (process.env.NODE_ENV === "production") notFound();
  const portraits = allPortraits();
  const scenes = allScenes();
  const eraLabel = (id: string) => ERAS.find((e) => e.id === id)?.label ?? id;
  const withArt = designIdea("ruth", "line-to-david");
  const noArt = designIdea("genesis", "babel");
  return (
    <main className="mx-auto max-w-[96rem] px-5 py-10 sm:px-8">
      <header className="mb-10 flex flex-wrap items-center justify-between gap-6 border-b border-rule pb-8">
        <div>
          <Lockup markSize={56} />
          <h1 className="mt-6 font-reading text-4xl font-medium">
            Design system
          </h1>
          <p className="mt-2 max-w-2xl font-ui text-sm text-ink-muted">
            Development only — this route 404s in production. Every specimen
            renders in both themes from the same tokens. The interface is
            monochrome; color comes only from the illustrations.
          </p>
          <p className="mt-2 font-ui text-sm">
            <Link
              href="/design/eyebrows"
              className="text-ink-muted underline underline-offset-4 hover:text-ink"
            >
              Eyebrows: inventory and alternatives →
            </Link>
          </p>
          <p className="mt-1 font-ui text-sm">
            <Link
              href="/design/sound-beds"
              className="text-ink-muted underline underline-offset-4 hover:text-ink"
            >
              Sound beds: hear, swap and sort →
            </Link>
          </p>
          <p className="mt-1 font-ui text-sm">
            <Link
              href="/design/portraits"
              className="text-ink-muted underline underline-offset-4 hover:text-ink"
            >
              Portraits: flag what looks wrong →
            </Link>
          </p>
        </div>
        <ThemeToggle />
      </header>

      <nav
        aria-label="Sections"
        className="mb-12 flex flex-wrap gap-x-4 gap-y-2 font-ui text-sm"
      >
        {SECTIONS.map(([id, label]) => (
          <a
            key={id}
            href={`#${id}`}
            className="text-ink-muted underline-offset-4 hover:text-ink hover:underline"
          >
            {label}
          </a>
        ))}
      </nav>

      <div className="space-y-16">
        <Section
          id="brand"
          title="Brand"
          note="Final marks. The full mark is the drop-cap composition, for 96px and up; below that, the Apex mark."
        >
          <Both>
            <div className="flex flex-wrap items-end gap-8">
              <MyrtleMark size={160} />
              <MyrtleMark size={96} />
              <MyrtleMarkSmall size={64} />
              <MyrtleMarkSmall size={32} />
              <MyrtleMarkSmall size={16} />
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-10">
              <Lockup markSize={56} />
              <Wordmark tagline={false} className="text-2xl" />
            </div>
          </Both>
        </Section>

        <Section
          id="palette"
          title="Palettes"
          note="The design system’s colour roles (generated from tokens.json) and live WCAG contrast. ink-faint and gilt are decorative only."
        >
          <Both>
            <Swatches />
          </Both>
        </Section>

        <Section
          id="type"
          title="Type & reading tokens"
          note="Reading surfaces read only the --read-* variables. These controls set the same data attributes the M2 Reading Settings panel will set on <html>."
        >
          <Both>
            {(theme) => (
              <ReadingPreview theme={theme}>
                <div className="space-y-2">
                  {TYPE_SCALE.map(([size, face, label]) => (
                    <p
                      key={size}
                      className={`${size} ${face} leading-read-tight`}
                    >
                      {label}
                    </p>
                  ))}
                </div>
                <div className="prose-myrtle mt-8">
                  <DropCapParagraph>
                    In the days when the judges ruled, a famine came on the
                    land, and a family from Bethlehem crossed the Jordan to wait
                    it out in Moab. Ten years later only the women were left,
                    and Naomi set out for home with nothing but a
                    daughter-in-law who would not let her go alone.
                  </DropCapParagraph>
                  <p>
                    This paragraph shows the measure, leading, alignment and
                    hyphenation at the chosen settings. Turn on justification to
                    see hyphenation take over the ragged edge, and try the
                    largest size to check that nothing overflows its column.
                  </p>
                </div>
                <QuoteBlock
                  className="mt-6 max-w-[var(--read-measure)]"
                  quote={IDEA.quotes[0].quote}
                  alternate={IDEA.quotes[0].alternate}
                />
              </ReadingPreview>
            )}
          </Both>
        </Section>

        <Section
          id="aa"
          title="Reading settings (Aa)"
          note="The reader's panel: a popover on wide screens, a bottom sheet on phones. Settings are saved on this device and apply to every ReadingSurface at once. The theme control drives the page theme; the specimens below pin their own theme, so use the toggle in the header there."
        >
          <div className="mb-4 flex items-center gap-3 font-sans text-sm">
            <ReadingSettings />
            <span className="text-ink-muted">
              Open it and change anything; both panels update live.
            </span>
          </div>
          <Both>
            <ReadingSurface>
              <div className="prose-myrtle">
                <DropCapParagraph>
                  In the days when the judges ruled, a famine came on the land,
                  and a family from Bethlehem crossed the Jordan to wait it out
                  in Moab. Ten years later only the women were left, and Naomi
                  set out for home with nothing but a daughter-in-law who would
                  not let her go alone.
                </DropCapParagraph>
                <p>
                  A second paragraph, to show line spacing, alignment and
                  hyphenation at the chosen settings. Justified text turns
                  hyphenation on, so long words break at the edge instead of
                  leaving gaps.
                </p>
              </div>
              <QuoteBlock
                className="mt-6 max-w-[var(--read-measure)]"
                quote={IDEA.quotes[0].quote}
                alternate={IDEA.quotes[0].alternate}
              />
            </ReadingSurface>
          </Both>
        </Section>

        <Section
          id="dropcaps"
          title="Drop caps"
          note="Plain (IM Fell French Canon) for content openers; illuminated, with the myrtle sprig and gilded flower, for chapter-level openers only."
        >
          <Both>
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
              <div className="prose-myrtle">
                <p className="mb-2 font-ui text-xs font-semibold tracking-widest text-ink-muted uppercase">
                  Plain
                </p>
                <DropCapParagraph>
                  Abram was seventy-five years old when the call came to leave
                  his country, his relatives and his father’s house, for a land
                  he had never seen. He went, and the whole story of Israel
                  begins with that departure.
                </DropCapParagraph>
              </div>
              <div className="prose-myrtle">
                <p className="mb-2 font-ui text-xs font-semibold tracking-widest text-ink-muted uppercase">
                  Illuminated
                </p>
                <DropCapParagraph level="illuminated">
                  Many readers come to the Bible expecting a rulebook and find a
                  family story instead: sixty-six books, written across more
                  than a thousand years, that keep returning to one promise and
                  the people who carried it.
                </DropCapParagraph>
              </div>
            </div>
            <p className="mt-10 mb-4 font-ui text-xs font-semibold tracking-widest text-ink-muted uppercase">
              The illuminated alphabet
            </p>
            <ul
              aria-label="Illuminated initials, A to Z"
              className="grid grid-cols-3 gap-x-6 gap-y-10 sm:grid-cols-5 2xl:grid-cols-6"
            >
              {Object.keys(SPRIG_PLACEMENT).map((l) => (
                <li key={l} className="prose-myrtle min-h-32 pt-4 pl-6">
                  <DropCapParagraph level="illuminated">{l}</DropCapParagraph>
                </li>
              ))}
            </ul>
            <p className="mt-10 mb-4 font-ui text-xs font-semibold tracking-widest text-ink-muted uppercase">
              Medallions without a painting yet
            </p>
            <ul
              aria-label="Stand-in medallions, by kind"
              className="grid grid-cols-3 gap-4 sm:grid-cols-6"
            >
              {/* never a letter: the alphabet is for drop caps only (Rob, 2026-12-07) */}
              {["person", "place", "concept"].map((k) => (
                <li key={k} className="flex flex-col items-center gap-2">
                  <PortraitPlaceholder size={96} kind={k} />
                  <PortraitPlaceholder size={48} kind={k} />
                  <span className="font-ui text-xs text-ink-muted">{k}</span>
                </li>
              ))}
            </ul>
          </Both>
        </Section>

        <Section
          id="speech"
          title="Words of God and Jesus; key phrases"
          note="Inside scripture, the words of God (authored spans on a quote) and of Jesus (the BSB's own markup) are semibold in --speech, a gold that passes 4.5:1 as body text (7:1 in high contrast). A legend sits by the gold wherever it shows. In our own prose, one **key phrase** per idea is semibold in ink."
        >
          <Both>
            <div className="space-y-6">
              {SPEECH_QUOTES.map((q) => (
                <QuoteBlock
                  key={q.ref}
                  className="max-w-[var(--read-measure)]"
                  quote={{ ...q, segments: quoteSegments(q) }}
                />
              ))}
              <div className="prose-myrtle">
                <p>
                  <ProseText segments="God speaks, and the world comes to be. The first chapter of the Bible is built on **a voice that makes things**, one day at a time." />
                </p>
              </div>
            </div>
          </Both>
        </Section>

        <Section
          id="portraits"
          title="Portraits"
          note="Approved reference art, circle-cropped by scripts/assets/crop-portraits.ts. Medallion (full painting) at 72px and up; face-centred bust below; the face alone at 40px and under."
        >
          <Both>
            <div className="flex flex-wrap gap-6">
              {portraits.map((p) => (
                <figure key={p.id} className="flex flex-col items-center gap-2">
                  <Portrait
                    id={p.id}
                    size={112}
                    alt={`Illustration: ${p.id}`}
                  />
                  <figcaption className="font-ui text-xs text-ink-muted capitalize">
                    {p.id}
                  </figcaption>
                </figure>
              ))}
            </div>
            <div className="mt-8 flex flex-wrap items-end gap-4">
              {portraits.map((p) => (
                <span key={p.id} className="flex items-end gap-2">
                  <Portrait id={p.id} size={48} accentRing />
                  <Portrait id={p.id} size={32} />
                  <Portrait id={p.id} size={20} ring={false} />
                </span>
              ))}
            </div>
          </Both>
        </Section>

        <Section
          id="scenes"
          title="Hero scenes"
          note="16:9 paintings, one or more per era. scripts/assets/process-scenes.ts turns the cream canvas into transparency, so the brushed edges fade into either theme. Opening screen: the promise and first choice beside 2–3 scenes that crossfade with a slow Ken Burns; reduced motion shows one still."
        >
          <h3 className="mb-3 font-ui text-sm font-semibold">Opening screen</h3>
          <Hero as="h2" />

          <h3 className="mt-12 mb-3 font-ui text-sm font-semibold">
            Era header (band crop around each scene&rsquo;s focus)
          </h3>
          <Both>
            <p className="font-ui text-[0.6875rem] font-semibold tracking-[0.16em] text-ink-muted uppercase">
              Era · Exodus
            </p>
            <SceneVignette
              id="scene-red-sea"
              variant="band"
              sizes="(min-width: 80rem) 44rem, 100vw"
              className="mt-2"
            />
            <h4 className="mt-3 font-reading text-3xl font-medium">
              Out of Egypt
            </h4>
          </Both>

          <h3 className="mt-12 mb-3 font-ui text-sm font-semibold">
            All scenes ({scenes.length})
          </h3>
          <Both>
            <div className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2">
              {scenes.map((s) => (
                <div key={s.id}>
                  <SceneVignette
                    id={s.id}
                    sizes="(min-width: 80rem) 22rem, (min-width: 40rem) 50vw, 100vw"
                    caption={false}
                  />
                  <p className="mt-1 font-ui text-xs">
                    <span className="font-semibold">{s.title}</span>{" "}
                    <span className="text-ink-muted">
                      · {s.era ? eraLabel(s.era) : "home door"} ·{" "}
                      {s.refs.join("; ")} · calm: {s.calm}
                    </span>
                  </p>
                </div>
              ))}
            </div>
          </Both>
        </Section>

        <Section
          id="chips"
          title="Entity chips & certainty"
          note="Hover or focus a chip for its preview. Certainty is shown by icon and border style, never by color."
        >
          <Both>
            <div className="flex flex-wrap gap-2">
              {ENTITIES.map((e) => (
                <EntityChip key={e.id} entity={e} />
              ))}
            </div>
            <div className="mt-8 flex flex-wrap gap-2">
              {CERTAINTY_LEVELS.map((l) => (
                <CertaintyBadge key={l} level={l} />
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {CERTAINTY_LEVELS.map((l) => (
                <CertaintyBadge key={l} level={l} compact />
              ))}
            </div>
            <div className="mt-8">
              <SourcesList sources={SOURCES} />
            </div>
          </Both>
        </Section>

        <Section
          id="idea"
          title="Idea card"
          note="Three depth layers; the opener takes a plain drop cap; 'How do we know?' opens the sources. Fixture content, not yet validated."
        >
          <Both>
            <IdeaCard idea={IDEA} />
          </Both>
        </Section>

        <Section
          id="idea-cards"
          title="Idea cards"
          note="One point per card: each paragraph, each quote, then 'Go further'. A deck under md and in the Paged layout, a stack otherwise. Card n takes tile n, else a tagged portrait, never the same image twice; a card without one is still complete. Placeholder tiles."
        >
          {withArt && (
            <Both>
              {(t) => (
                <IdeaCards
                  idea={withArt.idea}
                  art={{
                    tiles: CARD_TILES,
                    portrait: fallbackPortrait(withArt.entities),
                  }}
                  sources={withArt.sources}
                  idPrefix={`design-${t}-art`}
                />
              )}
            </Both>
          )}
          {noArt && (
            <div className="mt-8">
              <Both>
                {(t) => (
                  <IdeaCards
                    idea={noArt.idea}
                    art={{ tiles: [] }}
                    sources={noArt.sources}
                    idPrefix={`design-${t}-plain`}
                  />
                )}
              </Both>
            </div>
          )}
        </Section>

        <Section
          id="quiz"
          title="Quiz states"
          note="No green or red: fill, weight, icon and strike-through carry right and wrong."
        >
          <Both>
            <p className="mb-3 font-reading text-lg">Where was Ruth from?</p>
            <div className="max-w-md space-y-2">
              <QuizChoice letter="A" label="Bethlehem" state="idle" />
              <QuizChoice letter="B" label="Moab" state="selected" />
              <QuizChoice letter="C" label="Egypt" state="incorrect" />
              <QuizChoice letter="D" label="Moab" state="revealed" />
              <QuizChoice letter="E" label="Moab" state="correct" />
            </div>
          </Both>
        </Section>

        <Section
          id="cards"
          title="Collectible cards"
          note="Face: art, book and arc, title, summary and verse. The gilt edge strengthens with each review the card comes through (0, 1, 3 shown); a card ready for practice carries a quiet ink dot, never red. Back: a ruled card with its title and an invitation."
        >
          <Both>
            <CardSpecimens />
          </Both>
        </Section>

        <Section
          id="map"
          title="Map pins"
          note="Mock basemap from the --map-* tokens. The real Atlas (MapLibre) arrives in M3."
        >
          <Both>
            <MockMap />
          </Both>
        </Section>

        <Section
          id="journey"
          title="Journey & collection"
          note="Locked stations are sepia on Parchment and grey on Ink; unlocking reveals color (instant with reduced motion)."
        >
          <Both>
            <UnlockDemo />
            <div className="mt-8">
              <CollectionShelf items={SHELF} />
            </div>
          </Both>
        </Section>

        <Section
          id="toasts"
          title="Welcome & award toasts"
          note="Each button fires the real card in this page's corner, with its rise, timer and fade out. Pick an era to see the sketch an award earned there wears."
        >
          <ToastSpecimens />
        </Section>
      </div>
    </main>
  );
}

/** One of each kind of award toast, from real stations and art where there is some. */
function ToastSpecimens() {
  const station = journeyStations().find((s) => s.portrait);
  const base = { placeholder: "", href: "/journey" };
  const moments = [
    {
      label: "Station",
      moment: {
        ...base,
        keys: ["demo:station"],
        overline: `Station ${station?.order ?? 2} reached`,
        title: station?.place ?? "Canaan",
        text: `${station?.headline ?? "Abram arrives in the land"}. You travel on as a ${station?.traveler ?? "pilgrim"}.`,
        portrait: station?.portrait,
      },
    },
    {
      label: "Book award",
      moment: {
        ...base,
        keys: ["demo:book"],
        overline: "New award",
        title: "Genesis",
        text: "You read every chapter of Genesis.",
        bookmark: { book: "Genesis", label: "Genesis" },
      },
    },
    {
      label: "Book seal",
      moment: {
        ...base,
        keys: ["demo:seal"],
        overline: "New seal",
        title: "Ruth",
        text: "Gold on the Ruth test.",
        bookmark: { book: "Ruth", label: "Ruth", tier: "gold" as const },
      },
    },
    {
      label: "Badge",
      moment: {
        ...base,
        keys: ["demo:badge"],
        overline: "Badge, level 1 of 4",
        title: "A first highlight",
        greeting: "Well done, Rob.",
        text: "A highlight says: this one mattered. Readers have long marked their Bibles by hand, underlining a verse to find it again.",
        href: "/journey/awards",
      },
    },
    {
      label: "Card",
      moment: {
        ...base,
        keys: ["demo:card"],
        overline: "Card collected",
        title: "A good world",
        text: "It's in your collection now. Answer its questions again later to keep it strong.",
        href: "/journey/cards",
        linkLabel: "See your cards",
      },
    },
    {
      label: "Device note",
      moment: {
        ...base,
        keys: ["demo:device"],
        overline: "Your progress",
        title: "Saved in this browser",
        text: "Your progress lives here, on this device. Download a copy to move it to another.",
        icon: "device" as const,
        href: "/journey/settings",
        linkLabel: "Download a copy",
      },
    },
    {
      label: "Explorer or Scholar",
      moment: {
        ...base,
        keys: ["demo:choice"],
        overline: "Your first award",
        title: "How would you like to go on?",
        text: "Explorer: read and listen freely, and answer questions when you like. Scholar: answer a chapter's questions to pass it. You can switch any time in the My Journey menu.",
        choice: true as const,
      },
    },
  ];
  return (
    <ToastDemo
      moments={moments}
      art={{
        welcome: (
          <Portrait
            id="placeholder-theme-promise"
            size={56}
            variant="medallion"
            alt=""
            ring={false}
          />
        ),
        story: (
          <Portrait
            id="placeholder-theme-discipleship"
            size={44}
            variant="medallion"
            alt=""
          />
        ),
        look: (
          <Portrait
            id="placeholder-theme-nations"
            size={44}
            variant="medallion"
            alt=""
          />
        ),
      }}
    />
  );
}

function CardSpecimens() {
  const faces = cardFaces().map(displayFace);
  const withArt = faces.find((f) => f.image) ?? faces[0];
  const plain = faces.find((f) => !f.image && f !== withArt) ?? faces[1];
  const other = faces.find((f) => f !== withArt && f !== plain) ?? faces[2];
  if (!withArt) return <p className="font-ui text-sm">No card faces yet.</p>;
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <CollectibleCard face={withArt} collected strength={0} heading="h4" />
      {plain && (
        <CollectibleCard face={plain} collected strength={1} heading="h4" />
      )}
      {other && (
        <CollectibleCard
          face={other}
          collected
          strength={3}
          practice
          heading="h4"
        />
      )}
      {plain && <CollectibleCard face={plain} collected={false} heading="h4" />}
    </div>
  );
}
