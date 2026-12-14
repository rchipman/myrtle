import type { Metadata } from "next";
import { canonical } from "@/lib/seo";
import Link from "@/components/myrtle/link";
import { FEEDBACK_EMAIL } from "@/lib/feedback";
import { LEGAL_LINK, LegalPage, type LegalSection } from "../legal-page";

export const metadata: Metadata = {
  title: "Terms",
  ...canonical("/terms"),
  description:
    "The plain terms for using Myrtle: free to use, what you may reuse, and what Myrtle does not promise.",
};

const L = (href: string, text: string) => (
  <Link href={href} className={LEGAL_LINK}>
    {text}
  </Link>
);

const SECTIONS: LegalSection[] = [
  {
    heading: "Using Myrtle",
    body: [
      "Myrtle is free for everyone, with no account. Please use it for reading, study and teaching, and don't try to break it, overload it or use it to harm others.",
    ],
  },
  {
    heading: "What you may reuse",
    body: [
      "The Berean Standard Bible text is in the public domain. The King James Version is in the public domain in most of the world; in the United Kingdom the Crown holds rights to it.",
      <>
        Myrtle&rsquo;s own writing is shared under Creative Commons Attribution
        4.0, so you may copy and adapt it if you credit Myrtle. Its code is
        under the MIT licence. Art, music, sounds and narration come from many
        sources under their own licences, listed on {L("/credits", "Credits")},{" "}
        {L("/sounds", "Sounds and music")} and {L("/sources", "Our sources")}.
      </>,
    ],
  },
  {
    heading: "What Myrtle is, and is not",
    body: [
      <>
        Myrtle&rsquo;s notes, summaries and guides were drafted with AI models
        and have not yet been reviewed by a Bible scholar. Some artwork is
        AI-generated and is listed on {L("/generated-art", "Generated art")}.
        Myrtle aims to be fair to different views, but it is a reading
        companion, not professional, legal, medical or pastoral advice.
      </>,
      <>
        If something is wrong or unfair, please {L("/report", "report it")} and
        we will correct it.
      </>,
    ],
  },
  {
    heading: "No promises",
    body: [
      "Myrtle is offered as it is, without warranties of any kind. Features may change or stop, and the site may sometimes be unavailable.",
      "Your progress lives in your own browser, so we cannot restore it if it is lost. Save it to a file from your Journey page if it matters to you.",
      "As far as the law allows, Myrtle and the people who make it are not liable for any loss that comes from using it or from relying on what it says.",
    ],
  },
  {
    heading: "Other websites",
    body: [
      "Myrtle links to other websites, such as maps, museums and source texts. We don't control them and aren't responsible for them.",
    ],
  },
  {
    heading: "Changes and contact",
    body: [
      <>
        We may update these terms; the date above shows the latest version. How
        we handle your information is on the {L("/privacy", "Privacy")} page.
        Questions go to{" "}
        <a href={`mailto:${FEEDBACK_EMAIL}`} className={LEGAL_LINK}>
          {FEEDBACK_EMAIL}
        </a>
        .
      </>,
    ],
  },
];

/** Terms (Rob, 2026-12-14). Plain words; Rob to have them checked before launch. */
export default function Page() {
  return (
    <LegalPage
      title="Terms"
      intro="Myrtle is free to use and built in good faith. These are the plain terms that come with it."
      updated="14 December 2026"
      sections={SECTIONS}
    />
  );
}
