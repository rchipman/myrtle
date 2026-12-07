import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { SourcesList } from "@/components/myrtle/sources-list";
import { Source } from "@/lib/content/schema";
import allSources from "../../../../../content/sources.json";

export const metadata: Metadata = {
  title: "How we built this",
  description:
    "How Myrtle is made: who does what, the AI models that help and how hard they were asked to think, how every page is checked, and every source we use.",
};

const SOURCES = Source.array().parse(allSources);

/** Updated by hand when the numbers move; the date says how fresh they are. */
const AS_OF = "6 December 2026";

const MODELS: Array<{
  name: string;
  maker: string;
  did: string;
  effort: string;
}> = [
  {
    name: "Claude Opus 5.5",
    maker: "Anthropic",
    did: "Planning, the content schema and the checks that guard it, most of the code, and first drafts of the writing (key ideas, quizzes, deep dives, Path steps). It also reviews the other models' work before anything is kept.",
    effort:
      "High effort: the model is asked to think at length before it answers, which costs more and is slower, and is worth it for work where a small mistake in a verse or a date matters.",
  },
  {
    name: "Claude Sonnet 5.5",
    maker: "Anthropic",
    did: "Helpers for well-defined pieces of work handed out by Opus: page components, import scripts, tests and drafting batches, each with the schema, style guide and checks it must pass.",
    effort:
      "Set for each task. Its work is reviewed by Opus and passes the same checks as everything else.",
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
    did: "The portraits, scenes and book pictures, generated from written briefs in one engraved, monochrome style.",
    effort:
      "Several candidates per picture; each is looked at and checked against the illustration guide (style, clothing, objects and settings true to the period) before one is kept. Most are discarded.",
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
      <h2 id={id} className="font-reading text-2xl font-medium">
        {title}
      </h2>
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
  return (
    <article className="max-w-3xl space-y-14 py-6">
      <header>
        <h1 className="font-reading text-4xl font-medium">How we built this</h1>
        <p className="mt-4 font-reading text-xl text-ink-muted">
          Myrtle is made at Tiny Forest Labs by people working with AI models.
          It is an experiment: here is who does what, how hard the machines were
          asked to think, how every page is checked, and where everything comes
          from.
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
              className="grid gap-x-6 gap-y-2 py-5 sm:grid-cols-[13rem_1fr]"
            >
              <dt className="font-ui">
                <span className="font-medium text-ink">{m.name}</span>
                <span className="block text-sm text-ink-muted">{m.maker}</span>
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
          model that helped make it. As of {AS_OF}, of 133 recorded changes, 124
          were made with Claude Opus 5.5 and 7 with Claude Sonnet 5.5. Pictures
          are labelled &ldquo;illustration&rdquo; wherever they appear, and are
          never presented as likenesses: no one knows what Abraham looked like.
        </p>
      </Section>

      <Section id="checks" title="How every page is checked">
        <ul className={`${P} list-disc space-y-2 pl-5`}>
          <li>
            <span className="text-ink">Every quotation, word for word.</span>{" "}
            Each Bible quote is compared with the translation&rsquo;s own text
            by a program before it can be published. A misquoted verse stops the
            build.
          </li>
          <li>
            <span className="text-ink">Every claim, labelled.</span> A statement
            of fact carries one of five labels (Scripture, consensus, debated,
            tradition, reconstruction) and the sources it needs; see{" "}
            <Link
              href="/about/sources"
              className="text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
            >
              About our sources
            </Link>
            . Where Christians disagree, the main views sit side by side.
          </li>
          <li>
            <span className="text-ink">Every link, resolved.</span> Every
            person, place, passage and source a page points to must exist, or
            the build fails.
          </li>
          <li>
            <span className="text-ink">Every quiz answer, traceable.</span> Each
            cites the passage that settles it.
          </li>
          <li>
            <span className="text-ink">Our own words.</span> Notes are written
            fresh from the text and from sources we cite, never copied from a
            commercial study Bible.
          </li>
          <li>
            <span className="text-ink">Then readers check it.</span> No scholar
            has reviewed Myrtle yet. If you find a mistake, a missing source or
            a view left out,{" "}
            <Link
              href="/report"
              className="text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
            >
              please tell us
            </Link>
            .
          </li>
          <li>
            <span className="text-ink">And the code is tested.</span> Type
            checks, hundreds of automated tests, a licence check on every
            package and dataset, and a scan that keeps passwords and keys out of
            the code.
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
          License. The site is built with Next.js and React; the Atlas map with
          MapLibre.
        </p>
      </Section>

      <Section id="cited" title="Works cited in our writing">
        <p className={P}>
          Every source behind our writing, with the pages that cite it, is
          listed on{" "}
          <Link href="/sources" className="underline underline-offset-4">
            Sources
          </Link>
          , where you can search it or pick a book. The ones used across the
          whole site are these:
        </p>
        <SourcesList sources={SOURCES} heading={null} />
      </Section>

      <Section id="open" title="Open by design">
        <p className={P}>
          Myrtle&rsquo;s code is MIT licensed and its original writing is CC BY
          4.0, so others can learn from it and build on it. If you find a
          mistake, in a verse, a date, a map or a judgement,{" "}
          <Link
            href="/report"
            className="text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink"
          >
            please tell us
          </Link>
          .
        </p>
      </Section>
    </article>
  );
}
