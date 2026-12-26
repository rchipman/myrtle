/**
 * One browser, more than one account (accounts-review-fixes): what sync.ts
 * and client.ts do with this browser's progress when an account is deleted
 * and made again, and when two readers take turns. The real modules run
 * against the real migrations (the stand-in, as in sync-sql.test.ts), sign-in
 * open to all and then invite-only (account-invite-codes); only
 * supabase-js, the switch and the browser's own objects are stood in.
 */
import { randomUUID } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { standinDb } from "../../../scripts/dev/supabase-standin";

let db: PGlite;
let data: Map<string, string>;
let session: { user: { id: string; email?: string } } | null;
/** The most characters the browser stores; a write past it is refused. */
let room = Infinity;
/** Sign-in open to every reader, or (false) only with an invite code. */
let open = true;
/** The address this page is on. */
let href = "https://myrtle.test/journey/settings";
/** Whether the invite questions, which go by fetch, get an answer. */
let reachable = true;
const asked: string[] = [];
/** Supabase refuses a sign-out and keeps the session. */
let stuck = false;
/** While set, the answer to check_invite waits for it. */
let answer: Promise<void> | null = null;

async function rpc(name: string, args: Record<string, unknown> = {}) {
  asked.push(name);
  const who = session?.user.id;
  const names = Object.keys(args);
  try {
    const out = await db.transaction(async (tx) => {
      await tx.query(`set local role ${who ? "authenticated" : "anon"}`);
      await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [
        who ?? "",
      ]);
      const r = await tx.query<{ out: unknown }>(
        `select public.${name}(${names.map((n, i) => `${n} => $${i + 1}`).join(", ")}) as out`,
        names.map((n) =>
          typeof args[n] === "object" ? JSON.stringify(args[n]) : args[n],
        ),
      );
      return r.rows[0]?.out ?? null;
    });
    return { data: out, error: null };
  } catch (e) {
    return { data: null, error: { message: (e as Error).message } };
  }
}

vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    rpc,
    auth: {
      getSession: async () => ({ data: { session } }),
      signOut: async () => {
        if (stuck) return { error: { message: "unexpected_failure" } };
        session = null;
        return { error: null };
      },
    },
  }),
}));
vi.mock("./flag", async (original) => ({
  ...(await original<typeof import("./flag")>()),
  ACCOUNTS: { url: "https://standin.test", key: "standin", open: true },
  get accountsOpen() {
    return open;
  },
}));

/** A page just opened in this browser: every module afresh. */
async function page() {
  vi.resetModules();
  const [sync, client, progress] = await Promise.all([
    import("./sync"),
    import("./client"),
    import("@/lib/progress"),
  ]);
  return { ...sync, ...client, ...progress };
}

/** Makes an account for `email` and signs in to it. */
async function newAccount(email?: string) {
  const id = randomUUID();
  await db.query("insert into auth.users (id, email) values ($1, $2)", [
    id,
    email ?? null,
  ]);
  session = { user: { id, email } };
  return session;
}

async function syncedPage() {
  const p = await page();
  expect(await p.syncNow()).toMatchObject({ state: "saved" });
  return p;
}

const texts = (p: Awaited<ReturnType<typeof page>>) =>
  p
    .getProgress()
    .reflections.map((r) => r.text)
    .sort();

/** What the signed-in account holds, read as another browser would. */
async function inAccount() {
  const r = await rpc("pull_progress");
  const journal = (r.data as { journal: Record<string, string> }).journal;
  return Object.values(journal).sort();
}

beforeAll(async () => {
  db = await standinDb();
});
afterAll(async () => {
  vi.unstubAllGlobals();
  await db.close();
});
beforeEach(() => {
  data = new Map();
  session = null;
  room = Infinity;
  open = true;
  reachable = true;
  stuck = false;
  answer = null;
  href = "https://myrtle.test/journey/settings";
  asked.length = 0;
  const size = () =>
    [...data].reduce((n, [k, v]) => n + k.length + v.length, 0);
  vi.stubGlobal("localStorage", {
    get length() {
      return data.size;
    },
    key: (i: number) => [...data.keys()][i] ?? null,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => {
      const before = data.has(k) ? k.length + data.get(k)!.length : 0;
      if (size() - before + k.length + v.length > room)
        throw new DOMException("full", "QuotaExceededError");
      data.set(k, v);
    },
    removeItem: (k: string) => void data.delete(k),
  });
  vi.stubGlobal("window", {
    localStorage,
    get location() {
      return { href };
    },
    dispatchEvent: () => true,
    addEventListener: () => {},
    removeEventListener: () => {},
  });
  vi.stubGlobal("document", { documentElement: { dataset: {} } });
  vi.stubGlobal("navigator", { onLine: true });
  vi.stubGlobal("history", {
    state: null,
    replaceState: (_: unknown, __: string, to: URL) => void (href = to.href),
  });
  vi.stubGlobal("fetch", async (url: string, init: { body: string }) => {
    if (!reachable) throw new TypeError("Failed to fetch");
    if (url.endsWith("/check_invite")) await answer;
    const r = await rpc(
      url.split("/").pop()!,
      JSON.parse(init.body) as Record<string, unknown>,
    );
    return { ok: !r.error, status: 200, json: async () => r.data };
  });
  vi.stubGlobal(
    "StorageEvent",
    class {
      constructor(public type: string) {}
    },
  );
});

describe("an account deleted and made again", () => {
  it("deleted here: this browser's progress stays, and goes to the new account", async () => {
    await newAccount("ruth@example.com");
    const p = await syncedPage();
    p.saveReflection("ruth-1", "Whither thou goest");
    await p.syncNow();
    expect(await p.deleteAccount()).toBeNull();
    expect(texts(p)).toEqual(["Whither thou goest"]);

    await newAccount("ruth@example.com");
    expect(texts(await syncedPage())).toEqual(["Whither thou goest"]);
    expect(await inAccount()).toEqual(["Whither thou goest"]);
  });

  it("deleted here with no email to know the reader by: the same", async () => {
    await newAccount();
    const p = await syncedPage();
    p.saveReflection("ruth-1", "kept");
    await p.syncNow();
    await p.deleteAccount();
    await newAccount();
    expect(texts(await syncedPage())).toEqual(["kept"]);
  });

  it("deleted on another device: the same reader's progress goes to the new account", async () => {
    const old = await newAccount("ruth@example.com");
    const p = await syncedPage();
    p.saveReflection("ruth-1", "kept");
    await p.syncNow();
    await db.query("delete from auth.users where id = $1", [old.user.id]);

    await newAccount("Ruth@Example.com");
    expect(texts(await syncedPage())).toEqual(["kept"]);
    expect(await inAccount()).toEqual(["kept"]);
  });

  it("deleted here, then another reader signs in: they get none of it, and it waits", async () => {
    await newAccount("ruth@example.com");
    let p = await syncedPage();
    p.saveReflection("ruth-1", "Ruth's");
    await p.syncNow();
    await p.deleteAccount();

    await newAccount("boaz@example.com");
    p = await syncedPage();
    expect(texts(p)).toEqual([]);
    expect(await inAccount()).toEqual([]);

    await newAccount("ruth@example.com");
    expect(texts(await syncedPage())).toEqual(["Ruth's"]);
  });

  it("a failed delete leaves the account and its owner as they were", async () => {
    await newAccount("ruth@example.com");
    const p = await syncedPage();
    const before = new Map(data);
    const real = db.transaction;
    db.transaction = () => Promise.reject(new Error("Failed to fetch"));
    const failed = await p.deleteAccount();
    db.transaction = real;
    expect(failed?.error).toMatch(/connection/);
    expect(session).not.toBeNull();
    expect(data).toEqual(before);
  });
});

describe("two readers taking turns", () => {
  it("each gets back what this browser kept for them, and neither sees the other's", async () => {
    const a = await newAccount("a@example.com");
    let p = await syncedPage();
    p.saveReflection("ruth-1", "A's, saved");
    await p.syncNow();
    // Written, then signed out before it reached the account.
    p.saveReflection("ruth-2", "A's, not saved");

    const b = await newAccount("b@example.com");
    p = await syncedPage();
    expect(texts(p)).toEqual([]);
    p.saveReflection("ruth-1", "B's, not saved");

    // A third reader must not cost the first two theirs.
    await newAccount("c@example.com");
    p = await syncedPage();
    expect(texts(p)).toEqual([]);
    expect(await inAccount()).toEqual([]);

    session = a;
    p = await syncedPage();
    expect(texts(p)).toEqual(["A's, not saved", "A's, saved"]);
    expect(await inAccount()).toEqual(["A's, not saved", "A's, saved"]);

    session = b;
    p = await syncedPage();
    expect(texts(p)).toEqual(["B's, not saved"]);
    expect(await inAccount()).toEqual(["B's, not saved"]);
    // B's copy went once it was merged; A's and C's wait for them.
    const kept = [...data.keys()].filter((k) => k.includes("other-account"));
    expect(kept).toHaveLength(2);
    expect(kept.join()).not.toContain(b.user.id);
  });

  it("a kept copy finds its reader's new account too", async () => {
    const old = await newAccount("a@example.com");
    let p = await syncedPage();
    p.saveReflection("ruth-1", "A's");
    await newAccount("b@example.com");
    await syncedPage();
    await db.query("delete from auth.users where id = $1", [old.user.id]);
    await newAccount("a@example.com");
    p = await syncedPage();
    expect(texts(p)).toEqual(["A's"]);
    expect(await inAccount()).toEqual(["A's"]);
  });

  it("a Start over isn't undone by a copy kept from before it", async () => {
    const a = await newAccount("a@example.com");
    let p = await syncedPage();
    p.saveReflection("ruth-1", "before");
    await p.syncNow();
    const mine = new Map(data);
    await newAccount("b@example.com");
    await syncedPage();
    const shared = data;
    // On A's own phone.
    data = mine;
    session = a;
    p = await syncedPage();
    p.startOver();
    await p.syncNow();
    // Back on the shared browser.
    data = shared;
    expect(texts(await syncedPage())).toEqual([]);
    expect(await inAccount()).toEqual([]);
  });

  it("with no room to keep the last reader's apart, nothing changes hands", async () => {
    const a = await newAccount("a@example.com");
    let p = await syncedPage();
    p.saveReflection("ruth-1", "A's");
    const owner = data.get("myrtle-sync-owner");
    room = [...data].reduce((n, [k, v]) => n + k.length + v.length, 0) + 20;
    await newAccount("b@example.com");
    p = await page();
    expect(await p.syncNow()).toMatchObject({ state: "refused" });
    expect(texts(p)).toEqual(["A's"]);
    expect(data.get("myrtle-sync-owner")).toBe(owner);
    expect(await inAccount()).toEqual([]);
    session = a;
    room = Infinity;
    expect(texts(await syncedPage())).toEqual(["A's"]);
  });

  it("with room for the kept copy but not the account's, nothing changes hands either", async () => {
    const b = await newAccount("b@example.com");
    let p = await syncedPage();
    p.saveReflection("ruth-1", "B".repeat(2000));
    await p.syncNow();
    data = new Map();
    const a = await newAccount("a@example.com");
    p = await syncedPage();
    p.saveReflection("ruth-1", "A's");
    const owner = data.get("myrtle-sync-owner");
    room = [...data].reduce((n, [k, v]) => n + k.length + v.length, 0) + 1500;
    session = b;
    p = await page();
    expect(await p.syncNow()).toMatchObject({ state: "refused" });
    expect([...data.keys()].join()).toContain("other-account");
    // This page view too, not only the store: its next write would save it.
    expect(texts(p)).toEqual(["A's"]);
    expect(data.get("myrtle-sync-owner")).toBe(owner);
    session = a;
    room = Infinity;
    expect(texts(await syncedPage())).toEqual(["A's"]);
    expect(await inAccount()).toEqual(["A's"]);
  });
});

describe("while sign-in is invite-only", () => {
  /** A new code with room for `uses` accounts. */
  async function invite(uses: number) {
    const r = await db.query<{ code: string }>(
      "select public.make_invite('test', $1, 30) as code",
      [uses],
    );
    return r.rows[0].code;
  }
  const keep = (code: string, status = "open") =>
    data.set("myrtle-invite", JSON.stringify({ code, status }));
  const progressAsked = () => asked.filter((n) => n.endsWith("_progress"));

  beforeEach(() => {
    open = false;
  });

  it("syncs an account that claims a place, asking once a page", async () => {
    keep(await invite(1));
    await newAccount("a@example.com");
    const p = await syncedPage();
    await p.syncNow();
    expect(asked.filter((n) => n === "claim_invite")).toHaveLength(1);
  });

  it("signs out an account without one, however the sync was asked for", async () => {
    const code = await invite(1);
    keep(code);
    const a = await newAccount("a@example.com");
    const p = await syncedPage();
    // The same page, another account: the first one's place isn't theirs.
    await newAccount("b@example.com");
    asked.length = 0;
    expect(await p.syncNow()).toEqual({ state: "off" });
    expect(session).toBeNull();
    expect(progressAsked()).toEqual([]);
    expect(JSON.parse(data.get("myrtle-invite")!)).toMatchObject({
      code,
      status: "used-up",
    });
    // The first reader's account still signs in on a browser with no code.
    data = new Map();
    session = a;
    await syncedPage();
  });

  it("waits, signed in, until the service can be asked", async () => {
    keep(await invite(1));
    await newAccount("a@example.com");
    reachable = false;
    const p = await page();
    expect(await p.syncNow()).toMatchObject({ state: "refused" });
    expect(session).not.toBeNull();
    expect(progressAsked()).toEqual([]);
    reachable = true;
    expect(await p.syncNow()).toMatchObject({ state: "saved" });
  });

  it("checks a link just opened before it claims the code kept here", async () => {
    keep("DEADC0DE", "unknown");
    const code = await invite(1);
    href += `?invite=${code}`;
    await newAccount("a@example.com");
    await syncedPage();
    expect(href).not.toContain("invite");
    expect(JSON.parse(data.get("myrtle-invite")!)).toMatchObject({
      code,
      status: "open",
    });
  });

  it("waits for a link's code when the reader has moved to another page", async () => {
    keep("DEADC0DE", "unknown");
    const code = await invite(1);
    const settings = href;
    href += `?invite=${code}`;
    await newAccount("a@example.com");
    const p = await page();
    const { takeInviteFromUrl } = await import("./invite");
    let release = () => {};
    answer = new Promise((done) => (release = done));
    const checking = takeInviteFromUrl();
    href = settings;
    const syncing = p.syncNow();
    await new Promise((r) => setTimeout(r, 100));
    expect(asked).not.toContain("claim_invite");
    release();
    expect(await syncing).toMatchObject({ state: "saved" });
    expect(await checking).toBe(true);
  });

  it("says so when the sign-out fails, and tries again", async () => {
    await newAccount("a@example.com");
    stuck = true;
    const p = await page();
    expect(await p.syncNow()).toMatchObject({ state: "refused" });
    expect(progressAsked()).toEqual([]);
    stuck = false;
    expect(await p.syncNow()).toEqual({ state: "off" });
    expect(session).toBeNull();
  });
});
