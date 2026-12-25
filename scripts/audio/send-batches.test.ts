import { describe, expect, it } from "vitest";
import { sendBatches } from "./send-batches.mjs";

describe("a voicing run's batches are named as they are sent", () => {
  it("names the batches already paid for when a later one is refused", async () => {
    const lines: string[] = [];
    const send = async (i: number) => {
      if (i === 2) throw new Error("429");
      return `batches/b${i}`;
    };
    await expect(
      sendBatches(
        4,
        send,
        (n: string[]) => `fetch ${n.join(" ")}`,
        (l: string) => lines.push(l),
      ),
    ).rejects.toThrow("429");
    expect(lines).toContain("fetch batches/b0 batches/b1");
  });

  it("returns every name when all go", async () => {
    const names = await sendBatches(
      2,
      async (i: number) => `batches/b${i}`,
      () => "",
      () => {},
    );
    expect(names).toEqual(["batches/b0", "batches/b1"]);
  });
});
