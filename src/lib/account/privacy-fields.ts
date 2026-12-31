/**
 * What an account stores, in the privacy page's words (account-privacy-text).
 *
 * One line for every column of every table in public that the migrations in
 * supabase/migrations make, so the page names each one. privacy-fields.test.ts
 * reads the migrations and fails when a column has no line here, or a line
 * names a column that is gone: a new column can't ship without the page
 * saying what it holds.
 *
 * Supabase's own sign-in tables (auth.*) aren't ours to change; what they
 * keep is AUTH_STORES, said by hand.
 */
import { orList, SERVICE_NAME, shownServices } from "./service";

export const STORED: Record<string, string> = {
  "accounts.id": "a random number that stands for your account",
  "accounts.created_at": "when your account was made",
  "accounts.invite":
    "the invite code your account was opened with, if you had one",
  "accounts.idle_warned_at":
    "when we emailed you that your account had gone unused for 3 years, if we ever have",
  "accounts.idle_warn_tried_at":
    "when we last tried to send that email, so one that failed is tried again later",
  "accounts.last_session_at":
    "when you last used Myrtle signed in, kept after you sign out so the account isn't taken for unused",
  "progress.id": "the same number, tying your progress to your account",
  "progress.doc":
    "your progress: what you read, heard and marked, your highlights, saved echoes, reading plans, cards, stamps and awards",
  "progress.journal":
    "your notes and reflections, encrypted before they are stored with a key kept apart from them",
  "progress.settings":
    "your settings: pictures, translation, theme, reading settings and chosen narrators (never the name Myrtle greets you by, which stays on your device)",
  "progress.rev":
    "a count of saves, so two devices saving at once don't overwrite each other",
  "progress.bytes": "how big your copy is, to hold it under the cap",
  "progress.updated_at": "when it last changed",
  "progress.window_at": "when your latest few minutes of saves began",
  "progress.window_writes":
    "how many saves came in those minutes, so a runaway device can't flood it",
};

/** What Supabase's sign-in keeps beside our tables. */
export const AUTH_STORES = `your email address, when you signed in, and which way you signed in (${orList(["an email link", ...shownServices().map((p) => SERVICE_NAME[p])])}), with the name or id that service gave us`;

/** The caps the page states; the test holds them to progress_caps(). */
export const CAPS = { reflection: 2000, note: 4000, bytes: 6_000_000 };

const n = (v: number) => v.toLocaleString("en-US");

export const CAPS_TEXT = `A reflection holds up to ${n(CAPS.reflection)} characters and a note up to ${n(CAPS.note)}; an account holds up to ${CAPS.bytes / 1_000_000} MB, far more than a year of daily reading needs.`;
