/**
 * check:db (tfl-kit-db; plan in docs/plans/supabase-check.md): Myrtle's
 * database rules, checked against the real migrations in Postgres (PGlite,
 * with supabase/standin for Supabase's auth, Vault and roles), since this Mac
 * has no Docker for the Supabase CLI. No network, no live data.
 *
 *   1. A reader sees only their own rows. Every table in public must be in
 *      scripts/check/db.json, or it fails. A visitor can touch no table and
 *      run no function but db.json's visitor list; reader a can do only what db.json allows to their
 *      own rows and nothing to reader b's; the isolation steps run through
 *      the functions; Delete my account leaves no row of a's anywhere.
 *   2. An advisor, as far as one can run here: row-level security on every
 *      table, every security definer function with its search_path set,
 *      no function in public a visitor may run past that list, and every foreign key
 *      indexed. (Supabase's own advisors, and comparing the live schema
 *      with the migrations, wait for the live project.)
 *   3. The app's queries stay fast: seeded with db.json's readers, each
 *      query's median of 9 runs against scripts/check/db-baseline.json,
 *      failing at 1.5x (a baseline under 5 ms counted as 5: a busy Mac's noise) or
 *      over 250 ms; none of those queries may scan a whole table.
 *
 *   npm run check:db              check, and log a line to db-log.jsonl
 *   npm run check:db -- --update  record today's times as the baseline
 *
 * Exit 0 pass, 1 fail (tfl-kit results).
 */
import { execSync } from "node:child_process";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import type { PGlite, Transaction } from "@electric-sql/pglite";
import { standinDb } from "../dev/supabase-standin";

const ROOT = join(import.meta.dirname, "..", "..");
const CONFIG = join(import.meta.dirname, "db.json");
const BASELINE = join(import.meta.dirname, "db-baseline.json");
const SLOWER = 1.5;
const LIMIT_MS = 250;
/** Timer noise: a baseline under this counts as this, for the 1.5x. */
const FLOOR_MS = 5;

type Config = {
  tables: Record<string, { owner: string; reader: string[]; why: string }>;
  functions: string[];
  /** The functions a visitor may run too (check_invite: is a code open?). */
  visitor?: string[];
  isolation: Array<{ as: "a" | "b" | "admin"; sql: string; expect: string }>;
  seed: { readers: number; sql: string };
  queries: Record<string, string>;
};

const cfg = JSON.parse(readFileSync(CONFIG, "utf8")) as Config;
const update = process.argv.includes("--update");
const failures: string[] = [];
const fail = (s: string) => failures.push(s);

const A = "00000000-0000-4000-8000-00000000000a";
const B = "00000000-0000-4000-8000-00000000000b";
const OPS = ["select", "insert", "update", "delete"] as const;

/** Runs `fn` as a signed-in reader (or the visitor), then rolls back. `prep`
 * runs first as the admin, in the same transaction. */
async function as<T>(
  db: PGlite,
  who: string | null,
  fn: (tx: Transaction) => Promise<T>,
  keep = false,
  prep?: (tx: Transaction) => Promise<unknown>,
): Promise<T> {
  let out: T | undefined;
  const run = db.transaction(async (tx) => {
    if (prep) await prep(tx);
    await tx.query(`set local role ${who ? "authenticated" : "anon"}`);
    if (who)
      await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [
        who,
      ]);
    out = await fn(tx);
    if (!keep) await tx.rollback();
  });
  await run;
  return out as T;
}

/**
 * Whether `sql` is refused: a permission error (42501, which row-level
 * security's own refusals use too) or no row touched. Any other error (a
 * duplicate key, a missing column) proves nothing, so it fails the check.
 */
async function refused(tx: Transaction, sql: string, params: unknown[] = []) {
  try {
    await tx.query("savepoint probe");
    const r = await tx.query(sql, params);
    await tx.query("release savepoint probe");
    return (r.affectedRows ?? 0) === 0 && r.rows.length === 0;
  } catch (e) {
    await tx.query("rollback to savepoint probe");
    const code = (e as { code?: string }).code;
    if (code !== "42501")
      fail(`probe inconclusive (${code}): ${sql}: ${(e as Error).message}`);
    return true;
  }
}

function opSql(op: (typeof OPS)[number], table: string, owner: string) {
  switch (op) {
    case "select":
      return `select * from public.${table} where ${owner} = $1`;
    case "insert":
      return `insert into public.${table} (${owner}) values ($1)`;
    case "update":
      return `update public.${table} set ${owner} = ${owner} where ${owner} = $1`;
    case "delete":
      return `delete from public.${table} where ${owner} = $1`;
  }
}

async function readersApart(db: PGlite) {
  const { rows: tables } = await db.query<{ name: string; rls: boolean }>(
    `select c.relname as name, c.relrowsecurity as rls from pg_class c
       join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r' order by 1`,
  );
  const listed = Object.keys(cfg.tables);
  for (const t of tables)
    if (!listed.includes(t.name))
      fail(`table ${t.name} has no rules in scripts/check/db.json`);
  for (const name of listed)
    if (!tables.some((t) => t.name === name))
      fail(`db.json lists ${name}, which no migration makes`);

  // Both readers made the way sign-in makes them; b with rows of every kind
  // already, so a has something of b's to reach for. a's come in isolation.
  await db.query("insert into auth.users (id) values ($1), ($2)", [A, B]);
  await as(
    db,
    B,
    (tx) =>
      tx.query(
        "select public.push_progress(0, '{\"v\":2}'::jsonb, '{}'::jsonb, '{}'::jsonb)",
      ),
    true,
  );

  for (const step of cfg.isolation) {
    const run = (tx: Transaction | PGlite) =>
      tx.query<{ v: unknown }>(`select (${step.sql}) as v`);
    try {
      const r =
        step.as === "admin"
          ? await run(db)
          : await as(db, step.as === "a" ? A : B, run, true);
      const got = r.rows[0]?.v;
      if (String(got) !== step.expect)
        fail(
          `as ${step.as}: ${step.sql.slice(0, 60)}… gave ${String(got)}, not ${step.expect}`,
        );
    } catch (e) {
      fail(
        `as ${step.as}: ${step.sql.slice(0, 60)}… failed: ${(e as Error).message}`,
      );
    }
  }

  for (const [table, rule] of Object.entries(cfg.tables)) {
    if (!tables.some((t) => t.name === table)) continue;
    // Column grants: even one column held for an operation db.json doesn't
    // list lets a reader read or change through it.
    for (const op of ["select", "insert", "update"] as const) {
      const { rows } = await db.query<{ anon: boolean; authed: boolean }>(
        `select has_any_column_privilege('anon', $1, $2) as anon,
                has_any_column_privilege('authenticated', $1, $2) as authed`,
        [`public.${table}`, op],
      );
      if (rows[0].anon) fail(`a visitor holds ${op} on columns of ${table}`);
      if (rows[0].authed && !rule.reader.includes(op))
        fail(
          `readers hold ${op} on columns of ${table}, which db.json doesn't allow`,
        );
    }
    for (const op of OPS) {
      const sql = opSql(op, table, rule.owner);
      // An insert probe's target row is taken away first (as the admin,
      // rolled back after), so it's refused for its rule, not a duplicate key.
      const prep = (id: string) =>
        op === "insert"
          ? (tx: Transaction) =>
              tx.query(`delete from public.${table} where ${rule.owner} = $1`, [
                id,
              ])
          : undefined;
      const probe = (
        who: string | null,
        target: string,
        what: string,
        allowed: boolean,
      ) =>
        as(
          db,
          who,
          async (tx) => {
            const got = !(await refused(tx, sql, [target]));
            if (got !== allowed)
              fail(
                got
                  ? `${what} can ${op} ${table}${allowed ? "" : ", which db.json doesn't allow"}`
                  : `${what} can't ${op} ${table}, which db.json allows`,
              );
          },
          false,
          prep(target),
        );
      await probe(null, A, "a visitor", false);
      await probe(A, B, "reader a (on reader b's rows)", false);
      await probe(
        A,
        A,
        "reader a (on their own rows)",
        rule.reader.includes(op),
      );
    }
  }

  // Reader b's rows, whole, before a deletes: they must come through as
  // they were, not just still be there.
  const rowsOf = async (table: string, owner: string, id: string) =>
    JSON.stringify(
      (
        await db.query(
          `select to_jsonb(t) as r from public.${table} t where ${owner} = $1 order by 1`,
          [id],
        )
      ).rows,
    );
  const before = new Map<string, string>();
  for (const [table, rule] of Object.entries(cfg.tables))
    before.set(table, await rowsOf(table, rule.owner, B));
  await as(db, A, (tx) => tx.query("select public.delete_my_account()"), true);
  for (const [table, rule] of Object.entries(cfg.tables)) {
    const count = async (id: string) =>
      (
        await db.query<{ n: number }>(
          `select count(*)::int as n from public.${table} where ${rule.owner} = $1`,
          [id],
        )
      ).rows[0]?.n ?? 0;
    const left = await count(A);
    if (left) fail(`Delete my account left ${left} of a's rows in ${table}`);
    if (!(await count(B)))
      fail(`reader a's Delete my account took reader b's ${table}`);
    else if ((await rowsOf(table, rule.owner, B)) !== before.get(table))
      fail(`reader a's Delete my account changed reader b's ${table}`);
  }
  for (const [who, id, want] of [
    ["a", A, 0],
    ["b", B, 1],
  ] as const) {
    const { rows } = await db.query<{ n: number }>(
      "select count(*)::int as n from auth.users where id = $1",
      [id],
    );
    if (rows[0]?.n !== want)
      fail(
        `after a's Delete my account, reader ${who}'s sign-in is ${want ? "gone" : "still there"}`,
      );
  }
}

async function advisor(db: PGlite) {
  const { rows: fns } = await db.query<{
    name: string;
    definer: boolean;
    config: string[] | null;
    anon: boolean;
    authed: boolean;
  }>(
    `select p.proname as name, p.prosecdef as definer, p.proconfig as config,
            has_function_privilege('anon', p.oid, 'execute') as anon,
            has_function_privilege('authenticated', p.oid, 'execute') as authed
       from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public'`,
  );
  for (const f of fns) {
    if (
      f.definer &&
      !(f.config ?? []).some((c) => c.startsWith("search_path="))
    )
      fail(`security definer function ${f.name} has no search_path set`);
    if (f.anon && !(cfg.visitor ?? []).includes(f.name))
      fail(`a visitor may run ${f.name}()`);
    if (f.authed && !cfg.functions.includes(f.name))
      fail(`readers may run ${f.name}(), which db.json doesn't list`);
  }
  for (const name of cfg.functions)
    if (!fns.some((f) => f.name === name))
      fail(`db.json lists ${name}(), which no migration makes`);
  const { rows: tables } = await db.query<{ name: string; rls: boolean }>(
    `select c.relname as name, c.relrowsecurity as rls from pg_class c
       join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r'`,
  );
  for (const t of tables)
    if (!t.rls) fail(`table ${t.name} has no row-level security`);
  // A foreign key with no index starting with its columns.
  const { rows: fks } = await db.query<{ fk: string; tbl: string }>(
    `select c.conname as fk, c.conrelid::regclass::text as tbl
       from pg_constraint c join pg_namespace n on n.oid = c.connamespace
      where c.contype = 'f' and n.nspname = 'public'
        and not exists (
          select 1 from pg_index i
           where i.indrelid = c.conrelid
             and (i.indkey::int2[])[0:cardinality(c.conkey) - 1] = c.conkey
        )`,
  );
  for (const f of fks) fail(`foreign key ${f.fk} on ${f.tbl} has no index`);
}

async function speed(db: PGlite): Promise<Record<string, number>> {
  for (const statement of cfg.seed.sql.split(/;\s*/).filter(Boolean))
    await db.query(
      statement,
      statement.includes("$1") ? [cfg.seed.readers] : [],
    );
  await db.query("analyze");
  const { rows } = await db.query<{ id: string }>(
    "select id from public.progress order by id limit 1 offset $1",
    [Math.floor(cfg.seed.readers / 2)],
  );
  const reader = rows[0].id;

  const scanned = new Set<string>();

  const times: Record<string, number> = {};
  for (const [name, sql] of Object.entries(cfg.queries)) {
    const runs: number[] = [];
    for (let i = 0; i < 9; i++) {
      const ms = await as(db, reader, async (tx) => {
        // The app's own query, not a stand-in: any full scan it makes of a
        // table, in public or auth, fails.
        const scans = async () =>
          new Map(
            (
              await tx.query<{ name: string; n: number }>(
                "select schemaname || '.' || relname as name, seq_scan::int as n from pg_stat_xact_user_tables where schemaname in ('public', 'auth')",
              )
            ).rows.map((r) => [r.name, r.n]),
          );
        const before = await scans();
        const t = performance.now();
        await tx.query(sql);
        const took = performance.now() - t;
        for (const [table, n] of await scans())
          if (n > (before.get(table) ?? 0))
            scanned.add(`${name}: a full scan of ${table}`);
        return took;
      });
      runs.push(ms);
    }
    runs.sort((x, y) => x - y);
    times[name] = Math.round(runs[4] * 10) / 10;
  }
  for (const s of scanned) fail(s);
  const base = existsSync(BASELINE)
    ? (JSON.parse(readFileSync(BASELINE, "utf8")) as Record<string, number>)
    : {};
  for (const [name, ms] of Object.entries(times)) {
    if (ms > LIMIT_MS) fail(`${name}: ${ms} ms, over ${LIMIT_MS} ms`);
    else if (
      !update &&
      base[name] &&
      ms > Math.max(base[name], FLOOR_MS) * SLOWER
    )
      fail(
        `${name}: ${ms} ms, over ${SLOWER}x the baseline's ${base[name]} ms (a baseline under ${FLOOR_MS} ms counts as ${FLOOR_MS})`,
      );
    else if (!update && !base[name])
      fail(
        `${name}: no baseline; run npm run check:db -- --update once it looks right`,
      );
  }
  if (update) writeFileSync(BASELINE, JSON.stringify(times, null, 2) + "\n");
  return times;
}

async function main() {
  const started = performance.now();
  // Each part on its own fresh database, so one can't hide another's rows.
  await readersApart(await standinDb());
  await advisor(await standinDb());
  const times = await speed(await standinDb());

  let commit = "";
  try {
    commit = execSync("git rev-parse --short HEAD", {
      cwd: ROOT,
      stdio: ["ignore", "pipe", "ignore"],
    })
      .toString()
      .trim();
  } catch {}
  const kit = JSON.parse(readFileSync(join(ROOT, ".tfl-kit.json"), "utf8")) as {
    checks?: { logs?: string };
  };
  const logs = (kit.checks?.logs ?? "docs/tfl-kit").replace(
    /^~(?=\/)/,
    homedir(),
  );
  mkdirSync(logs, { recursive: true });
  appendFileSync(
    join(logs, "db-log.jsonl"),
    JSON.stringify({
      date: new Date().toISOString().slice(0, 10),
      commit,
      tables: Object.keys(cfg.tables).length,
      failed: failures.length,
      times,
      seconds: Math.round((performance.now() - started) / 100) / 10,
      ...(update && { updated: true }),
    }) + "\n",
  );

  const tables = Object.keys(cfg.tables).join(", ");
  if (failures.length) {
    console.log(`check:db: ${failures.length} problem(s):`);
    for (const f of failures) console.log(`  - ${f}`);
    process.exit(1);
  }
  console.log(
    `check:db: readers kept apart in ${tables}; advisor clean; ${Object.entries(
      times,
    )
      .map(([n, ms]) => `${n} ${ms} ms`)
      .join(", ")}${update ? " (baseline recorded)" : ""}.`,
  );
}

void main();
