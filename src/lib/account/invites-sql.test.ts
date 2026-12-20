/**
 * Invite codes in Postgres (account-invite-codes): the migrations run as
 * written (standinDb), codes made as the secret key would (service_role),
 * checked as a visitor and claimed as signed-in readers.
 */
import type { PGlite, Transaction } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { standinDb } from "../../../scripts/dev/supabase-standin";

let db: PGlite;
const A = "00000000-0000-4000-8000-00000000000a";
const B = "00000000-0000-4000-8000-00000000000b";

beforeAll(async () => {
  db = await standinDb();
  await db.query("insert into auth.users (id) values ($1), ($2)", [A, B]);
}, 60_000);

type Who = "service" | "visitor" | string;

async function as<T>(who: Who, sql: string, args: unknown[] = []) {
  return db.transaction(async (tx: Transaction) => {
    const role =
      who === "service"
        ? "service_role"
        : who === "visitor"
          ? "anon"
          : "authenticated";
    await tx.query(`set local role ${role}`);
    if (role === "authenticated")
      await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [
        who,
      ]);
    return (await tx.query<{ v: T }>(`select (${sql}) as v`, args)).rows[0].v;
  });
}

const make = (label: string, uses: number, days = 30) =>
  as<string>("service", "public.make_invite($1, $2, $3)", [label, uses, days]);
const check = (code: string) =>
  as<string>("visitor", "public.check_invite($1)", [code]);
const claim = (who: string, code: string) =>
  as<string>(who, "public.claim_invite($1)", [code]);

describe("invite codes", () => {
  it("makes a readable 10-character code", async () => {
    const code = await make("Grace Church", 25);
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{10}$/);
    expect(await check(code)).toBe("open");
    expect(await check(code.toLowerCase())).toBe("open");
    expect(await check("NOSUCHCODE")).toBe("unknown");
  });

  it("refuses a bad label, uses or days", async () => {
    await expect(make(" ", 5)).rejects.toThrow();
    await expect(make("x", 0)).rejects.toThrow();
    await expect(make("x", 1, 0)).rejects.toThrow();
  });

  it("counts accounts, not browsers, and frees a place on delete", async () => {
    const code = await make("One reader", 1);
    expect(await claim(A, code)).toBe("open");
    // A's second device: checking and claiming again costs nothing.
    expect(await claim(A, code)).toBe("open");
    expect(await check(code)).toBe("used-up");
    expect(await claim(B, code)).toBe("used-up");
    const { rows } = await db.query<{ invite: string | null }>(
      "select invite from public.accounts where id = $1",
      [B],
    );
    expect(rows[0].invite).toBeNull();
    await as(A, "public.delete_my_account()");
    expect(await check(code)).toBe("open");
    expect(await claim(B, code)).toBe("open");
  });

  it("says an ended code is expired", async () => {
    const code = await make("Old", 5);
    await db.query(
      "update myrtle_private.invites set expires_at = now() - interval '1 day' where code = $1",
      [code],
    );
    expect(await check(code)).toBe("expired");
  });

  it("lets no visitor or reader make or list codes", async () => {
    await expect(
      as("visitor", "public.make_invite('x', 1, 1)"),
    ).rejects.toThrow();
    await expect(as(B, "public.make_invite('x', 1, 1)")).rejects.toThrow();
    await expect(
      as(B, "(select count(*) from myrtle_private.invites)"),
    ).rejects.toThrow();
    await expect(
      as("visitor", "(select count(*) from myrtle_private.invites)"),
    ).rejects.toThrow();
    await expect(as("visitor", "public.claim_invite('x')")).rejects.toThrow();
    await expect(
      as(B, "(select count(*) from public.accounts where invite is not null)"),
    ).resolves.toBeDefined();
  });
});
