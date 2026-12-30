// The small part of the S3 API that the media sync needs, signed with AWS
// Signature Version 4 as Cloudflare R2 expects (media-to-r2, 2026-12-20).
// Plain node:crypto and fetch, so the release needs no AWS SDK.

import { createHash, createHmac } from "node:crypto";

const sha256 = (data) => createHash("sha256").update(data).digest("hex");
const hmac = (key, data) => createHmac("sha256", key).update(data).digest();

/** RFC 3986 encoding, as SigV4 wants it ("/" kept in paths only). */
export function uriEncode(s, keepSlash = false) {
  const e = encodeURIComponent(s).replace(
    /[!'()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return keepSlash ? e.replace(/%2F/g, "/") : e;
}

/**
 * The Authorization header for one request. `headers` must hold host,
 * x-amz-date and x-amz-content-sha256; every header given is signed.
 */
export function sign({
  method,
  path,
  query = {},
  headers,
  accessKey,
  secretKey,
  region = "auto",
  service = "s3",
}) {
  const date = headers["x-amz-date"];
  const day = date.slice(0, 8);
  const names = Object.keys(headers)
    .map((h) => h.toLowerCase())
    .sort();
  const lower = Object.fromEntries(
    Object.entries(headers).map(([k, v]) => [k.toLowerCase(), String(v)]),
  );
  const canonical = [
    method,
    uriEncode(path, true),
    Object.keys(query)
      .sort()
      .map((k) => `${uriEncode(k)}=${uriEncode(String(query[k]))}`)
      .join("&"),
    names.map((h) => `${h}:${lower[h].trim().replace(/\s+/g, " ")}\n`).join(""),
    names.join(";"),
    lower["x-amz-content-sha256"],
  ].join("\n");
  const scope = `${day}/${region}/${service}/aws4_request`;
  const toSign = ["AWS4-HMAC-SHA256", date, scope, sha256(canonical)].join(
    "\n",
  );
  let key = hmac(`AWS4${secretKey}`, day);
  for (const part of [region, service, "aws4_request"]) key = hmac(key, part);
  const signature = createHmac("sha256", key).update(toSign).digest("hex");
  return `AWS4-HMAC-SHA256 Credential=${accessKey}/${scope}, SignedHeaders=${names.join(";")}, Signature=${signature}`;
}

/** A client for one bucket on one Cloudflare account. */
export function r2({ accountId, accessKey, secretKey, bucket }) {
  const host = `${accountId}.r2.cloudflarestorage.com`;

  async function call(method, key, { query = {}, body, headers = {} } = {}) {
    const path = `/${bucket}${key ? `/${key}` : ""}`;
    const all = {
      host,
      "x-amz-date": new Date().toISOString().replace(/[-:]|\.\d{3}/g, ""),
      "x-amz-content-sha256": sha256(body ?? ""),
      ...headers,
    };
    all.authorization = sign({
      method,
      path,
      query,
      headers: all,
      accessKey,
      secretKey,
    });
    delete all.host;
    const qs = Object.keys(query).length
      ? `?${Object.keys(query)
          .sort()
          .map((k) => `${uriEncode(k)}=${uriEncode(String(query[k]))}`)
          .join("&")}`
      : "";
    const res = await fetch(`https://${host}${uriEncode(path, true)}${qs}`, {
      method,
      headers: all,
      body,
    });
    if (!res.ok) {
      throw new Error(
        `R2 ${method} ${key || bucket}: ${res.status} ${(await res.text()).slice(0, 300)}`,
      );
    }
    return res;
  }

  return {
    /** Every object under a prefix: key to ETag (the MD5 of a plain PUT).
     * Given a `sizes` map, fills it with each key's bytes. */
    async list(prefix, sizes) {
      const out = new Map();
      let token;
      do {
        const query = { "list-type": "2", prefix, "max-keys": "1000" };
        if (token) query["continuation-token"] = token;
        const xml = await (await call("GET", "", { query })).text();
        for (const m of xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g)) {
          const key = decodeXml(/<Key>([\s\S]*?)<\/Key>/.exec(m[1])[1]);
          const etag = decodeXml(/<ETag>([\s\S]*?)<\/ETag>/.exec(m[1])[1]);
          out.set(key, etag.replace(/"/g, ""));
          sizes?.set(key, Number(/<Size>(\d+)<\/Size>/.exec(m[1])?.[1] ?? 0));
        }
        token = /<IsTruncated>true<\/IsTruncated>/.test(xml)
          ? decodeXml(
              /<NextContinuationToken>([\s\S]*?)<\/NextContinuationToken>/.exec(
                xml,
              )[1],
            )
          : undefined;
      } while (token);
      return out;
    },
    put(key, body, headers) {
      return call("PUT", key, { body, headers });
    },
    remove(key) {
      return call("DELETE", key);
    },
    /** The bucket's CORS rules, from S3's XML shape. */
    putCors(xml) {
      return call("PUT", "", {
        query: { cors: "" },
        body: xml,
        headers: {
          "content-type": "application/xml",
          "content-md5": createHash("md5").update(xml).digest("base64"),
        },
      });
    },
  };
}

function decodeXml(s) {
  return s
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}
