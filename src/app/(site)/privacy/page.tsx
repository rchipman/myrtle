import type { Metadata } from "next";
import { canonical } from "@/lib/seo";
import Link from "@/components/myrtle/link";
import { FEEDBACK_EMAIL } from "@/lib/feedback";
import { accountsOn } from "@/lib/account/flag";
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

const SECTIONS: LegalSection[] = [
  {
    heading: "Your reading stays on your device",
    body: [
      `${accountsOn ? "You never need an account." : "Myrtle has no accounts."} Your progress, highlights, notes, reflections, saved echoes, awards and settings are kept in your browser's own storage on your device. They are never sent to us, and we cannot see them.`,
      "Because they live only in your browser, clearing your browser data removes them, and they do not move between devices on their own. From Settings, under Your progress file, you can download them to a file and import it on another device. The file is plain text that anyone who opens it can read, notes and reflections included, so keep it as you would a private journal. Your settings are not in the file.",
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
        free page, a finished book or a walked path). If you leave a tip, Ko-fi
        and its payment providers handle it under their own privacy policy; we
        see only what Ko-fi shows us, such as the name and message you choose to
        give.
      </>,
    ],
  },
  // Only while accounts are on (account-signin); account-privacy-text
  // writes the whole of what accounts store before they open.
  ...(accountsOn
    ? [
        {
          heading: "If you choose to sign in",
          body: [
            "Signing in is never needed. If you choose to, Myrtle keeps your account with Supabase, which stores your email address and when you signed in. Signing in with Google tells Google that you use Myrtle and gives us your name and email address from it. Signing in with Facebook does the same with Meta: Meta learns that you use Myrtle and gives us what you allow, your public profile (your name, profile picture and a number that identifies you to Myrtle alone) and your email address, which Supabase keeps with your account. We ask for nothing else, and no Facebook or Meta code runs on Myrtle's pages. Signing in with Apple tells Apple that you use Myrtle and gives us an email address and an id for you that only Myrtle sees, not your name; if you choose Hide My Email, Apple gives us a private address that forwards to yours, and we never see your own. No Apple code runs on Myrtle's pages either. A sign-in link by email is sent through Resend, which sees your email address to deliver it.",
            "Delete my account, in Settings under Account, removes your account and everything it keeps at once. Signing out leaves your progress in this browser as it is.",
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
        answer you and fix what you reported, and we do not add you to any list.
      </>,
    ],
  },
  {
    heading: "What we never do",
    body: [
      "No advertising, no selling or sharing your data, no tracking cookies and no profiles of readers. We never collect your notes, highlights or anything else you write in Myrtle.",
      "Myrtle does not knowingly collect personal information from anyone, children included, so families can use it freely.",
    ],
  },
  {
    heading: "Your choices and questions",
    body: [
      <>
        You can delete everything Myrtle keeps at any time by clearing this
        site&rsquo;s data in your browser. For any question about privacy, or to
        ask about something you sent us, write to {MAIL}.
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

/** Privacy (Rob, 2026-12-14). Only what Myrtle does today; new counts land here first. */
export default function Page() {
  return (
    <LegalPage
      title="Privacy"
      intro="Myrtle is built to know as little about you as possible. Your reading stays on your device; we only see how many people visit."
      updated="14 December 2026"
      sections={SECTIONS}
    />
  );
}
