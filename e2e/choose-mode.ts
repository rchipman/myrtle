import type { Page } from "@playwright/test";

/**
 * Start the reader with a mode already chosen. With none chosen the first
 * checkpoint offers the choice (narration-quiz-invite), so a spec that goes
 * through the questions, or through the narration past them, says which.
 */
export async function chooseMode(page: Page, mode: "scholar" | "explorer") {
  await page.addInitScript((m) => {
    const key = "myrtle-progress-2";
    if (localStorage.getItem(key)) return;
    localStorage.setItem(
      key,
      JSON.stringify({ v: 2, mode: { mode: m, at: 1, seq: 1 } }),
    );
  }, mode);
}
