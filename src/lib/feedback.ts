/**
 * Where readers send corrections: GitHub issues (Rob, 2026-12-06). The forms
 * live in .github/ISSUE_TEMPLATE; a field's id can be filled from the URL.
 */
export const FEEDBACK_REPO = "rchipman/myrtle";

/** A link that opens a new issue with one of our forms, fields filled in. */
export function issueUrl(
  template: "content" | "problem",
  fields: Record<string, string> = {},
): string {
  const q = new URLSearchParams({ template: `${template}.yml`, ...fields });
  return `https://github.com/${FEEDBACK_REPO}/issues/new?${q}`;
}
