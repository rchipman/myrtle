/**
 * check:db:live (account-db-live; docs/plans/supabase-check.md, parts 2 and
 * 4): the hosted Supabase project against the repo. Read-only; needs the
 * Supabase CLI signed in, so it isn't part of build:main. Run it before
 * accounts open anywhere, and after a migration is pushed.
 *
 *   1. The migrations recorded there are the files in supabase/migrations.
 *   2. Its schema is the one those files make (run here in PGlite): columns,
 *      constraints, indexes, policies, triggers, functions, and what a
 *      visitor, a signed-in reader and the server's own key may touch.
 *   3. Its sign-in settings are those supabase/hosted declares.
 *   4. Supabase's own advisors find nothing that db.json's `accepted` doesn't
 *      give a reason for.
 *
 *   npm run check:db:live
 */
import { execFile } from "node:child_process";
import {
  cpSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { standinDb } from "../dev/supabase-standin";

const ROOT = join(import.meta.dirname, "..", "..");
const PROJECT = "yzgllgdolbeewuubreds";
const run = promisify(execFile);

const { accepted } = JSON.parse(
  readFileSync(join(import.meta.dirname, "db.json"), "utf8"),
) as { accepted: Record<string, string> };

/** One row per thing the migrations make, `what` naming it. */
const SCHEMA = `
with ours as (select oid, nspname from pg_namespace where nspname in ('public', 'myrtle_private')),
roles as (select unnest(array['anon', 'authenticated', 'service_role']) as role)
select 'column ' || n.nspname || '.' || c.relname || '.' || a.attname as what,
  format_type(a.atttypid, a.atttypmod) || case when a.attnotnull then ' not null' else '' end
    || coalesce(' default ' || pg_get_expr(d.adbin, d.adrelid), '') as def
from pg_attribute a join pg_class c on c.oid = a.attrelid join ours n on n.oid = c.relnamespace
left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
where c.relkind in ('r', 'v', 'm', 'p') and a.attnum > 0 and not a.attisdropped
union all
select 'table ' || n.nspname || '.' || c.relname, 'kind ' || c.relkind::text || ' rls ' || c.relrowsecurity::text
from pg_class c join ours n on n.oid = c.relnamespace where c.relkind in ('r', 'v', 'm', 'p')
union all
select 'constraint ' || n.nspname || '.' || k.conname, pg_get_constraintdef(k.oid)
from pg_constraint k join ours n on n.oid = k.connamespace where k.contype <> 'n'
union all
select 'index ' || schemaname || '.' || indexname, indexdef
from pg_indexes where schemaname in (select nspname from ours)
union all
select 'policy ' || schemaname || '.' || tablename || '.' || policyname,
  concat_ws(' | ', permissive, roles::text, cmd, qual, with_check)
from pg_policies where schemaname in (select nspname from ours)
union all
select 'trigger ' || t.tgrelid::regclass || '.' || t.tgname, pg_get_triggerdef(t.oid) || ' enabled ' || t.tgenabled::text
from pg_trigger t join pg_proc p on p.oid = t.tgfoid join ours n on n.oid = p.pronamespace
where not t.tgisinternal
union all
select 'function ' || p.oid::regprocedure, pg_get_functiondef(p.oid)
from pg_proc p join ours n on n.oid = p.pronamespace
union all
select 'may run ' || r.role || ' ' || p.oid::regprocedure, 'yes'
from pg_proc p join ours n on n.oid = p.pronamespace cross join roles r
where has_function_privilege(r.role, p.oid, 'execute')
union all
select 'may ' || lower(op) || ' ' || r.role || ' ' || n.nspname || '.' || c.relname, 'yes'
from pg_class c join ours n on n.oid = c.relnamespace cross join roles r
cross join unnest(array['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER']) op
where c.relkind in ('r', 'v', 'm', 'p') and has_table_privilege(r.role, c.oid, op)
union all
select 'may use ' || r.role || ' ' || n.nspname, 'yes'
from ours n cross join roles r where has_schema_privilege(r.role, n.oid, 'usage')`;

const failures: string[] = [];

/** The last line of the CLI's output that is JSON; -o json spreads over many. */
function lastJson(out: string): unknown {
  const at = out.search(/^[{[]/m);
  if (at < 0) throw new Error(`no JSON from the CLI: ${out.slice(0, 200)}`);
  const text = out.slice(at);
  try {
    return JSON.parse(text);
  } catch {
    return JSON.parse(text.split("\n")[0]);
  }
}

async function main() {
  // The link is kept out of the repo.
  const dir = mkdtempSync(join(tmpdir(), "myrtle-db-live-"));
  const cli = async (...args: string[]) => {
    try {
      const { stdout } = await run(
        "npx",
        ["--yes", "supabase", "--workdir", dir, ...args],
        { cwd: ROOT, maxBuffer: 64 * 1024 * 1024 },
      );
      return stdout;
    } catch (e) {
      const { stdout, stderr } = e as { stdout?: string; stderr?: string };
      throw new Error(
        `supabase ${args.slice(0, 2).join(" ")}: ${(stderr || stdout || String(e)).trim().slice(-400)}`,
      );
    }
  };
  const query = async <T>(sql: string) =>
    (
      lastJson(await cli("db", "query", "--remote", "--read-only", sql)) as {
        rows: T[];
      }
    ).rows;

  try {
    cpSync(
      join(ROOT, "supabase", "hosted", "supabase"),
      join(dir, "supabase"),
      {
        recursive: true,
      },
    );
    await cli("link", "--project-ref", PROJECT);

    type Row = { what: string; def: string };
    const [recorded, live, here, config, security, performance] =
      await Promise.all([
        query<{ version: string }>(
          "select version from supabase_migrations.schema_migrations order by 1",
        ),
        query<Row>(SCHEMA),
        standinDb().then(async (db) => (await db.query<Row>(SCHEMA)).rows),
        cli("config", "diff", "--remote"),
        cli(
          "db",
          "advisors",
          "--remote",
          "--type",
          "security",
          "--level",
          "info",
        ),
        cli(
          "db",
          "advisors",
          "--remote",
          "--type",
          "performance",
          "--level",
          "info",
        ),
      ]);

    const files = readdirSync(join(ROOT, "supabase", "migrations"))
      .filter((f) => f.endsWith(".sql"))
      .map((f) => f.split("_")[0])
      .sort();
    const applied = recorded.map((r) => r.version);
    if (files.join() !== applied.join())
      failures.push(
        `migrations: files ${files.join()}; applied ${applied.join()}`,
      );

    const liveDefs = new Map(live.map((r) => [r.what, r.def]));
    const hereDefs = new Map(here.map((r) => [r.what, r.def]));
    for (const [what, def] of hereDefs)
      if (!liveDefs.has(what))
        failures.push(`not on the live project: ${what}`);
      else if (liveDefs.get(what) !== def) failures.push(`differs: ${what}`);
    for (const what of liveDefs.keys())
      if (!hereDefs.has(what))
        failures.push(`on the live project, in no migration: ${what}`);

    const { changes } = lastJson(config) as {
      changes: { path: string[]; declared: boolean }[];
    };
    for (const c of changes)
      if (c.declared) failures.push(`setting differs: ${c.path.join(".")}`);

    const found = [security, performance].flatMap(
      (out) =>
        (lastJson(out) as { results: { cacheKey: string; title: string }[] })
          .results,
    );
    for (const f of found)
      if (!accepted[f.cacheKey])
        failures.push(`advisor: ${f.title} (${f.cacheKey})`);

    if (failures.length) {
      console.log(`check:db:live: ${failures.length} problem(s):`);
      for (const f of failures) console.log(`  - ${f}`);
      process.exitCode = 1;
      return;
    }
    console.log(
      `check:db:live: ${files.length} migrations applied, ${live.length} schema entries and the declared settings match, ${found.length} advisor findings all accepted.`,
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

main().catch((e: Error) => {
  console.error(`check:db:live: ${e.message}`);
  process.exit(1);
});
