import { describe, expect, it } from "vitest";
import { accountsConfig, accountsOn, accountsOrigin } from "./flag";
import { friendly, looksLikeEmail } from "./client";

const URL_ = "https://abc.supabase.co";
const KEY = "sb_publishable_x";

describe("the accounts switch", () => {
  it("is off in this build and the tests (no NEXT_PUBLIC_ACCOUNTS)", () => {
    expect(accountsOn).toBe(false);
    expect(accountsOrigin()).toBeNull();
  });

  it("is on only with the flag, a URL and a key", () => {
    expect(accountsConfig({ on: "1", url: URL_, key: KEY })).toEqual({
      url: URL_,
      key: KEY,
      open: true,
    });
    expect(accountsConfig({ on: "invite", url: URL_, key: KEY })).toEqual({
      url: URL_,
      key: KEY,
      open: false,
    });
    expect(accountsConfig({ url: URL_, key: KEY })).toBeNull();
    expect(accountsConfig({ on: "true", url: URL_, key: KEY })).toBeNull();
    expect(accountsConfig({ on: "1", key: KEY })).toBeNull();
    expect(accountsConfig({ on: "1", url: URL_ })).toBeNull();
  });

  it("takes https, or http only on this Mac, and keeps the origin alone", () => {
    expect(
      accountsConfig({ on: "1", url: "http://abc.supabase.co", key: KEY }),
    ).toBeNull();
    expect(
      accountsConfig({ on: "1", url: "http://127.0.0.1:54321", key: KEY })?.url,
    ).toBe("http://127.0.0.1:54321");
    expect(
      accountsConfig({ on: "1", url: `${URL_}/rest/v1/`, key: KEY })?.url,
    ).toBe(URL_);
    expect(accountsConfig({ on: "1", url: "not a url", key: KEY })).toBeNull();
    expect(accountsOrigin({ url: URL_, key: KEY, open: true })).toBe(URL_);
  });
});

describe("sign-in words", () => {
  it("checks an email address plainly", () => {
    expect(looksLikeEmail(" ruth@example.org ")).toBe(true);
    expect(looksLikeEmail("ruth@example")).toBe(false);
    expect(looksLikeEmail("ruth example.org")).toBe(false);
  });

  it("turns Supabase's messages into Myrtle's", () => {
    expect(friendly("Email link is invalid or has expired")).toMatch(
      /expired or was already used/,
    );
    expect(
      friendly(
        "invalid request: both auth code and code verifier should be non-empty",
      ),
    ).toMatch(/same browser/);
    expect(friendly("Email rate limit exceeded")).toMatch(/Too many/);
    expect(friendly("Failed to fetch")).toMatch(/couldn't reach/);
    expect(friendly("something new")).toMatch(/Something went wrong/);
  });
});
