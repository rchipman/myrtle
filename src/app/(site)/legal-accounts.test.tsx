/**
 * Privacy and Terms, as the server sends them, in each of the switch's three
 * places (privacy-page-names-sign-in). Google's reviewer reads /privacy with
 * no invite code, so by invitation it must say what an account keeps to
 * everyone; with accounts off neither page may speak of one.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

async function html(page: "privacy" | "terms", on: "" | "1" | "invite") {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_ACCOUNTS", on);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  const { default: Page } =
    page === "privacy"
      ? await import("./privacy/page")
      : await import("./terms/page");
  return renderToStaticMarkup(<Page />);
}

afterEach(() => vi.unstubAllEnvs());

const INVITED = "For now, accounts are by invitation.";

describe("/privacy", () => {
  it("by invitation, tells every visitor what an account keeps", async () => {
    const page = await html("privacy", "invite");
    expect(page).toContain("If you choose to sign in");
    expect(page).toContain("Signing in with Google tells Google");
    expect(page).toContain("Delete my account");
    expect(page).toContain("us-east-1");
    expect(page).toContain(INVITED);
    expect(page).not.toContain("Myrtle has no accounts");
  });

  it("open to all, says the same without the invitation line", async () => {
    const page = await html("privacy", "1");
    expect(page).toContain("If you choose to sign in");
    expect(page).not.toContain(INVITED);
    expect(page).not.toContain("Myrtle has no accounts");
  });

  it("with accounts off, reads as it always has", async () => {
    const page = await html("privacy", "");
    expect(page).toContain("Myrtle has no accounts.");
    expect(page).toContain("From Settings, under Your progress file, you can");
    expect(page).toContain("last updated 14 December 2026");
    expect(page).not.toMatch(/sign in|Delete my account|Supabase/i);
  });
});

describe("/terms", () => {
  it("by invitation, shows every visitor the Accounts section", async () => {
    const page = await html("terms", "invite");
    expect(page).toContain(">Accounts<");
    expect(page).toContain("with no account needed");
    expect(page).toContain(INVITED);
  });

  it("open to all, has the section without the invitation line", async () => {
    const page = await html("terms", "1");
    expect(page).toContain(">Accounts<");
    expect(page).not.toContain(INVITED);
  });

  it("with accounts off, reads as it always has", async () => {
    const page = await html("terms", "");
    expect(page).toContain("free for everyone, with no account.");
    expect(page).toContain("last updated 14 December 2026");
    expect(page).not.toMatch(/sign in|>Accounts</i);
  });
});
