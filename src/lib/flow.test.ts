import { describe, expect, it } from "vitest";
import { FLOW_CHANGE, releaseFlow } from "./flow";

describe("a flow target that goes away (flow-clear-on-unmount)", () => {
  it("takes every mark off and tells the session", () => {
    const attrs = new Set([
      "data-flow",
      "data-flow-more",
      "data-flow-wait",
      "data-flow-back",
      "data-flow-label",
      "data-flow-sub",
      "data-flow-at",
      "data-flow-count",
    ]);
    const heard: string[] = [];
    releaseFlow(
      { removeAttribute: (n: string) => void attrs.delete(n) },
      {
        dispatchEvent: (e: Event) => (heard.push(e.type), true),
      },
    );
    expect([...attrs]).toEqual([]);
    expect(heard).toEqual([FLOW_CHANGE]);
  });
});
