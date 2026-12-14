/**
 * Build only one page of each kind ahead of time (2026-12-10), when the free
 * Vercel build ran past its time limit on all ~2,900 pages. Every other page
 * is made on its first visit and then cached (ISR with Cache Components).
 */
export const PRERENDER_EACH = 1;

export const prerenderFew = <T>(params: T[]): T[] =>
  params.slice(0, PRERENDER_EACH);

/**
 * The pages readers open most, all built ahead of time (2026-12-14, step 7
 * of docs/plans/performance.md): every book page and every book's first
 * chapter. Since step 2 a page takes well under a second to make, and the
 * team is on Pro, so these 132 pages fit in the build.
 */
export const prerenderPopular = <T>(params: T[]): T[] => params;
