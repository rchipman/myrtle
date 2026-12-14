/**
 * Whether a modal is open over the page (the passport, a dialog): page-wide
 * keys (arrows turning a step or the road, letters answering a question) are
 * its alone while it is (Rob, 2026-12-13: the arrows turned the passport's
 * page and the step's at once).
 */
export function modalOpen(): boolean {
  return (
    typeof document !== "undefined" &&
    document.querySelector('[aria-modal="true"], dialog[open]') !== null
  );
}
