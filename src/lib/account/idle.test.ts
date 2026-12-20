/**
 * The idle-account sweep (account-idle-delete) against the migrations as
 * written, served over the stand-in's API as Supabase would, with the mail
 * service faked. Time is moved by ageing the rows, not the clock.
 */
import type { Server } from "node:http";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  serveStandin,
  STANDIN_SECRET,
} from "../../../scripts/dev/supabase-standin";
import { resendSender, sweepIdleAccounts, warningEmail } from "./idle";

const PORT = 54391;
const URL_ = `http://127.0.0.1:${PORT}`;
let db: PGlite;
let server: Server;

const OLD = "00000000-0000-4000-8000-0000000000a1"; // idle 3 years
const BACK = "00000000-0000-4000-8000-0000000000a2"; // idle, then signs in
const SYNC = "00000000-0000-4000-8000-0000000000a3"; // old sign-in, recent sync
const NEW = "00000000-0000-4000-8000-0000000000a4"; // active
const NOMAIL = "00000000-0000-4000-8000-0000000000a5"; // idle, no email

const sent: string[] = [];
let mailUp = true;
const env = () => ({
  url: URL_,
  key: STANDIN_SECRET,
  send: async (to: string) => {
    if (!mailUp) return false;
    sent.push(to);
    return true;
  },
});

const ago = (what: string) => `now() - interval '${what}'`;
async function user(id: string, email: string | null, signedIn: string) {
  await db.query(
    `insert into auth.users (id, email, last_sign_in_at) values ($1, $2, ${ago(signedIn)})`,
    [id, email],
  );
  await db.query(
    `update public.accounts set created_at = ${ago("4 years")} where id = $1`,
    [id],
  );
}
const exists = async (id: string) =>
  (await db.query("select 1 from auth.users where id = $1", [id])).rows
    .length === 1;
const ageWarning = (id: string, by: string) =>
  db.query(
    `update public.accounts set idle_warned_at = idle_warned_at - interval '${by}' where id = $1`,
    [id],
  );

beforeAll(async () => {
  ({ db, server } = await serveStandin(PORT));
  await user(OLD, "old@example.com", "3 years 2 days");
  await user(BACK, "back@example.com", "3 years 5 days");
  await user(SYNC, "sync@example.com", "3 years 9 days");
  await db.query(
    `insert into public.progress (id, updated_at) values ($1, ${ago("2 days")})`,
    [SYNC],
  );
  await user(NEW, "new@example.com", "1 day");
  await user(NOMAIL, null, "5 years");
}, 60_000);

afterAll(() => {
  server.close();
});

describe("idle accounts", () => {
  it("warns accounts unused for 3 years, oldest first, once", async () => {
    expect(await sweepIdleAccounts(env())).toEqual({
      deleted: 0,
      warned: 2,
      failed: 0,
    });
    expect(sent).toEqual(["back@example.com", "old@example.com"]);
    // The next day: nothing new to warn, nobody deleted yet.
    expect(await sweepIdleAccounts(env())).toEqual({
      deleted: 0,
      warned: 0,
      failed: 0,
    });
    expect(sent).toHaveLength(2);
  });

  it("tries a failed warning again the next day", async () => {
    await db.query(
      `update auth.users set last_sign_in_at = ${ago("3 years 1 day")} where id = $1`,
      [NEW],
    );
    mailUp = false;
    expect(await sweepIdleAccounts(env())).toMatchObject({
      warned: 0,
      failed: 1,
    });
    mailUp = true;
    expect(await sweepIdleAccounts(env())).toMatchObject({ warned: 1 });
    expect(sent.at(-1)).toBe("new@example.com");
  });

  it("deletes 30 days after the warning unless the reader came back", async () => {
    await ageWarning(OLD, "29 days");
    await ageWarning(BACK, "29 days");
    expect((await sweepIdleAccounts(env())).deleted).toBe(0);
    // BACK signs in on day 29.
    await db.query(
      "update auth.users set last_sign_in_at = now() where id = $1",
      [BACK],
    );
    await ageWarning(OLD, "1 day 1 hour");
    await ageWarning(BACK, "1 day 1 hour");
    expect((await sweepIdleAccounts(env())).deleted).toBe(1);
    expect(await exists(OLD)).toBe(false);
    expect(await exists(BACK)).toBe(true);
    expect(await exists(SYNC)).toBe(true);
    expect(await exists(NOMAIL)).toBe(true);
  });

  it("counts a refreshed session as use", async () => {
    await ageWarning(NEW, "31 days");
    await db.query(
      `insert into auth.sessions (user_id, updated_at) values ($1, ${ago("2 days")})`,
      [NEW],
    );
    expect((await sweepIdleAccounts(env())).deleted).toBe(0);
    expect(await exists(NEW)).toBe(true);
  });

  it("refuses readers and visitors", async () => {
    const asReader = {
      ...env(),
      key: `x.${Buffer.from(JSON.stringify({ sub: NEW })).toString("base64url")}.x`,
    };
    await expect(sweepIdleAccounts(asReader)).rejects.toThrow();
    await expect(
      sweepIdleAccounts({ ...env(), key: "standin" }),
    ).rejects.toThrow();
  });
});

describe("the warning", () => {
  it("names the day and the way to keep the account", () => {
    const m = warningEmail(new Date("2030-03-04T06:17:00Z"));
    expect(m.subject).toMatch(/30 days/);
    expect(m.text).toContain("4 March 2030");
    expect(m.text).toContain("https://myrtlebible.org/journey/settings");
  });

  it("goes through Resend once per account per day", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const send = resendSender({
      apiKey: "re_test",
      from: "Myrtle <support@myrtlebible.org>",
      now: () => new Date("2030-02-02T06:17:00Z"),
      fetch: (async (url: string, init: RequestInit) => {
        calls.push({ url, init });
        return new Response("{}", { status: 200 });
      }) as typeof fetch,
    });
    expect(await send("a@example.com", OLD)).toBe(true);
    const h = calls[0].init.headers as Record<string, string>;
    expect(calls[0].url).toBe("https://api.resend.com/emails");
    expect(h.Authorization).toBe("Bearer re_test");
    expect(h["Idempotency-Key"]).toBe(`idle-warning/${OLD}/2030-02-02`);
    const body = JSON.parse(calls[0].init.body as string) as {
      to: string[];
      text: string;
    };
    expect(body.to).toEqual(["a@example.com"]);
    expect(body.text).toContain("4 March 2030");
  });
});
