/**
 * The account-sync migration run for real in Postgres (PGlite, in-process),
 * with the parts of Supabase it leans on stood in (supabase/standin: auth,
 * Vault, the roles; scripts/dev/supabase-standin.ts). Every migration in
 * supabase/migrations runs as written. Two devices then sync through
 * pull_progress and push_progress with the browser's own split, join and
 * merge (sync-core, progress/model), as account sync does.
 */
import type { PGlite } from "@electric-sql/pglite";
import { standinDb } from "../../../scripts/dev/supabase-standin";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  EMPTY_PROGRESS,
  mergeProgress,
  parseStored,
  serialize,
  startedOver,
  type ProgressState,
} from "@/lib/progress/model";
import { canonical, joinJournal, refusalOf, splitJournal } from "./sync-core";

const A = "00000000-0000-4000-8000-00000000000a";
const B = "00000000-0000-4000-8000-00000000000b";

let db: PGlite;

/** Runs `sql` as a signed-in reader (or anon), as PostgREST would. */
async function as<T>(
  who: string | null,
  sql: string,
  params: unknown[] = [],
): Promise<T> {
  return db.transaction(async (tx) => {
    await tx.query(`set local role ${who ? "authenticated" : "anon"}`);
    if (who)
      await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [
        who,
      ]);
    const r = await tx.query<{ out: T }>(sql, params);
    return r.rows[0]?.out as T;
  });
}

type Pulled = {
  rev: number;
  doc: Record<string, unknown> | null;
  journal: Record<string, string>;
  settings: Record<string, unknown>;
};

const pull = (who: string) =>
  as<Pulled>(who, "select public.pull_progress() as out");

function push(
  who: string,
  rev: number,
  doc: unknown,
  journal: unknown = {},
  settings: unknown = {},
) {
  return as<number>(
    who,
    "select public.push_progress($1, $2::jsonb, $3::jsonb, $4::jsonb) as out",
    [
      rev,
      JSON.stringify(doc),
      JSON.stringify(journal),
      JSON.stringify(settings),
    ],
  );
}

async function refusal(p: Promise<unknown>) {
  try {
    await p;
  } catch (e) {
    return refusalOf((e as Error).message) ?? (e as Error).message;
  }
  return "accepted";
}

/** A device's sync, as lib/account/sync.ts runs it: pull, merge, push. */
async function sync(who: string, here: ProgressState): Promise<ProgressState> {
  for (let i = 0; i < 4; i++) {
    const remote = await pull(who);
    const theirs = remote.doc
      ? parseStored(JSON.stringify(joinJournal(remote.doc, remote.journal)))
          .state
      : EMPTY_PROGRESS;
    const merged = mergeProgress(here, theirs);
    const { doc, journal } = splitJournal(JSON.parse(serialize(merged)));
    const r = await refusal(push(who, remote.rev, doc, journal));
    if (r === "accepted") return merged;
    if (r !== "stale") throw new Error(r);
  }
  throw new Error("never settled");
}

const day = "2026-11-04";
const T = Date.UTC(2026, 10, 4, 12);

function withReflection(
  s: ProgressState,
  id: string,
  seq: number,
  text: string,
): ProgressState {
  return {
    ...s,
    reflections: [
      ...s.reflections,
      { id, seq, session: "ruth-1", text, at: T + seq, day },
    ],
    clock: Math.max(s.clock ?? 0, seq),
  };
}

function withMark(
  s: ProgressState,
  id: string,
  seq: number,
  note: string,
): ProgressState {
  return {
    ...s,
    marks: [
      ...s.marks,
      {
        id,
        seq,
        book: "ruth",
        chapter: 1,
        from: 16,
        to: 17,
        tone: "gilt",
        note,
        at: T + seq,
        day,
      },
    ],
    clock: Math.max(s.clock ?? 0, seq),
  };
}

beforeAll(async () => {
  db = await standinDb();
}, 60_000);

beforeEach(async () => {
  await db.exec(`
    delete from auth.users;
    insert into auth.users (id) values ('${A}'), ('${B}');
  `);
});

describe("the progress table", () => {
  it("starts empty at revision 0", async () => {
    expect(await pull(A)).toEqual({
      rev: 0,
      doc: null,
      journal: {},
      settings: {},
    });
  });

  it("is closed to the browser: no select, and no calls signed out", async () => {
    expect(
      await refusal(as(A, "select count(*) as out from public.progress")),
    ).toMatch(/permission denied/);
    expect(
      await refusal(as(null, "select public.pull_progress() as out")),
    ).toMatch(/permission denied/);
  });

  it("keeps each reader to their own copy", async () => {
    const s = withReflection(
      EMPTY_PROGRESS,
      "aaaaaaaaaaaa",
      1,
      "Where you go I will go.",
    );
    await sync(A, s);
    expect((await pull(B)).doc).toBeNull();
    expect((await pull(A)).journal).toEqual({
      "reflections/0": "Where you go I will go.",
    });
  });

  it("stores the journal only as ciphertext, and no text in doc", async () => {
    let s = withReflection(
      EMPTY_PROGRESS,
      "aaaaaaaaaaaa",
      1,
      "Whither thou goest",
    );
    s = withMark(s, "bbbbbbbbbbbb", 2, "Ruth's oath to Naomi");
    await sync(A, s);
    const { rows } = await db.query<{ doc: string; journal: Uint8Array }>(
      "select doc::text as doc, journal from public.progress where id = $1",
      [A],
    );
    expect(rows[0].doc).not.toMatch(/Whither|oath/);
    expect(Buffer.from(rows[0].journal).toString("latin1")).not.toMatch(
      /Whither|oath/,
    );
    // A dump of the whole database shows neither.
    const all = await db.query<{ t: string }>(
      "select string_agg(p::text, ' ') as t from public.progress p",
    );
    expect(all.rows[0].t).not.toMatch(/Whither|oath/);
  });

  it("refuses a write that names no revision", async () => {
    await sync(A, withReflection(EMPTY_PROGRESS, "aaaaaaaaaaaa", 1, "kept"));
    const doc = JSON.parse(serialize(EMPTY_PROGRESS));
    expect(
      await refusal(
        as(
          A,
          "select public.push_progress(null, $1::jsonb, '{}'::jsonb, '{}'::jsonb) as out",
          [JSON.stringify(doc)],
        ),
      ),
    ).toBe("stale");
    expect((await pull(A)).journal).toEqual({ "reflections/0": "kept" });
  });

  it("refuses a doc that still carries journal text", async () => {
    const s = withReflection(EMPTY_PROGRESS, "aaaaaaaaaaaa", 1, "in the clear");
    expect(await refusal(push(A, 0, JSON.parse(serialize(s))))).toBe("bad");
    expect((await pull(A)).rev).toBe(0);
  });

  it("deletes the copy with the account", async () => {
    await sync(A, withReflection(EMPTY_PROGRESS, "aaaaaaaaaaaa", 1, "x"));
    await as(A, "select public.delete_my_account() as out");
    const { rows } = await db.query("select * from public.progress");
    expect(rows).toHaveLength(0);
  });
});

describe("two devices", () => {
  it("each sees the other's progress and notes, both ways", async () => {
    const phone = withReflection(
      EMPTY_PROGRESS,
      "pppppppppppp",
      1,
      "From the phone",
    );
    const laptop = withMark(
      EMPTY_PROGRESS,
      "llllllllllll",
      1,
      "From the laptop",
    );
    await sync(A, phone);
    const laptopAfter = await sync(A, laptop);
    expect(laptopAfter.reflections.map((r) => r.text)).toEqual([
      "From the phone",
    ]);
    const phoneAfter = await sync(A, phone);
    expect(phoneAfter.marks.map((m) => m.note)).toEqual(["From the laptop"]);
    expect(canonical(phoneAfter)).toBe(canonical(laptopAfter));
  });

  it("a write that lost the race is refused as stale, and the retry keeps both", async () => {
    const one = withReflection(EMPTY_PROGRESS, "oooooooooooo", 1, "one");
    const two = withReflection(EMPTY_PROGRESS, "tttttttttttt", 1, "two");
    const base = await pull(A);
    await push(
      A,
      base.rev,
      splitJournal(JSON.parse(serialize(one))).doc,
      splitJournal(JSON.parse(serialize(one))).journal,
    );
    const { doc, journal } = splitJournal(JSON.parse(serialize(two)));
    expect(await refusal(push(A, base.rev, doc, journal))).toBe("stale");
    const after = await sync(A, two);
    expect(after.reflections.map((r) => r.text).sort()).toEqual(["one", "two"]);
  });

  it("a Start over on one device is honoured on the other", async () => {
    const shared = withReflection(EMPTY_PROGRESS, "ssssssssssss", 1, "before");
    await sync(A, shared);
    const restarted = startedOver(shared, T + 100);
    await sync(A, restarted);
    // The other device still holds the old work, and syncs.
    const other = await sync(A, shared);
    expect(other.reflections).toEqual([]);
    expect(other.reset?.gen).toBe(1);
  });

  it("keep a reading plan, with no change to the table", async () => {
    const made = {
      id: "plan00000001",
      seq: 1,
      what: ["testament:nt"],
      start: "2026-11-04",
      end: "2026-12-03",
      begun: [1, T] as [number, number],
      at: T,
      day,
    };
    await sync(A, { ...EMPTY_PROGRESS, plans: [made], clock: 1 });
    expect((await sync(A, EMPTY_PROGRESS)).plans).toEqual([made]);
  });

  it("keeps what an older build doesn't know, and an older build can't write over a newer copy", async () => {
    const future = {
      ...JSON.parse(serialize(EMPTY_PROGRESS)),
      prayers: [{ id: "x1x1x1x1x1x1", seq: 1 }],
    };
    await push(A, 0, future);
    const pulled = await pull(A);
    const kept = parseStored(
      JSON.stringify(joinJournal(pulled.doc!, pulled.journal)),
    ).state;
    const back = JSON.parse(serialize(mergeProgress(EMPTY_PROGRESS, kept)));
    expect(back.prayers).toEqual([{ id: "x1x1x1x1x1x1", seq: 1 }]);

    await push(A, pulled.rev, { ...future, v: 3 });
    expect(
      await refusal(
        push(A, pulled.rev + 1, JSON.parse(serialize(EMPTY_PROGRESS))),
      ),
    ).toBe("newer");
  });
});

describe("caps", () => {
  it("refuses a 2,001-character reflection, and keeps what was saved", async () => {
    await sync(A, withReflection(EMPTY_PROGRESS, "aaaaaaaaaaaa", 1, "kept"));
    const doc = JSON.parse(serialize(EMPTY_PROGRESS));
    doc.reflections = [
      { id: "bbbbbbbbbbbb", seq: 2, session: "ruth-1", at: T, day },
    ];
    expect(
      await refusal(push(A, 1, doc, { "reflections/0": "x".repeat(2001) })),
    ).toBe("too-long");
    expect(
      await refusal(push(A, 1, doc, { "reflections/0": "x".repeat(2000) })),
    ).toBe("accepted");
    expect(
      await refusal(push(A, 2, doc, { "marks/0": "x".repeat(4001) })),
    ).toBe("too-long");
    expect((await pull(A)).journal).toEqual({
      "reflections/0": "x".repeat(2000),
    });
  });

  it("refuses an account past its size cap", async () => {
    const doc = JSON.parse(serialize(EMPTY_PROGRESS));
    doc.extraBlob = "x".repeat(6_000_001);
    expect(await refusal(push(A, 0, doc))).toBe("too-big");
    expect((await pull(A)).rev).toBe(0);
  });

  it("refuses past the entry caps", async () => {
    const journal = Object.fromEntries(
      Array.from({ length: 20_001 }, (_, i) => [`marks/${i}`, "n"]),
    );
    expect(
      await refusal(push(A, 0, JSON.parse(serialize(EMPTY_PROGRESS)), journal)),
    ).toBe("too-many");
    const doc = JSON.parse(serialize(EMPTY_PROGRESS));
    doc.reads = Array.from({ length: 200_001 }, () => 0);
    expect(await refusal(push(A, 0, doc))).toBe("too-many");
  });

  it("refuses a burst past the write rate, and the count stands", async () => {
    const doc = JSON.parse(serialize(EMPTY_PROGRESS));
    let rev = 0;
    for (let i = 0; i < 30; i++) rev = await push(A, rev, doc);
    expect(rev).toBe(30);
    expect(await push(A, rev, doc)).toBe(-1);
    expect(await push(A, rev, doc)).toBe(-1);
    expect((await pull(A)).rev).toBe(30);
    // Another reader is untouched.
    expect(await push(B, 0, doc)).toBe(1);
  });

  it("refuses settings that aren't Myrtle's", async () => {
    const doc = JSON.parse(serialize(EMPTY_PROGRESS));
    expect(
      await refusal(
        push(A, 0, doc, {}, { "myrtle-theme": { v: "ink", at: T } }),
      ),
    ).toBe("accepted");
    expect(
      await refusal(push(A, 1, doc, {}, { other: { v: "x", at: T } })),
    ).toBe("bad");
  });
});
