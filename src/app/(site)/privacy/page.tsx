import type { Metadata } from "next";
import { canonical } from "@/lib/seo";
import Link from "@/components/myrtle/link";
import { FEEDBACK_EMAIL } from "@/lib/feedback";
import { accountsOn, accountsOpen } from "@/lib/account/flag";
import { AUTH_STORES, CAPS_TEXT, STORED } from "@/lib/account/privacy-fields";
import { orList, SERVICE_NAME, shownServices } from "@/lib/account/service";
import { LEGAL_LINK, LegalPage, type LegalSection } from "../legal-page";

export const metadata: Metadata = {
  title: "Privacy",
  ...canonical("/privacy"),
  description:
    "What Myrtle keeps, where it keeps it, and who else sees anything: in short, your reading stays on your device.",
};

const MAIL = (
  <a href={`mailto:${FEEDBACK_EMAIL}`} className={LEGAL_LINK}>
    {FEEDBACK_EMAIL}
  </a>
);

/** The sign-in services on show; each brings its own sentence. */
const SHOWS = shownServices();

/** Where the download is: Account takes its place where sign-in is open. */
const DOWNLOAD_PLACE = !accountsOn
  ? "Your progress file"
  : accountsOpen
    ? "Account"
    : "Your progress file (or Account, if sign-in is open to you)";

/** The page's sections, with accounts set up (on) or not. */
function sections(ON: boolean): LegalSection[] {
  return [
    {
      heading: "Your reading stays on your device",
      body: [
        ON
          ? "You never need an account. Unless you choose to sign in, your progress, highlights, notes, reflections, saved echoes, awards and settings are kept in your browser's own storage on your device. They are never sent to us, and we cannot see them."
          : "Myrtle has no accounts. Your progress, highlights, notes, reflections, saved echoes, awards and settings are kept in your browser's own storage on your device. They are never sent to us, and we cannot see them.",
        `${ON ? "Without an account, because" : "Because"} they live only in your browser, clearing your browser data removes them, and they do not move between devices on their own. From Settings, under ${DOWNLOAD_PLACE}, you can download them to a file and import it on another device. The file is plain text that anyone who opens it can read, notes and reflections included, so keep it as you would a private journal. Your settings are not in the file.`,
      ],
    },
    {
      heading: "What our host sees",
      body: [
        "Myrtle is hosted by Vercel. Like any website host, Vercel's servers receive your IP address and basic browser details when your browser asks for a page, and keep them briefly in server logs to run and protect the service.",
        "We use Vercel Web Analytics and Speed Insights to count page visits and see how fast pages load. They set no cookies and do not follow you across other websites. We see totals, such as how many people opened a page, never who you are.",
        "Web Analytics also counts a few moments, each a bare count with fixed labels and nothing about you: a chapter finished (read, listened or marked, in BSB or KJV), a reading started (Old or New Testament), a sound layer turned off (music or the sound of the scene), a progress file exported or imported, the last part of a Path step shown (which path and step), the Bible text switched, Atlas Watch started, an echo saved (the count only, never your note), a book test taken (passed or not) and the Ko-fi click below. No count carries your name, your notes or anything you wrote.",
      ],
    },
    {
      heading: "Other services your browser may contact",
      body: [
        "The Atlas map draws its map tiles from OpenFreeMap and its hill shading from a public elevation dataset on Amazon Web Services. Those services receive your IP address when the map loads, as any website you visit would.",
        "Links that leave Myrtle, such as Google Maps views of a place or the GitHub forms on the Report a problem page, take you to those sites, and their own privacy policies apply there.",
        <>
          When you press the Ko-fi button on the{" "}
          <Link href="/support" className={LEGAL_LINK}>
            Keep Myrtle free
          </Link>{" "}
          page, Web Analytics counts one click, named kofi_click, with nothing
          about you attached except which page sent you there (the Keep Myrtle
          free page, a finished book or a walked path). If you leave a tip,
          Ko-fi and its payment providers handle it under their own privacy
          policy; we see only what Ko-fi shows us, such as the name and message
          you choose to give.
        </>,
      ],
    },
    // Only while accounts are set up (account-signin, account-privacy-text). Each
    // field comes from STORED, which privacy-fields.test.ts holds to the
    // migrations, so a new column can't ship without its line here.
    ...(ON
      ? [
          {
            heading: "If you choose to sign in",
            body: [
              `Signing in is never needed, and accounts are for readers 13 and over.${accountsOpen ? "" : " For now, accounts are by invitation."} If you sign in, your progress, notes, reflections and settings are kept with your account, so they follow you to every device you sign in on.`,
              `Supabase holds accounts for us, on servers in the United States (Amazon Web Services' us-east-1 region, in Northern Virginia). With yours it keeps ${AUTH_STORES}. In Myrtle's own tables it keeps ${Object.values(STORED).join("; ")}. Supabase also encrypts everything it stores, on disk and in its backups. ${CAPS_TEXT}`,
              [
                SHOWS.includes("google") &&
                  "Signing in with Google tells Google that you use Myrtle and gives us your name and email address from it.",
                SHOWS.includes("apple") &&
                  "Signing in with Apple tells Apple that you use Myrtle and gives us an email address and an id for you that only Myrtle sees, not your name; if you choose Hide My Email, Apple gives us a private address that forwards to yours, and we never see your own.",
                SHOWS.length > 0 &&
                  `No ${orList(SHOWS.map((p) => SERVICE_NAME[p]))} code runs on Myrtle's pages.`,
                "A sign-in link by email is sent through Resend, which sees your email address to deliver it.",
              ]
                .filter(Boolean)
                .join(" "),
              "You can download your progress, notes and reflections to a file at any time from Settings, under Account. Delete my account, in the same place, removes your account and everything it keeps at once. Signing out leaves your progress in this browser as it is.",
              "We keep your account until you delete it. If you don't sign in for 3 years, we email you a warning, and 30 days later we delete the account and everything it keeps, unless you sign in before then.",
              <>
                We don&rsquo;t knowingly keep an account for anyone under 13. If
                you are a parent and find that your child has one, write to{" "}
                {MAIL} and we will delete it.
              </>,
            ],
          },
        ]
      : []),
    {
      heading: "When you write to us",
      body: [
        <>
          If you email {MAIL} or open a report on GitHub, we receive what you
          send, including your email address or GitHub name. We use it only to
          answer you and fix what you reported, and we do not add you to any
          list.
        </>,
      ],
    },
    {
      heading: "What we never do",
      body: [
        ON
          ? "No advertising, no selling or sharing your data, no tracking cookies and no profiles of readers. Unless you sign in, we never collect your notes, highlights or anything else you write in Myrtle; if you do, we keep them only to carry them between your devices, and never read them."
          : "No advertising, no selling or sharing your data, no tracking cookies and no profiles of readers. We never collect your notes, highlights or anything else you write in Myrtle.",
        ON
          ? "Without an account Myrtle collects no personal information from anyone, children included, so families can use it freely."
          : "Myrtle does not knowingly collect personal information from anyone, children included, so families can use it freely.",
      ],
    },
    {
      heading: "Your choices and questions",
      body: [
        <>
          You can delete everything Myrtle keeps at any time by clearing this
          site&rsquo;s data in your browser
          {ON ? " and, if you signed in, with Delete my account" : ""}. For any
          question about privacy, or to ask about something you sent us, write
          to {MAIL}.
        </>,
        <>
          If this page changes, the date above changes with it. See also the{" "}
          <Link href="/terms" className={LEGAL_LINK}>
            Terms
          </Link>
          .
        </>,
      ],
    },
  ];
}

/** Privacy (Rob, 2026-12-14). Only what Myrtle does today; new counts land here first. */
function Privacy({ on }: { on: boolean }) {
  return (
    <LegalPage
      title="Privacy"
      intro={
        on
          ? "Myrtle is built to know as little about you as possible. Unless you sign in, your reading stays on your device; we only see how many people visit."
          : "Myrtle is built to know as little about you as possible. Your reading stays on your device; we only see how many people visit."
      }
      updated={on ? "30 December 2026" : "14 December 2026"}
      sections={sections(on)}
    />
  );
}

/**
 * With accounts off the page reads as it always has (account-privacy-text).
 * Once they are set up, by invitation included, every visitor reads what an
 * account keeps, in the page's own HTML (privacy-page-names-sign-in): Google
 * reads this page before it approves the sign-in screen, and a reader can
 * know what an account keeps before they are invited to one.
 */
export default function Page() {
  return <Privacy on={accountsOn} />;
}
