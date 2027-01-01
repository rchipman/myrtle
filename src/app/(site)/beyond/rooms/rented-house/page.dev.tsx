import type { Metadata } from "next";
import { Fragment } from "react";
import {
  BackWall,
  ChainArt,
  DoorArt,
  FrontEdge,
  QuestionArt,
  ShutDoor,
  WayOut,
} from "@/components/beyond/rented-house-scene";
import { Shadowbox, type RoomThing } from "@/components/beyond/shadowbox";
import { Disclosure } from "@/components/myrtle/disclosure";
import { glossed } from "@/components/myrtle/glossed";
import {
  OutsidePicture,
  PictureCredit,
} from "@/components/myrtle/outside-picture";
import { QuoteBlock } from "@/components/myrtle/quote-block";
import { SourcesList } from "@/components/myrtle/sources-list";
import { EXHIBITS, PICTURES, type Exhibit } from "@/lib/beyond/rented-house";
import { passageText } from "@/lib/bible/text-core";
import { quoteExtras } from "@/lib/content/quote-listen";

export const metadata: Metadata = {
  title: "Paul’s rented house",
  robots: { index: false },
};

/** Who each page’s names are, where two people share one. */
const PASSAGES = ["Acts 28:16-31", "Romans 16:3-13", "Acts 18:2-3"];

const INTRO = [
  "Paul, a Jewish teacher who spread the news of Jesus around the eastern Mediterranean, has been brought to Rome as a prisoner. While he waits for the emperor to judge him, he lives in a house he rents.",
];

/** Art, place and width of each exhibit in the room, left to right. */
const PLACED = {
  chain: { at: 0.254, wide: 56, art: <ChainArt /> },
  door: { at: 0.491, wide: 62, art: <DoorArt /> },
  question: { at: 0.724, wide: 58, art: <QuestionArt /> },
} as Record<string, Pick<RoomThing, "at" | "wide" | "art">>;

/**
 * The first room a reader can look around in (beyond-room-sample, round two):
 * Paul's rented house in Rome as a shadowbox. Hidden from readers
 * (page.dev.tsx) until Rob has answered on it.
 */
export default function Page() {
  const things: RoomThing[] = [
    {
      id: "out",
      label: "Back to the floor plan",
      at: 0.069,
      wide: 30,
      art: <WayOut />,
      href: "/beyond/rooms",
    },
    ...EXHIBITS.map((e) => ({
      id: e.id,
      label: e.label,
      hint: e.hint,
      title: e.title,
      sheet: <Opened exhibit={e} />,
      ...PLACED[e.id],
    })),
    {
      id: "next",
      label: "Next room: the fire of AD\u00a064. Not open yet",
      at: 0.914,
      wide: 34,
      art: <ShutDoor />,
    },
  ];
  return (
    <div className="space-y-(--space-4) pb-10">
      <header className="grid grid-cols-1 items-end gap-x-(--space-7) gap-y-(--space-2) md:grid-cols-[2fr_3fr]">
        <div>
          <h1 className="font-reading text-3xl leading-snug font-medium md:text-4xl">
            Paul&rsquo;s rented house
          </h1>
          <p className="mt-1 font-ui text-sm text-ink-muted">
            Rome, about AD&nbsp;60
          </p>
        </div>
        <p className="font-reading text-lg">
          {glossed(INTRO, "intro", { passages: PASSAGES })[0]}
        </p>
      </header>
      <Shadowbox
        name="Paul’s rented house"
        things={things}
        back={<BackWall />}
        front={<FrontEdge />}
      />
      <div className="grid grid-cols-1 gap-x-(--space-7) gap-y-(--space-4) border-t border-rule pt-(--space-4) md:grid-cols-2">
        <p className="type-read">
          This room is a sketch. Nobody knows what Paul&rsquo;s house looked
          like, so its walls and furniture are only drawn. The carving, the
          shackle, the gravestone and the road are real, from other places.
        </p>
        <ul className="space-y-1 type-ui-caption text-ink-muted">
          {[
            PICTURES.relief,
            PICTURES.shackle,
            PICTURES.road,
            PICTURES.stone,
          ].map((p) => (
            <li key={p.src}>
              <PictureCredit img={p} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** One exhibit opened: a person and their day, the verse, the point, what
 *  nobody knows, then the deeper layers and the sources. */
function Opened({ exhibit: e }: { exhibit: Exhibit }) {
  const texts = [
    ...e.day,
    e.point,
    e.unknown,
    ...e.deeper.flatMap((d) => d.text),
  ];
  const say = glossed(texts, e.id, { passages: PASSAGES });
  const after = e.day.length;
  let next = after + 2;
  const text = passageText("BSB", e.verse);
  const quote = { ref: e.verse, translation: "BSB" as const, text };
  return (
    <div className="space-y-(--space-4)">
      <OutsidePicture
        img={e.picture}
        sizes="(min-width: 640px) 30rem, 100vw"
        aspect="aspect-[3/2]"
      />
      <div className="space-y-(--space-3) type-read">
        {e.day.map((_, i) => (
          <p key={i}>{say[i]}</p>
        ))}
      </div>
      <QuoteBlock quote={{ ...quote, ...quoteExtras(quote) }} />
      <p className="font-reading text-xl leading-snug font-medium">
        {say[after]}
      </p>
      <div>
        <h3 className="type-ui-heading">What we don&rsquo;t know</h3>
        <p className="mt-1 type-read">{say[after + 1]}</p>
      </div>
      <div>
        <h3 className="mb-(--space-2) type-ui-heading">Look closer</h3>
        {e.deeper.map((d) => (
          <Disclosure key={d.title} title={d.title} row>
            <div className="space-y-(--space-3)">
              {d.picture && (
                <OutsidePicture
                  img={d.picture}
                  sizes="(min-width: 640px) 30rem, 100vw"
                />
              )}
              {d.text.map((t) => (
                <Fragment key={t}>
                  <p className="type-read">{say[next++]}</p>
                </Fragment>
              ))}
            </div>
          </Disclosure>
        ))}
        <Disclosure title="Where this comes from" row>
          <SourcesList sources={e.sources} heading={null} />
        </Disclosure>
      </div>
    </div>
  );
}
