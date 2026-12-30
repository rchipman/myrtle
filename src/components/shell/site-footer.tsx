import Link from "@/components/myrtle/link";
import { MyrtleMarkSmall } from "@/components/myrtle/brand";
import { cn } from "@/lib/cn";
import { CONTAINER } from "@/lib/ui";
import { MAIN_PATH } from "@/lib/path-href";
import { visiblePath } from "@/lib/content/paths";
import { accountsOn } from "@/lib/account/flag";
import { SignInOnly } from "@/components/account/sign-in-only";

/**
 * Two rows, in order of use to a reader (Rob, 2026-12-14: "some are more
 * important than others, two rows?", then "rethink the footer order based on
 * importance to the reader"). First what helps while reading or checking:
 * the Glossary, where facts come from, how to report a mistake, who makes
 * Myrtle (About), how it is made, and keeping it free. Below, quieter: what is coming, the credits
 * pages for sounds and pictures, and the legal pages.
 */
const MAIN = [
  { href: "/glossary", label: "Glossary" },
  { href: "/sources", label: "Our sources" },
  { href: "/report", label: "Report a problem" },
  { href: "/about", label: "About" },
  { href: "/how-we-built-this", label: "How we built this" },
  { href: "/support", label: "Keep Myrtle free" },
];

const MORE = [
  { href: "/roadmap", label: "Roadmap" },
  { href: "/sounds", label: "Sounds and music" },
  { href: "/generated-art", label: "Generated art" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];

/** Your account, in Settings; only where sign-in shows (account-signin, account-invite-codes). */
const ACCOUNT = { href: "/journey/settings#account", label: "Account" };

/** Use with a group walks The Whole Story, so it shows only while the path does. */
const GROUPS = { href: "/groups", label: "Use with a group" };

export function SiteFooter() {
  const main = visiblePath(MAIN_PATH)
    ? [...MAIN.slice(0, -1), GROUPS, ...MAIN.slice(-1)]
    : MAIN;
  // Quiet, beside Privacy: Myrtle never asks a reader to sign in.
  return (
    <footer className="mt-(--space-7) border-t border-rule lg:mt-(--space-8)">
      <div className={cn(CONTAINER, "space-y-5 py-8")}>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <MyrtleMarkSmall size={24} />
          <ul className="flex flex-wrap gap-x-6 gap-y-2 font-ui text-sm text-ink">
            {main.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className="underline-offset-4 hover:underline"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-3 type-ui-caption text-ink-muted">
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {accountsOn && (
              <SignInOnly>
                <li>
                  <Link
                    href={ACCOUNT.href}
                    className="underline-offset-4 hover:text-ink hover:underline"
                  >
                    {ACCOUNT.label}
                  </Link>
                </li>
              </SignInOnly>
            )}
            {MORE.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className="underline-offset-4 hover:text-ink hover:underline"
                >
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <p>
            Myrtle, free for everyone. Code MIT; original writing{" "}
            <a
              className="underline underline-offset-2 hover:text-ink"
              href="https://creativecommons.org/licenses/by/4.0/"
              rel="license"
            >
              CC BY 4.0
            </a>
            . Scripture: Berean Standard Bible (public domain).
          </p>
        </div>
      </div>
    </footer>
  );
}
