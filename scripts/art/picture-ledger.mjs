// What every Gemini picture run cost and what came back
// (generation-budget-guard), one line a run in data/art/picture-ledger.jsonl,
// kept in git as the voicing ledger is. Both picture scripts write it, and
// scripts/gemini/budget.mjs counts it.
import { appendFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { IMAGE_TOKENS, pictureCost, priceOf } from "../gemini/prices.mjs";

export const PICTURES = "data/art/picture-ledger.jsonl";

const sum = (list, of) => list.reduce((a, x) => a + (of(x) ?? 0), 0);

/**
 * What one response cost: the tokens Gemini counted, else a 1K picture at
 * the day's price, or nothing where no picture came.
 */
export const responseCost = ({ model, service, usage, saved, when }) =>
  pictureCost({ model, service, usage, when }) ??
  (saved ? (IMAGE_TOKENS * priceOf(model, service, when).image) / 1e6 : 0);

/**
 * A run's line. `results` is one entry a picture asked for: { key, saved
 * (whether one came), usage (Gemini's usageMetadata) }. `batches` holds the
 * batch's name, or the ids of requests answered at once.
 */
export function pictureLine({
  date = new Date().toISOString(),
  pricedAt = date,
  item = null,
  model,
  service,
  batches,
  results,
  source,
}) {
  const usd = sum(results, (r) =>
    responseCost({ model, service, when: pricedAt, ...r }),
  );
  return {
    date,
    kind: "picture",
    item,
    model,
    service,
    batches,
    asked: results.length,
    saved: results.filter((r) => r.saved).map((r) => r.key),
    noImage: results.filter((r) => !r.saved).map((r) => r.key),
    inTokens: sum(results, (r) => r.usage?.promptTokenCount),
    outTokens: sum(
      results,
      (r) =>
        (r.usage?.candidatesTokenCount ?? 0) +
        (r.usage?.thoughtsTokenCount ?? 0),
    ),
    usd: Math.round(usd * 1e4) / 1e4,
    source,
  };
}

/** Adds a run's line to the ledger. */
export function appendPictures(line, file = PICTURES) {
  mkdirSync(path.dirname(file), { recursive: true });
  appendFileSync(file, JSON.stringify(line) + "\n");
  return line;
}
