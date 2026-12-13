/**
 * The reader can turn AI-assisted art off (Rob's family, 2026-12-07: some
 * people don't like it). The choice lives in the prefs (lib/prefs.ts, aiArt);
 * this inline script sets <html data-ai-art="off"> before first paint, so
 * AI art never flashes. (The old false, and the old three-way setting's
 * "off", both mean off; its "all" and "sketches" mean on.) Kept apart from prefs.ts so the root layout (a
 * server component) can import it without React hooks.
 *
 * What counts as AI art: everything under /art/portraits/, /art/marks/ and
 * /art/covers/sketch/ (see globals.css, "AI art off").
 */
export const PREFS_KEY = "myrtle-prefs";

export const aiArtBootScript = `(()=>{try{var p=JSON.parse(localStorage.getItem("${PREFS_KEY}")||"{}");if(p&&(p.aiArt===false||p.aiArt==="off"))document.documentElement.dataset.aiArt="off";}catch(e){}})();`;

/**
 * Hide artworks with nudity (Rob, 2026-12-08; lib/prefs.ts, hideNudity): sets
 * <html data-nudity="hide"> before first paint, so a tagged artwork never
 * flashes before its swap (see globals.css, "Hide artworks with nudity").
 */
export const nudityBootScript = `(()=>{try{var p=JSON.parse(localStorage.getItem("${PREFS_KEY}")||"{}");if(p&&p.hideNudity===true)document.documentElement.dataset.nudity="hide";}catch(e){}})();`;

/** Hides the notes on hard chapters before first paint, when turned off. */
export const hardNotesBootScript = `(()=>{try{var p=JSON.parse(localStorage.getItem("${PREFS_KEY}")||"{}");if(p&&p.hardNotes===false)document.documentElement.dataset.hardNotes="off";}catch(e){}})();`;

/**
 * Marked words (lib/prefs.ts, marks): sets <html data-marks="none|underline">
 * before first paint, so a reader who turned marks down never sees them flash
 * (see globals.css, "Marked words").
 */
export const glossBootScript = `(()=>{try{var p=JSON.parse(localStorage.getItem("${PREFS_KEY}")||"{}");if(p&&(p.marks==="none"||p.marks==="underline"))document.documentElement.dataset.marks=p.marks;}catch(e){}})();`;
