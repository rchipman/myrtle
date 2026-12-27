/**
 * Sends a voicing run's batches one at a time, naming each as it is made
 * (release-2-review-code, Low 7): a refusal part way (a 429 on the third)
 * still leaves the paid batches before it named, with the fetch line for
 * them, so a second submit never sends and pays for them again.
 *
 * `send(i)` makes batch i and returns its name; `then(names)` is the line
 * that fetches the named batches.
 */
export async function sendBatches(count, send, then, log = console.log) {
  const names = [];
  for (let i = 0; i < count; i++) {
    try {
      names.push(await send(i));
    } catch (e) {
      if (names.length) {
        log(
          `stopped at batch ${i + 1} of ${count}; ${names.length} already sent (paid), fetch them. Submit again sends only the rest (data/audio/voicing-sent.jsonl):`,
        );
        log(then(names));
      }
      throw e;
    }
    log(`sent ${names.at(-1)} (${i + 1} of ${count})`);
  }
  return names;
}
