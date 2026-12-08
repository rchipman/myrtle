/**
 * The reader can turn AI-assisted art off (Rob's family, 2026-12-07: some
 * people don't like it). The choice lives in the prefs (lib/prefs.ts, aiArt);
 * this inline script copies it to <html data-ai-art="off"> (or "sketches",
 * stand-ins only) before first paint, so AI art never flashes. Kept apart from prefs.ts so the root layout (a
 * server component) can import it without React hooks.
 *
 * What counts as AI art: everything under /art/portraits/, /art/scenes/,
 * /art/marks/ and /art/covers/ai/ (see globals.css, "AI art off").
 */
export const PREFS_KEY = "myrtle-prefs";

export const aiArtBootScript = `(()=>{try{var p=JSON.parse(localStorage.getItem("${PREFS_KEY}")||"{}");var v=p&&p.aiArt===false?"off":p&&p.aiArt;if(v==="off"||v==="sketches")document.documentElement.dataset.aiArt=v;}catch(e){}})();`;
