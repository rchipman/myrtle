/**
 * Build only a few pages of each kind ahead of time (2026-12-10). The free
 * Vercel build has one worker and a time limit, and building all ~2,900
 * pages ran past it. Every other page is made on its first visit and then
 * cached (ISR with Cache Components), so readers see no difference.
 */
export const PRERENDER_EACH = 3;

export const prerenderFew = <T>(params: T[]): T[] =>
  params.slice(0, PRERENDER_EACH);
