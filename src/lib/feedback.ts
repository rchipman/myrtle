/**
 * Where readers send corrections (Rob, 2026-12-06): GitHub issues, or email
 * for readers without a GitHub account. The issue forms live in
 * .github/ISSUE_TEMPLATE; a field's id can be filled from the URL.
 * The address moved to Myrtle's own domain on 2026-12-11 (Rob); mail to it
 * reaches Rob only once forwarding on myrtlebible.org is set up.
 */
export const FEEDBACK_REPO = "rchipman/myrtle";
export const FEEDBACK_EMAIL = "feedback@myrtlebible.org";

/** An email to us with the same prompts as the content form. */
export function feedbackMailto(): string {
  const body = [
    "Which page? (its address or title)",
    "",
    "",
    "What does it say, and what should it say?",
    "",
    "",
    "Your sources, if you have any:",
    "",
  ].join("\n");
  const q = new URLSearchParams({ subject: "Myrtle: a correction", body });
  // Mail apps read "+" literally, so spaces must be %20.
  return `mailto:${FEEDBACK_EMAIL}?${q.toString().replace(/\+/g, "%20")}`;
}

/** A link that opens a new issue with one of our forms, fields filled in. */
export function issueUrl(
  template: "content" | "problem",
  fields: Record<string, string> = {},
): string {
  const q = new URLSearchParams({ template: `${template}.yml`, ...fields });
  return `https://github.com/${FEEDBACK_REPO}/issues/new?${q}`;
}
