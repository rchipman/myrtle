/**
 * The privacy page names every column an account keeps (account-privacy-text):
 * the migrations run for real (standinDb) and every column of every table in
 * public must have its line in STORED, and every line a column. The caps the
 * page states must be the ones progress_caps() enforces.
 */
import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { standinDb } from "../../../scripts/dev/supabase-standin";
import { CAPS_TEXT, STORED } from "./privacy-fields";

let db: PGlite;
beforeAll(async () => {
  db = await standinDb();
}, 60_000);

describe("privacy page fields", () => {
  it("has a line for every column in public, and none for a column that is gone", async () => {
    const { rows } = await db.query<{ t: string; c: string }>(
      `select table_name as t, column_name as c
         from information_schema.columns
        where table_schema = 'public'
        order by 1, ordinal_position`,
    );
    const columns = rows.map((r) => `${r.t}.${r.c}`);
    expect(columns.length).toBeGreaterThan(0);
    expect(columns.filter((c) => !(c in STORED))).toEqual([]);
    expect(Object.keys(STORED).filter((k) => !columns.includes(k))).toEqual([]);
  });

  it("states the caps progress_caps() holds", async () => {
    const { rows } = await db.query<{ caps: Record<string, number> }>(
      "select public.progress_caps() as caps",
    );
    const { reflection, note, bytes } = rows[0].caps;
    const n = (v: number) => v.toLocaleString("en-US");
    expect(CAPS_TEXT).toContain(`${n(reflection)} characters`);
    expect(CAPS_TEXT).toContain(`${n(note)}`);
    expect(CAPS_TEXT).toContain(`${bytes / 1_000_000} MB`);
  });
});
