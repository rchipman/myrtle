import { describe, expect, it } from "vitest";
import { ACCOUNT_OFFER_KEY, shouldOfferAccount } from "./offer";

const base = {
  available: true,
  signedIn: false,
  awardsEarned: 1,
  chaptersRead: 0,
  seen: {},
};

describe("the account offer", () => {
  it("shows once a reader with sign-in open has real progress", () => {
    expect(shouldOfferAccount(base)).toBe(true);
    expect(
      shouldOfferAccount({ ...base, awardsEarned: 0, chaptersRead: 3 }),
    ).toBe(true);
  });

  it("never shows without progress", () => {
    expect(
      shouldOfferAccount({ ...base, awardsEarned: 0, chaptersRead: 2 }),
    ).toBe(false);
  });

  it("never shows without sign-in, or to a signed-in reader", () => {
    expect(shouldOfferAccount({ ...base, available: false })).toBe(false);
    expect(shouldOfferAccount({ ...base, signedIn: true })).toBe(false);
  });

  it("never shows again once answered", () => {
    expect(
      shouldOfferAccount({ ...base, seen: { [ACCOUNT_OFFER_KEY]: 1 } }),
    ).toBe(false);
  });
});
