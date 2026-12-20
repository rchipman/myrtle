/**
 * Reader progress: what's been read, quiz answers, spaced review, streaks,
 * XP, stations and awards. Stored in this browser only (localStorage,
 * `myrtle-progress-2`), as records ready to sync: see
 * docs/plans/sync-design.md.
 *
 * Writing (client only):
 *   recordIdeaRead(idea, book)        credit a read (useReadCredit calls it)
 *   recordQuizAnswer({quiz, q, book, idea?, choice, correct})
 *   recordView({kind, id, title, href})
 *   markSeen(keys), combineProgress(state), replaceProgress(state), undoImport()
 * Reading:
 *   useProgress()                     state, or null before hydration
 *   useToday(), useJourney(data)      derived summary, or null before hydration
 *   useReadCredit(ref, idea, book)    counts reading time, returns credited-today
 *   dueReviews(today?), lastViewed()  snapshots outside React
 *   exportProgress(), parseImportFile(text)
 * Rules (pure, tested): see rules.ts.
 *
 * Hooks are exported from "@/lib/progress/hooks" so this module stays usable
 * from server code and tests without React.
 */
export * from "./dates";
export * from "./model";
export * from "./rules";
export * from "./store";
