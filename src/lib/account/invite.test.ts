import { describe, expect, it } from "vitest";
import { cleanCode, parseInvite } from "./invite";

describe("invite codes in the browser", () => {
  it("keeps a code as the database does", () => {
    expect(cleanCode(" k7qm4xrw2p ")).toBe("K7QM4XRW2P");
    expect(cleanCode("ab")).toBeNull();
    expect(cleanCode("K7QM-4XRW")).toBeNull();
    expect(cleanCode("x".repeat(33))).toBeNull();
  });

  it("reads only a well-formed kept invite", () => {
    expect(parseInvite(null)).toBeNull();
    expect(parseInvite("not json")).toBeNull();
    expect(parseInvite('{"code":"ABCD","status":"maybe"}')).toBeNull();
    expect(parseInvite('{"code":"ABCD","status":"open"}')).toEqual({
      code: "ABCD",
      status: "open",
      returning: false,
    });
    expect(
      parseInvite('{"code":"ABCD","status":"used-up","returning":true}'),
    ).toEqual({ code: "ABCD", status: "used-up", returning: true });
  });
});
