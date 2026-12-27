// What Gemini charges Myrtle, by date (generation-budget-guard).
//
// Every figure is US dollars a million tokens from Google's pricing page,
// read on READ. A price that changes gets a new row with the day it starts;
// the old row stays, so a past run keeps the price it was paid at. A model
// with no row here is refused by the budget guard: add its row first.

export const SOURCE = "https://ai.google.dev/gemini-api/docs/pricing";
export const READ = "2026-12-27";

/** Gemini Flash TTS: 25 audio tokens a second of speech. */
export const AUDIO_TOKENS_PER_SEC = 25;
/** A picture at 1K, the size every Myrtle script asks for. */
export const IMAGE_TOKENS = 1120;

/**
 * Prices by model and service, oldest first. `from` is the first day (UTC) a
 * price holds. `in` is text and pictures sent, `text` the words and thinking
 * that come back with a picture, `audio` and `image` what is asked for.
 */
export const PRICES = {
  "gemini-3.8-flash-tts": {
    batch: [
      { from: "2026-01-01", in: 0.25, audio: 4.5 },
      { from: "2027-01-01", in: 0.5, audio: 9 },
    ],
    standard: [
      { from: "2026-01-01", in: 0.5, audio: 9 },
      { from: "2027-01-01", in: 1, audio: 18 },
    ],
  },
  "gemini-3.1-flash-image": {
    // the page lists no Batch price for this model, so a batch is counted at
    // the standard one: December 2026's bill came to about that, $0.07 each
    batch: [{ from: "2026-01-01", in: 0.5, text: 3, image: 60 }],
    standard: [{ from: "2026-01-01", in: 0.5, text: 3, image: 60 }],
  },
  "gemini-3.1-flash-lite-image": {
    batch: [{ from: "2026-01-01", in: 0.125, text: 0.75, image: 15 }],
    standard: [{ from: "2026-01-01", in: 0.25, text: 1.5, image: 30 }],
  },
};

/**
 * A model's price on a day. The preview name of a model is billed as the
 * model. Throws on a model or a day with no price.
 * @param {string} model
 * @param {"batch" | "standard"} service
 * @param {string | number | Date} [when]
 * @returns {{ from: string, in: number, audio?: number, image?: number, text?: number }}
 */
export function priceOf(model, service, when = new Date()) {
  const day = new Date(when).toISOString().slice(0, 10);
  const rows = PRICES[model.replace(/-preview$/, "")]?.[service] ?? [];
  const row = rows.findLast((r) => r.from <= day);
  if (!row)
    throw new Error(
      `No ${service} price for ${model} on ${day}: add it to scripts/gemini/prices.mjs from ${SOURCE}`,
    );
  return row;
}

/** A second of speech, in dollars. */
export const usdPerSec = (when, model, service = "batch") =>
  (AUDIO_TOKENS_PER_SEC * priceOf(model, service, when).audio) / 1e6;

/** A batch may run up to a day after it is sent: price it at the day it ends. */
const DAY = 24 * 60 * 60 * 1000;
export const batchEnds = (now = Date.now()) => new Date(Number(now) + DAY);

/** What the words and thinking beside a picture are allowed, in tokens. */
const TEXT_TOKENS = 1000;

/** What one picture will cost: its prompt, its references and the picture. */
export function pictureEstimate({ model, service, prompt, refs, when }) {
  const p = priceOf(model, service, when);
  // about 4 letters a token; a reference is counted as a 1K picture
  const sent = prompt.length / 4 + refs * IMAGE_TOKENS;
  return (sent * p.in + TEXT_TOKENS * p.text + IMAGE_TOKENS * p.image) / 1e6;
}

/**
 * What a picture's response cost, from the tokens Gemini counted; null when
 * it counted none.
 */
export function pictureCost({ model, service, usage, when }) {
  if (usage?.candidatesTokenCount == null) return null;
  const p = priceOf(model, service, when);
  const out = usage.candidatesTokenCount;
  const split = usage.candidatesTokensDetails;
  // with no split, all of it is counted as picture, the dearer kind
  const image = split
    ? split
        .filter((d) => d.modality === "IMAGE")
        .reduce((a, d) => a + (d.tokenCount ?? 0), 0)
    : out;
  const text = Math.max(0, out - image) + (usage.thoughtsTokenCount ?? 0);
  return (
    ((usage.promptTokenCount ?? 0) * p.in + text * p.text + image * p.image) /
    1e6
  );
}
