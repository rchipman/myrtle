import { describe, expect, it } from "vitest";
import { sign, uriEncode } from "./r2.mjs";

describe("SigV4 for R2", () => {
  // AWS's worked example: GET Object with a Range header
  // (docs.aws.amazon.com, "Signature Calculations for the Authorization
  // Header: Transferring Payload in a Single Chunk").
  it("matches AWS's published GET example", () => {
    const auth = sign({
      method: "GET",
      path: "/test.txt",
      headers: {
        host: "examplebucket.s3.amazonaws.com",
        range: "bytes=0-9",
        "x-amz-content-sha256":
          "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
        "x-amz-date": "20130524T000000Z",
      },
      accessKey: "AKIAIOSFODNN7EXAMPLE",
      secretKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
      region: "us-east-1",
    });
    expect(auth).toBe(
      "AWS4-HMAC-SHA256 Credential=AKIAIOSFODNN7EXAMPLE/20130524/us-east-1/s3/aws4_request, SignedHeaders=host;range;x-amz-content-sha256;x-amz-date, Signature=f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41",
    );
  });

  it("encodes as RFC 3986, keeping slashes only in paths", () => {
    expect(uriEncode("a b/c(1)!")).toBe("a%20b%2Fc%281%29%21");
    expect(uriEncode("/art/a b.webp", true)).toBe("/art/a%20b.webp");
    expect(uriEncode("")).toBe("");
  });
});
