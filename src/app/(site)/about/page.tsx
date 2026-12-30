import type { Metadata } from "next";
import type { ReactNode } from "react";
import { CertaintyBadge } from "@/components/myrtle/certainty-badge";
import { DraftBadge } from "@/components/myrtle/draft-badge";
import Link from "@/components/myrtle/link";
import { SectionHeading } from "@/components/myrtle/section-heading";
import { SideSketch } from "@/components/myrtle/side-sketch";
import { CERTAINTY } from "@/lib/content/certainty";
import { visiblePath } from "@/lib/content/paths";
import type { Certainty } from "@/lib/content/schema";
import { MAIN_PATH } from "@/lib/path-href";
import { aboutPage, canonical } from "@/lib/seo";

const TITLE = "About Myrtle";
const DESCRIPTION =
  "What Myrtle is and who makes it, how its pages are written and checked, how claims are labelled, and how to report a mistake.";

/** Changed by hand with the words below; readers and search engines see it. */
const UPDATED = { iso: "2026-12-30", text: "30 December 2026" };

export const metadata: Metadata = {
  title: TITLE,
  ...canonical("/about"),
  description: DESCRIPTION,
};

const P = "max-w-prose text-pretty font-ui text-ink-muted";
/** The link that ends a part stays on one line. */
const LINK = "text-ink link-underline whitespace-nowrap";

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

/**
 * About Myrtle (seo-about-page): the short answer to who makes this and
 * whether to trust it. Each part is a few sentences and a link to the page
 * that holds the detail, so nothing is kept in two places. Facts about Rob
 * are only those How we built this and Keep Myrtle free already give.
 */
export default function Page() {
  return (
    <SideSketch
      src="/art/covers/sketch/return.webp"
      alt="A sketch of a city wall being rebuilt, with scaffolding, a ladder and stacked stones, and a temple on the hill beyond."
    >
      <script
        {...aboutPage({
          name: TITLE,
          description: DESCRIPTION,
          path: "/about",
          modified: UPDATED.iso,
        })}
      />
      <article className="max-w-3xl space-y-14 py-6">
        <header>
          <h1 className="font-reading text-4xl font-medium">{TITLE}</h1>
          <p className="mt-4 font-reading text-xl text-ink-muted">
            Myrtle walks through the Bible book by book: who the people were,
            where things happened, what the big ideas are, and how we know what
            we know. It is for anyone reading the Bible, alone or with a group.
          </p>
          <p className="mt-4 font-ui text-sm leading-relaxed text-ink-muted">
            Last updated <time dateTime={UPDATED.iso}>{UPDATED.text}</time>
          </p>
        </header>

        <Section id="who" title="Who makes it">
          <p className={P}>
            Myrtle is made by Rob Chipman, working with AI models. It is one
            person&rsquo;s project, not a charity or a church, and it holds no
            one tradition&rsquo;s view.
          </p>
          <p className={P}>
            Churches, small groups and homeschool groups are welcome to
            use&nbsp;it.
            {/* the group page walks The Whole Story, so it shows with it */}
            {visiblePath(MAIN_PATH) && (
              <>
                {" "}
                <Link href="/groups" className={LINK}>
                  Use Myrtle with a group
                </Link>
              </>
            )}
          </p>
        </Section>

        <Section id="made" title="How it is written and checked">
          <p className="max-w-prose font-ui text-ink">
            AI models draft much of the writing. No Bible scholar has reviewed
            Myrtle yet.
          </p>
          <p className={P}>
            Rob decides the direction and makes the judgement calls. A program
            compares every Bible quotation with the translation, word for word,
            and a misquote stops the site from being built. It also checks that
            every link and source exists.
          </p>
          <p className={P}>
            Those checks can&rsquo;t tell whether an explanation is right.
            Drafts are published with their sources and marked <DraftBadge /> so
            you know to read them with care.{" "}
            <Link href="/how-we-built-this" className={LINK}>
              How we built this
            </Link>
          </p>
        </Section>

        <Section id="claims" title="How claims are labelled">
          <p className={P}>
            Every factual statement carries its sources and one of five labels,
            so you can see how sure we are.
          </p>
          <ul aria-label="The five labels" className="flex flex-wrap gap-2">
            {(Object.keys(CERTAINTY) as Certainty[]).map((level) => (
              <li key={level}>
                <CertaintyBadge level={level} />
              </li>
            ))}
          </ul>
          <p className={P}>
            Where Christians disagree, the main views sit side by side. Every
            source is listed in one place, with the pages that cite it.{" "}
            <Link href="/sources" className={LINK}>
              Our sources
            </Link>
          </p>
        </Section>

        <Section id="mistake" title="If you find a mistake">
          <p className={P}>
            Please tell us. Say which page it is on, quote the words, and name a
            source if you have one. You can fill in a short public form on
            GitHub, which needs a free account, or send an email instead.
          </p>
          <p className={P}>
            Reports on GitHub are public, so others can see what has been
            raised. Corrections are made as they come in.{" "}
            <Link href="/report" className={LINK}>
              Report a problem
            </Link>
          </p>
        </Section>

        <Section id="free" title="Free for everyone">
          <p className={P}>
            Myrtle has no ads and no paywall, and it will stay that way. If you
            would like to help with the costs, you can leave a tip, but nothing
            depends on it.{" "}
            <Link href="/support" className={LINK}>
              Keep Myrtle free
            </Link>
          </p>
        </Section>
      </article>
    </SideSketch>
  );
}
