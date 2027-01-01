/**
 * The two sign-in emails (account-email-wording) and the settings that send
 * them: each has its link, says how long it works, and
 * fetches only Myrtle's own pictures.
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

  it("fetches only Myrtle's own pictures, the same for every reader", () => {
    const pictures = [...html.matchAll(/<img\b[^>]*?\ssrc="([^"]*)"/g)].map(
      (m) => m[1],
    );
    // the lockup and the scene, each for a light and a dark inbox
    expect(pictures).toHaveLength(4);
    expect(html.match(/<img\b/g)).toHaveLength(4);
    for (const src of pictures) {
      // no query and no template value, so a load says nothing about who
      expect(src).toMatch(
        /^https:\/\/media\.myrtlebible\.org\/art\/email\/[a-z0-9-]+\.(png|jpg)$/,
      );
      const file = src.replace("https://media.myrtlebible.org", "public");
      expect(existsSync(join(process.cwd(), file)), file).toBe(true);
    }
    const rest = pictures.reduce((h, src) => h.replace(src, ""), html);
    expect(rest).not.toMatch(/https?:|srcset|<script|<link|url\(|@import/i);
  });

  it("still says Myrtle and its tagline with pictures off, light and dark", () => {
    for (const theme of ["light", "dark"]) {
      const lockup = html
        .match(/<img\b[^>]*>/g)
        ?.find((img) => img.includes(`/art/email/lockup-${theme}-`));
      expect(lockup).toContain(`class="${theme}"`);
      expect(lockup).toContain(
        'alt="Myrtle, Explore God&rsquo;s Word in context"',
      );
    }
  });

  it("says one hour, as the link's life is set", () => {
    expect(section("auth.email")).toMatch(/^otp_expiry = 3600$/m);
    expect(html.replace(/\s+/g, " ")).toContain(
      "The link works once, for one hour.",
    );
  });
});
