/**
 * The two sign-in emails (account-email-wording) and the settings that send
 * them: each has its link, says how long it works, and fetches nothing.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(process.cwd(), "supabase/hosted");
const config = readFileSync(join(ROOT, "supabase/config.toml"), "utf8");

/** One [section] of the config, up to the next one. */
function section(name: string) {
  const [, rest] = config.split(`\n[${name}]\n`);
  return (rest ?? "").split("\n[")[0];
}

describe.each(["confirmation", "magic_link"])("the %s email", (kind) => {
  const set = section(`auth.email.template.${kind}`);
  const path = /^content_path = "(.+)"$/m.exec(set)?.[1] ?? "";
  const subject = /^subject = "(.+)"$/m.exec(set)?.[1];
  const file = join(ROOT, path);
  const html = existsSync(file) ? readFileSync(file, "utf8") : "";

  it("is wired up, with its subject as its title", () => {
    expect(subject).toContain("Myrtle");
    expect(html).toContain(`<title>${subject}</title>`);
  });

  it("has one link, the reader's own", () => {
    expect(html.match(/href="[^"]*"/g)).toEqual([
      'href="{{ .ConfirmationURL }}"',
    ]);
  });

  it("fetches nothing: no pictures, fonts or scripts", () => {
    expect(html).not.toMatch(/https?:|<img|<script|<link|url\(|@import/i);
  });

  it("says one hour, as the link's life is set", () => {
    expect(section("auth.email")).toMatch(/^otp_expiry = 3600$/m);
    expect(html.replace(/\s+/g, " ")).toContain(
      "The link works once, for one hour.",
    );
  });
});
