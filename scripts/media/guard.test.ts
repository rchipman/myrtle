import { describe, expect, it } from "vitest";
import { TAG, currentRules, guardRules, merge } from "./guard.mjs";
import { mediaOrigins } from "./origins.mjs";

const host = "media.myrtlebible.org";

describe("media guard rules", () => {
  const rules = guardRules(host, ["https://myrtlebible.org"]);

  it("refuses only other sites, never an empty Referer", () => {
    const e = rules.http_request_firewall_custom.expression;
    expect(e).toBe(
      '(http.host eq "media.myrtlebible.org" and http.referer ne "" and not (starts_with(http.referer, "https://myrtlebible.org/")))',
    );
  });

  it("limits audio per visitor within the Free plan's window, not art", () => {
    const r = rules.http_ratelimit;
    // the Free plan lets a rate limit read the path only
    expect(r.expression).toBe(
      '(starts_with(http.request.uri.path, "/audio/"))',
    );
    expect(r.ratelimit).toMatchObject({
      characteristics: ["ip.src", "cf.colo.id"],
      period: 10,
      mitigation_timeout: 10,
    });
  });

  it("replaces its own rule and keeps everyone else's", () => {
    const existing = [
      {
        id: "1",
        description: `${TAG} old`,
        expression: "x",
        action: "block",
        version: "3",
      },
      {
        id: "2",
        description: "Rob's rule",
        expression: "y",
        action: "log",
        version: "1",
      },
    ];
    const out = merge(existing, rules.http_request_firewall_custom);
    expect(out).toEqual([
      { id: "2", description: "Rob's rule", expression: "y", action: "log" },
      rules.http_request_firewall_custom,
    ]);
    expect(merge(undefined, rules.http_ratelimit)).toEqual([
      rules.http_ratelimit,
    ]);
  });

  it("takes extra origins from the setting and refuses a non-origin", () => {
    expect(
      mediaOrigins({ MEDIA_EXTRA_ORIGINS: "https://mac.example.ts.net/" }),
    ).toContain("https://mac.example.ts.net");
    // as a browser writes it, or the exact matches miss it
    expect(
      mediaOrigins({ MEDIA_EXTRA_ORIGINS: "https://Review.Example.org:443" }),
    ).toContain("https://review.example.org");
    for (const bad of [
      "https://x.org/path",
      "https://*.example.org",
      "https://a&b.example.org",
    ])
      expect(() => mediaOrigins({ MEDIA_EXTRA_ORIGINS: bad })).toThrow();
  });

  it("starts a phase empty only when Cloudflare says it has none", () => {
    expect(currentRules(404, null)).toEqual([]);
    const rules = [{ id: "1" }];
    expect(currentRules(200, { result: { rules } })).toBe(rules);
    for (const reply of [null, {}, { result: {} }, { result: { rules: null } }])
      expect(currentRules(200, reply)).toBeNull();
    expect(currentRules(500, { result: { rules } })).toBeNull();
  });
});
