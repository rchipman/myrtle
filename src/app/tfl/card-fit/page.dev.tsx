import type { Metadata } from "next";
import { FixedFace } from "@/components/progress/card-face";
import { displayFace } from "@/lib/card-faces";
import { cardFaces } from "@/lib/content/site-content";

export const metadata: Metadata = {
  title: "Card fit",
  robots: { index: false },
};

/**
 * Every key-idea card at the grid size (240 px), the ones whose text does not
 * fit ringed red and marked data-fit="no" (key-idea-flip: every idea checked
 * to fit). `scripts/check/card-fit.mjs` reads the marks. Dev only.
 */
export const instant = false;

export default function Page() {
  const faces = cardFaces().map(displayFace);
  return (
    <main className="mx-auto max-w-6xl p-4">
      <h1 className="font-ui text-lg">Card fit ({faces.length} cards)</h1>
      <div className="mt-4 flex flex-wrap gap-3">
        {faces.map((f) => (
          <div key={`${f.book}/${f.idea}`} data-card={`${f.book}/${f.idea}`}>
            <FixedFace face={f} width={240} showOverflow heading="h2" />
          </div>
        ))}
      </div>
    </main>
  );
}
