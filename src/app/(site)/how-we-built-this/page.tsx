import type { Metadata } from "next";
import { canonical } from "@/lib/seo";
import Link from "@/components/myrtle/link";
import { SideSketch } from "@/components/myrtle/side-sketch";
import type { ReactNode } from "react";
import {
  SOURCE_KINDS,
  SOURCE_KIND_LABEL,
  sourceEntries,
} from "@/lib/sources-index";
import { SectionHeading } from "@/components/myrtle/section-heading";
import { SignInOnly } from "@/components/account/sign-in-only";
import { accountsOn } from "@/lib/account/flag";

export const metadata: Metadata = {
  title: "How we built this",
  ...canonical("/how-we-built-this"),
  description:
    "How Myrtle is made: who does what, the AI models that help and how hard they were asked to think, how every page is checked, and where the texts, art, sound and sources come from.",
};

/** Updated by hand when the numbers move; the date says how fresh they are. */
const AS_OF = "30 December 2026";

const MODELS: Array<{
  name: string;
  maker: string;
  did: string;
  effort: string;
}> = [
  {
    name: "Claude Opus 5.5 and 5.6",
    maker: "Anthropic",
    did: "Planning, the content schema and the checks that guard it, most of the code, and first drafts of the writing (key ideas, quizzes, deep dives, Path steps). It also reviews the other models' work before anything is kept. Opus 5.6 took over from 5.5 on 26 December 2026.",
    effort:
      "High effort: the model is asked to think at length before it answers, which costs more and is slower, and is worth it for work where a small mistake in a verse or a date matters.",
  },
  {
    name: "Claude Sonnet 5.5 and 5.6",
    maker: "Anthropic",
    did: "Helpers for well-defined pieces of work handed out by Opus: page components, import scripts, tests, drafting batches and checking facts against their sources, each with the schema, style guide and checks it must pass.",
    effort:
      "Set for each task. Its work is reviewed by Opus and passes the same checks as everything else.",
  },
  {
    name: "Claude Fable",
    maker: "Anthropic",
    did: "A few larger pieces: a rewrite of The Whole Story, the first draft of the Moses deep dive, and a review of the code and the content before a release.",
    effort:
      "Used rarely. What it finds is checked against a source before a word is changed.",
  },
  {
    name: "Claude Opus 5.5 (quiz checker)",
    maker: "Anthropic",
    did: "A build-time check that reads each quiz question beside the Bible passage it cites and says whether the marked answer really follows from it. Its verdict is advice only: a person decides.",
    effort:
      "Adaptive thinking at medium effort. Built, and run only with approval, since each run costs money.",
  },
  {
    name: "Gemini 3 Pro Image (Nano Banana Pro)",
    maker: "Google",
    did: "The small set of finished portraits and scenes, generated from written briefs in one engraved, monochrome style.",
    effort:
      "Several candidates per picture; each is looked at and checked against the illustration guide (style, clothing, objects and settings true to the period) before one is kept. Most are discarded.",
  },
  {
    name: "Gemini 3.1 Flash Image",
    maker: "Google",
    did: "Most of the generated pictures: quicker, cheaper sketches of people, places and scenes, many of them holding a place until a finished picture is made. Every generated picture, and which model made it, is listed on Generated art.",
    effort:
      "Drafts are judged the same way as finished pictures; a stand-in is replaced, not polished.",
  },
  {
    name: "Gemini 3.8 Flash TTS",
    maker: "Google",
    did: "The narrator's voice for the guided paths, the Abraham and Moses deep dives and the quiz questions: introducing each Bible reading and picture, the quizzes and the awards. The Bible readings themselves stay the recorded human narrations.",
    effort:
      "One narrator voice and style, chosen by ear from trial readings. Lines are generated in batches, checked by ear or by a program that writes down what it hears, and redone where a name or a pause is wrong.",
  },
  {
    name: "MMS forced alignment",
    maker: "Meta",
    did: "Lines up the recorded Bible readings with the text, word by word, so the reader can play a single verse and highlight each word as it is read.",
    effort:
      "Runs once per chapter. The text is known in advance, so the model only decides when each word is spoken.",
  },
];

const DATA: Array<{ what: string; who: string; licence: string; use: string }> =
  [
    {
      what: "Berean Standard Bible",
      who: "Berean Bible",
      licence: "Public domain",
      use: "The main text, and the words every quotation is checked against.",
    },
    {
      what: "King James Version (1769)",
      who: "eBible.org, CrossWire Bible Society",
      licence: "Public domain (Crown patent in the UK)",
      use: "The second translation in the reader and in quotes.",
    },
    {
      what: "TIPNR: every name in the Bible",
      who: "STEPBible.org, Tyndale House, Cambridge",
      licence: "CC BY 4.0",
      use: "Every person and place, and every verse that names them: the underlines and the chapter panel.",
    },
    {
      what: "Bible Geocoding Data",
      who: "OpenBible.info",
      licence: "CC BY 4.0",
      use: "Coordinates for ancient places, and how confident they are.",
    },
    {
      what: "Berean Standard Bible audio",
      who: "Bob Souer, OpenBible.com",
      licence: "Public domain",
      use: "The reading you hear in the reader and the Bible quotes.",
    },
    {
      what: "King James Version audio",
      who: "Michael Armenta, with four chapters by other readers, LibriVox",
      licence: "Public domain",
      use: "The reading for the King James text.",
    },
    {
      what: "Paintings, engravings, photographs",
      who: "Wikimedia Commons and museum open-access collections",
      licence: "Public domain, CC0 or CC BY and BY-SA",
      use: "The historical art on books, ideas, people and events, each credited beside the picture.",
    },
    {
      what: "Music and natural sound",
      who: "Internet Archive and Wikimedia Commons",
      licence: "CC0, CC BY or CC BY-SA",
      use: "The sound beds under chapters, each credited on Sounds and music.",
    },
    {
      what: "Cross-references",
      who: "OpenBible.info",
      licence: "CC BY 4.0",
      use: "Links between verses, ranked by votes; we keep the strongest.",
    },
    {
      what: "Natural Earth",
      who: "naturalearthdata.com",
      licence: "Public domain",
      use: "The coastlines on the engraved charts.",
    },
    {
      what: "Map tiles",
      who: "OpenFreeMap, OpenMapTiles, OpenStreetMap contributors",
      licence: "ODbL 1.0 (data), BSD and CC BY (tiles)",
      use: "The Atlas's base map.",
    },
    {
      what: "Typefaces: EB Garamond, IM Fell, Geist, Geist Mono and Atkinson Hyperlegible Next",
      who: "Georg Duffner and Octavio Pardo; Igino Marini; Vercel; Braille Institute",
      licence: "SIL Open Font License 1.1",
      use: "Scripture and reading (EB Garamond), old-print display type (IM Fell), the interface (Geist), and the Legible reading face in Reading settings (Atkinson). Served from our own site.",
    },
  ];

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="space-y-4">
      <SectionHeading id={id} title={title} />
      {children}
    </section>
  );
}

const P = "max-w-prose font-ui text-ink-muted";

/**
 * The methodology page: who does what, the models and their effort, how
 * content is checked, and every dataset and source. Myrtle launches with
 * its drafts showing (lib/drafts.ts), and this page says so plainly.
 */
export default function Page() {
  const { entries } = sourceEntries();
  return (
    <SideSketch
      src="/art/covers/sketch/letters.webp"
      alt="A sketch of a writing table by a window: a scroll, a pen, an inkpot and an oil lamp, with a town and road beyond."
    >
      <article className="max-w-3xl space-y-14 py-6">
        <header>
          <h1 className="font-reading text-4xl font-medium">
            How we built this
          </h1>
          <p className="mt-4 font-reading text-xl text-ink-muted">
            Myrtle is made by Rob Chipman, working with AI models. It is an
            experiment: here is who does what, how hard the machines were asked
            to think, how every page is checked, and where everything comes
            from. The short version is{" "}
            <Link href="/about" className="text-ink link-underline">
              About Myrtle
            </Link>
            .
          </p>
          <p className="mt-4 font-ui text-sm leading-relaxed text-ink-muted">
            <span className="font-medium text-ink">Why Myrtle?</span> The myrtle
            is a small evergreen of the Bible lands: Queen Esther&rsquo;s Hebrew
            name means myrtle, and Isaiah grows it in his picture of a world
            made new. A small plant that stays green and lasts seemed a good
            thing for a site like this to be.{" "}
            <Link href="/#about" className="underline underline-offset-2">
              More on the name
            </Link>
            .
          </p>
        </header>

        <Section id="people" title="People decide; models help">
          <p className={P}>
            People set the direction: what Myrtle is for, what it covers, how it
            sounds, and every judgement call. Models do much of the drafting and
            building, quickly and at a scale a small team could not. We are not
            Bible scholars, so rather than wait for a sign-off we can&rsquo;t
            give, we publish the drafts with their sources and ask readers like
            you to tell us what is wrong. Corrections are made as they come in.
          </p>
          <p className={P}>
            We use AI the way a careful editor uses a fast research assistant:
            useful, often right, never the last word. Where the stakes are a
            verse, a date or a doctrine, the checks below come first.
          </p>
        </Section>

        <Section id="models" title="The models, and their effort">
          <p className={P}>
            Effort is how long a model is asked to think before it answers. More
            effort is slower and costs more; we raise it where accuracy matters
            most.
          </p>
          <dl className="divide-y divide-rule border-y border-rule">
            {MODELS.map((m) => (
              <div
                key={m.name}
                className="grid grid-cols-1 gap-x-6 gap-y-2 py-5 sm:grid-cols-[13rem_1fr]"
              >
                <dt className="font-ui">
                  <span className="font-medium text-ink">{m.name}</span>
                  <span className="block text-sm text-ink-muted">
                    {m.maker}
                  </span>
                </dt>
                <dd className="space-y-2 font-ui text-sm leading-relaxed">
                  <p>{m.did}</p>
                  <p className="text-ink-muted">
                    <span className="font-medium text-ink">Effort:</span>{" "}
                    {m.effort}
                  </p>
                </dd>
              </div>
            ))}
          </dl>
          <p className={`${P} text-sm`}>
            Every change to Myrtle&rsquo;s code and writing is recorded with the
            model that helped make it. As of {AS_OF}, of 2,764 recorded changes,
            2,327 were made with Claude Opus and 361 with Claude Sonnet.
            Generated pictures are labelled &ldquo;illustration&rdquo; wherever
            they appear. The sketches leave faces blank, since no one knows what
            Abraham looked like, except for the few people whose likeness
            survives from their own lifetime or in a close copy. Each one, with
            the model that made it, is on{" "}
            <Link
              href="/generated-art"
              className="underline underline-offset-4"
            >
              Generated art
            </Link>
            . Historical art is credited to its artist and collection.
          </p>
        </Section>

        <Section id="checks" title="How every page is checked">
          <ul className={`${P} list-disc space-y-2 pl-5`}>
            <li>
              <span className="text-ink">Every quotation, word for word.</span>{" "}
              Each Bible quote is compared with the translation&rsquo;s own text
              by a program before it can be published. A misquoted verse stops
              the build.
            </li>
            <li>
              <span className="text-ink">Every claim, labelled.</span> A
              statement of fact carries one of five labels (Scripture,
              consensus, debated, tradition, speculative) and the sources it
              needs; see{" "}
              <Link href="/sources" className="text-ink link-underline">
                Our sources
              </Link>
              . Where Christians disagree, the main views sit side by side.
            </li>
            <li>
              <span className="text-ink">Every link, resolved.</span> Every
              person, place, passage and source a page points to must exist, or
              the build fails.
            </li>
            <li>
              <span className="text-ink">Every quiz answer, traceable.</span>{" "}
              Each cites the passage that settles it.
            </li>
            <li>
              <span className="text-ink">Our own words.</span> Notes are written
              fresh from the text and from sources we cite, never copied from a
              commercial study Bible.
            </li>
            <li>
              <span className="text-ink">Then readers check it.</span> No
              scholar has reviewed Myrtle yet. If you find a mistake, a missing
              source or a view left out,{" "}
              <Link href="/report" className="text-ink link-underline">
                please tell us
              </Link>
              .
            </li>
            <li>
              <span className="text-ink">And the code is tested.</span> Type
              checks, more than a thousand automated tests, a licence check on
              every package and dataset, and a scan that keeps passwords and
              keys out of the code.
            </li>
          </ul>
        </Section>

        <Section id="data" title="Texts and data">
          <p className={P}>
            Everything here is public domain or openly licensed, and credited
            where it is used.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full border-y border-rule font-ui text-sm">
              <thead className="text-left text-ink-muted">
                <tr>
                  <th scope="col" className="py-2 pr-4 font-medium">
                    What
                  </th>
                  <th scope="col" className="py-2 pr-4 font-medium">
                    From
                  </th>
                  <th scope="col" className="py-2 pr-4 font-medium">
                    Licence
                  </th>
                  <th scope="col" className="py-2 font-medium">
                    What we use it for
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {DATA.map((d) => (
                  <tr key={d.what} className="align-top">
                    <th
                      scope="row"
                      className="py-2 pr-4 text-left font-medium text-ink"
                    >
                      {d.what}
                    </th>
                    <td className="py-2 pr-4 text-ink-muted">{d.who}</td>
                    <td className="py-2 pr-4 text-ink-muted">{d.licence}</td>
                    <td className="py-2 text-ink-muted">{d.use}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className={`${P} text-sm`}>
            Typefaces: EB Garamond, IM Fell English and IM FELL French Canon,
            Geist, and Atkinson Hyperlegible Next, all under the SIL Open Font
            License. The site is built with Next.js and React; the Atlas map
            with MapLibre.
          </p>
        </Section>

        <Section id="cited" title="Works cited in our writing">
          <p className={P}>
            Our writing cites {entries.length.toLocaleString("en-US")} sources.
            Every one is listed on{" "}
            <Link href="/sources" className="underline underline-offset-4">
              Our sources
            </Link>
            , with the pages that cite it, where you can search them or pick a
            book:
          </p>
          <ul className={`${P} list-disc space-y-1 pl-5 text-sm`}>
            {SOURCE_KINDS.filter((k) => entries.some((e) => e.type === k)).map(
              (k) => (
                <li key={k}>
                  <span className="text-ink">{SOURCE_KIND_LABEL[k]}</span>:{" "}
                  {entries
                    .filter((e) => e.type === k)
                    .length.toLocaleString("en-US")}
                </li>
              ),
            )}
          </ul>
        </Section>

        <Section id="open" title="Open by design">
          <p className={P}>
            Myrtle&rsquo;s code is MIT licensed and its original writing is CC
            BY 4.0, so others can learn from it and build on it. If you find a
            mistake, in a verse, a date, a map or a judgement,{" "}
            <Link href="/report" className="text-ink link-underline">
              please tell us
            </Link>
            .
          </p>
          <p className={P}>
            No cookies, so no cookie banner. You never need an account, and
            there are no ads. Your progress, notes and awards stay in your own
            browser
            {accountsOn && (
              <SignInOnly> unless you choose to sign in</SignInOnly>
            )}
            , and the visit counts we see come from cookie-free analytics.{" "}
            <Link href="/privacy" className="text-ink link-underline">
              Privacy
            </Link>{" "}
            has the details.
          </p>
        </Section>
      </article>
    </SideSketch>
  );
}
