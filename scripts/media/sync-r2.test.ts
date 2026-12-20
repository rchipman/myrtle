import { describe, expect, it } from "vitest";
import { ENV_FILES, corsXml, plan } from "./sync-r2.mjs";

describe("media:sync plan", () => {
  it("uploads new and changed files and never deletes", () => {
    const local = new Map([
      ["art/a.webp", "aaa"],
      ["art/b.webp", "bbb"],
      ["audio/c.mp3", "ccc"],
    ]);
    const remote = new Map([
      ["art/a.webp", "aaa"],
      ["art/b.webp", "old"],
      ["art/gone.webp", "zzz"],
    ]);
    expect(plan(local, remote)).toEqual({
      added: ["audio/c.mp3"],
      changed: ["art/b.webp"],
      onlyRemote: ["art/gone.webp"],
    });
  });

  it("reads settings in the order next build does", () => {
    // first to set a name wins (process.loadEnvFile never overwrites)
    expect(ENV_FILES).toEqual([
      ".env.production.local",
      ".env.local",
      ".env.production",
      ".env",
    ]);
  });

  it("lets the site read the files from script and by range", () => {
    const xml = corsXml(["https://myrtlebible.org"]);
    expect(xml).toContain(
      "<AllowedOrigin>https://myrtlebible.org</AllowedOrigin>",
    );
    expect(xml).toContain("<AllowedHeader>Range</AllowedHeader>");
    expect(xml).not.toContain("PUT");
  });
});
