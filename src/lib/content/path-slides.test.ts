import { readFileSync } from "node:fs";
import { unrespell } from "@/lib/pronounce";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { curl } from "@/lib/curly";
import { isValidRef } from "@/lib/bible/reference";
import { readAlongCards } from "@/lib/idea-cards";
import { isWorkQuote } from "./schema";
import { findSession, visiblePath } from "./paths";
import { stepReadings, stopScript, type NarrationPart } from "./stop-narration";

/**
 * path-slides-follow-narration: a narrated stop's slides follow its script.
 * The Whole Story first (Rob: "start with the whole story"); the other paths
 * follow in narration-polish-rollout.
 */
const PATH = "whole-story";

function stops() {
  const p = visiblePath(PATH)!;
  return [...p.sessions, ...(p.sideStops ?? [])].map((s) => {
    const { session } = findSession(s.id)!;
    const ideas = session.ideaViews;
    const script = stopScript({
      path: PATH,
      stop: s.id,
      arcEnds: false,
      last: false,
      ideas: ideas.map((k) => ({
        id: k.id,
        verses: k.verses,
        whereToRead: k.whereToRead,
        quotes: k.quotes.flatMap((q) =>
          !isWorkQuote(q) && isValidRef(q.ref) ? [q.ref] : [],
        ),
      })),
      seeRef: session.seeIt?.ref,
    })!;
    // each Read step's deck as the page lays it out
    const decks = ideas.map((k) =>
      readAlongCards(
        {
          body: k.body,
          quotes: k.quotes.map((q) =>
            isWorkQuote(q) || !isValidRef(q.ref) ? null : q.ref,
          ),
          verses: k.verses,
        },
        stepReadings(script[`read-${ideas.indexOf(k) + 1}`]),
        { further: false },
      ),
    );
    return { id: s.id, seeRef: session.seeIt?.ref, script, decks, ideas };
  });
}

const verseParts = (parts: NarrationPart[]) =>
  parts.filter(
    (p): p is Extract<NarrationPart, { kind: "verses" }> => p.kind === "verses",
  );

// reads the whole content tree on first call: slow when the machine is busy
describe(
  "The Whole Story's slides follow its narration",
  { timeout: 30_000 },
  () => {
    const all = stops();

    it("shows every reading on the step that reads it, every verse on its card", () => {
      const missing: string[] = [];
      let read = 0;
      for (const { id, seeRef, script, decks } of all)
        for (const [step, parts] of Object.entries(script)) {
          // the verse blocks the page shows on this step
          const shown = new Set<string>(
            step === "where"
              ? stepReadings(script.where).map((r) => `verse:${r}`)
              : step === "see-it"
                ? seeRef
                  ? [`verse:${seeRef}`]
                  : []
                : step.startsWith("read-")
                  ? decks[Number(step.slice(5)) - 1].flatMap((c) =>
                      c.kind === "verse" ? [`verse:${c.ref}`] : [],
                    )
                  : [],
          );
          // a lead-in is printed on its reading's slide (mock B)
          for (const p of parts)
            if (p.kind === "clip" && p.at?.startsWith("lead:")) {
              read++;
              if (!shown.has(`verse:${p.at.slice(5)}`))
                missing.push(`${id} ${step} ${p.at}`);
            }
          for (const v of verseParts(parts)) {
            read++;
            if (!v.at || !shown.has(v.at))
              missing.push(`${id} ${step} ${v.ref}`);
            for (const t of v.times ?? [])
              if (t.at !== undefined || !t.words?.length)
                missing.push(`${id} ${step} ${v.ref} verse ${t.v}`);
          }
        }
      expect(missing).toEqual([]);
      // the road's 186 readings and the side stops', so nothing passes empty
      expect(read).toBeGreaterThanOrEqual(186);
    });

    it("reads each See it caption as written, opening on the place (where-it-happened-leadin)", () => {
      const clips = JSON.parse(
        readFileSync("data/audio/narration/whole-story.json", "utf8"),
      ) as Record<string, { text: string }>;
      const off: string[] = [];
      let seen = 0;
      for (const s of [
        ...visiblePath(PATH)!.sessions,
        ...(visiblePath(PATH)!.sideStops ?? []),
      ]) {
        const see = findSession(s.id)!.session.seeIt;
        const caption = see?.caption;
        if (!caption) continue;
        seen++;
        // as the page shows it, its apostrophes curled (lib/curly)
        if (curl(unrespell(clips[`${s.id}/see-it`]?.text ?? "")) !== caption)
          off.push(s.id);
        // a lead-in is full sentences naming the place the chip names
        const name = see.place
          ? (
              JSON.parse(
                readFileSync(`content/places/${see.place}.json`, "utf8"),
              ) as { name: string }
            ).name
          : "";
        if (
          !/[.!?]$/.test(caption) ||
          !caption.toLowerCase().includes(name.toLowerCase())
        )
          off.push(`${s.id} (no lead-in naming ${name})`);
      }
      expect(off).toEqual([]);
      expect(seen).toBe(38);
    });

    it("shows no paragraph's own verse on a stop's idea cards (path-idea-card-verses)", () => {
      const shown: string[] = [];
      let paired = 0;
      for (const { id, decks, ideas } of all)
        decks.forEach((deck, i) => {
          for (const c of deck)
            if (c.kind === "body" && ideas[i].verses?.[c.index]) {
              paired++;
              if (!c.bare) shown.push(`${id} ${ideas[i].id} ${c.index}`);
            }
        });
      expect(shown).toEqual([]);
      // the Whole Story's paired ideas, so nothing passes empty
      expect(paired).toBeGreaterThan(40);
    });

    it("turns each deck on only: its cards in the order the script reads them", () => {
      const back: string[] = [];
      // a reading's card holds its lead-in and its verses
      const card = (at: string) => at.replace(/^lead:/, "verse:");
      for (const { id, script } of all) {
        // Where we are: the opening's slide, then a slide per reading
        const where = stepReadings(script.where).map((r) => `verse:${r}`);
        let at = 0;
        for (const p of script.where ?? []) {
          if (p.kind === "pause" || !p.at) continue;
          const n = where.indexOf(card(p.at)) + 1;
          if (n < at) back.push(`${id} where ${p.at}`);
          else at = n;
        }
      }
      for (const { id, script, decks } of all)
        decks.forEach((deck, i) => {
          const step = `read-${i + 1}`;
          const bodies = deck.flatMap((c, n) => (c.kind === "body" ? [n] : []));
          let at = 0;
          for (const p of script[step] ?? []) {
            if (p.kind === "pause" || !p.at) continue;
            // the idea's clip reads its paragraphs through, first to last
            const cards =
              p.at === "idea"
                ? bodies
                : deck.flatMap((c, n) =>
                    c.kind === "verse" && `verse:${c.ref}` === card(p.at!)
                      ? [n]
                      : [],
                  );
            if (!cards.length || cards[0] < at)
              back.push(`${id} ${step} ${p.at}`);
            else at = cards.at(-1)!;
          }
        });
      expect(back).toEqual([]);
    });
  },
);
