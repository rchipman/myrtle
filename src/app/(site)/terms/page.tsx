import type { Metadata } from "next";
import { canonical } from "@/lib/seo";
import Link from "@/components/myrtle/link";
import { FEEDBACK_EMAIL } from "@/lib/feedback";
import { accountsOn } from "@/lib/account/flag";
import { SignInOnly } from "@/components/account/sign-in-only";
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

const MAIL = (
  <a href={`mailto:${FEEDBACK_EMAIL}`} className={LEGAL_LINK}>
    {FEEDBACK_EMAIL}
  </a>
);

/** The page's sections, with sign-in showing (on) or not. */
function sections(ON: boolean): LegalSection[] {
  return [
    {
      heading: "Using Myrtle",
      body: [
        `Myrtle is free for everyone, ${ON ? "with no account needed" : "with no account"}. Please use it for reading, study and teaching, and don't try to break it, overload it or use it to harm others.`,
      ],
    },
    ...(ON
      ? [
          {
            heading: "Accounts",
            body: [
              "An account is optional and free, and it is for readers 13 and over. It carries your progress, notes, reflections and settings between your devices; the Privacy page says exactly what it keeps and who handles it.",
              "Keep the email address or the account you sign in with safe: whoever can use it can open your Myrtle account. One account per person, please, and don't use it to store anything other than your reading.",
              "You can delete your account at any time from Settings, under Account, and everything it keeps goes with it. An account unused for 3 years is deleted after a warning email. We don't knowingly keep an account for anyone under 13: a parent who finds one can ask us to delete it at the address below. We may close an account that is used to break or overload Myrtle.",
              <>
                Sign-in is new and we may change or end it; if we end it, we
                will tell you first so you can download your progress. Questions
                go to {MAIL}.
              </>,
            ],
          },
        ]
      : []),
    {
      heading: "What you may reuse",
      body: [
        "The Berean Standard Bible text is in the public domain. The King James Version is in the public domain in most of the world; in the United Kingdom the Crown holds rights to it.",
        <>
          Myrtle&rsquo;s own writing is shared under Creative Commons
          Attribution 4.0, so you may copy and adapt it if you credit Myrtle.
          Its code is under the MIT licence. Art, music, sounds and narration
          come from many sources under their own licences, listed on{" "}
          {L("/credits", "Credits")}, {L("/sounds", "Sounds and music")} and{" "}
          {L("/sources", "Our sources")}.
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
          If something is wrong or unfair, please {L("/report", "report it")}{" "}
          and we will correct it.
        </>,
      ],
    },
    {
      heading: "No promises",
      body: [
        "Myrtle is offered as it is, without warranties of any kind. Features may change or stop, and the site may sometimes be unavailable.",
        ON
          ? "Unless you sign in, your progress lives in your own browser, so we cannot restore it if it is lost. Save it to a file from your Journey page if it matters to you; an account keeps a copy, but is no backup we promise to restore."
          : "Your progress lives in your own browser, so we cannot restore it if it is lost. Save it to a file from your Journey page if it matters to you.",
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
          We may update these terms; the date above shows the latest version.
          How we handle your information is on the {L("/privacy", "Privacy")}{" "}
          page. Questions go to {MAIL}.
        </>,
      ],
    },
  ];
}

/** Terms (Rob, 2026-12-14). Plain words; Rob to have them checked before launch. */
function Terms({ on }: { on: boolean }) {
  return (
    <LegalPage
      title="Terms"
      intro="Myrtle is free to use and built in good faith. These are the plain terms that come with it."
      updated={on ? "20 December 2026" : "14 December 2026"}
      sections={sections(on)}
    />
  );
}

/**
 * With sign-in off the page reads as it always has (account-privacy-text).
 * While accounts are set up, the browser picks: a reader with sign-in open
 * here (to all, or by an invite code) reads the Accounts section.
 */
export default function Page() {
  if (!accountsOn) return <Terms on={false} />;
  return (
    <SignInOnly otherwise={<Terms on={false} />}>
      <Terms on />
    </SignInOnly>
  );
}
