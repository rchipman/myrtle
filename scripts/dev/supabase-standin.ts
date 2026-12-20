/**
 * A Supabase stand-in for this Mac, which has no Docker (account-sync).
 * standinDb() is Postgres in-process (PGlite) with supabase/standin's
 * stand-ins for auth and Vault and every migration in supabase/migrations,
 * as written. Run directly, it also serves the one part of Supabase's API
 * the sync uses, POST /rest/v1/rpc/<function>, as PostgREST does: the
 * caller's id from the bearer token's `sub` (not checked: this is for a
 * browser on this Mac), as the authenticated role.
 *
 *   npx tsx scripts/dev/supabase-standin.ts [port]    # default 54331
 *   NEXT_PUBLIC_ACCOUNTS=1 NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54331 \
 *     NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=standin npm run dev
 *
 * Sign-in itself isn't here: a test plants a session (standinSession) in
 * the browser's myrtle-account key. Readers are made on first call.
 */
import { readdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";

const ROOT = join(import.meta.dirname, "..", "..", "supabase");

export async function standinDb(): Promise<PGlite> {
  const db = new PGlite({ extensions: { pgcrypto } });
  await db.exec(readFileSync(join(ROOT, "standin", "supabase.sql"), "utf8"));
  const dir = join(ROOT, "migrations");
  for (const f of readdirSync(dir)
    .filter((f) => f.endsWith(".sql"))
    .sort())
    await db.exec(readFileSync(join(dir, f), "utf8"));
  return db;
}

const b64url = (v: unknown) =>
  Buffer.from(JSON.stringify(v)).toString("base64url");

/** The stand-in's secret key, for scripts that act as the project (npm run invite). */
export const STANDIN_SECRET = "standin-service";

/** A session supabase-js accepts from storage, for reader `id`, a year long. */
export function standinSession(id: string, email: string) {
  const exp = Math.floor(Date.now() / 1000) + 365 * 86_400;
  const access_token = `${b64url({ alg: "HS256", typ: "JWT" })}.${b64url({
    sub: id,
    email,
    role: "authenticated",
    aud: "authenticated",
    exp,
  })}.standin`;
  return {
    access_token,
    refresh_token: "standin",
    token_type: "bearer",
    expires_in: 365 * 86_400,
    expires_at: exp,
    user: {
      id,
      aud: "authenticated",
      role: "authenticated",
      email,
      app_metadata: { provider: "email", providers: ["email"] },
      user_metadata: {},
      created_at: new Date().toISOString(),
    },
  };
}

function subOf(auth: string | undefined): string | null {
  const token = auth?.replace(/^Bearer /, "").split(".")[1];
  if (!token) return null;
  try {
    const sub = (
      JSON.parse(Buffer.from(token, "base64url").toString()) as {
        sub?: string;
      }
    ).sub;
    return sub && /^[0-9a-f-]{36}$/.test(sub) ? sub : null;
  } catch {
    return null;
  }
}

/** Serves the RPCs on 127.0.0.1:`port`. */
export async function serveStandin(port: number) {
  const db = await standinDb();
  const server = createServer((req, res) => {
    res.setHeader("Access-Control-Allow-Origin", req.headers.origin ?? "*");
    res.setHeader("Access-Control-Allow-Headers", "*");
    res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
    if (req.method === "OPTIONS") return res.writeHead(204).end();
    const fn = /^\/rest\/v1\/rpc\/([a-z_]+)$/.exec(req.url ?? "")?.[1];
    if (req.method !== "POST" || !fn)
      return res.writeHead(404).end(JSON.stringify({ message: "not here" }));
    let body = "";
    req.on("data", (c: Buffer) => (body += c.toString()));
    req.on("end", () => {
      void (async () => {
        const sub = subOf(req.headers.authorization);
        // The stand-in's secret key (npm run invite): Supabase's service_role.
        const service =
          req.headers.authorization === `Bearer ${STANDIN_SECRET}`;
        const args = (body ? JSON.parse(body) : {}) as Record<string, unknown>;
        const names = Object.keys(args);
        try {
          const out = await db.transaction(async (tx) => {
            if (sub)
              await tx.query(
                "insert into auth.users (id) values ($1) on conflict do nothing",
                [sub],
              );
            await tx.query(
              `set local role ${service ? "service_role" : sub ? "authenticated" : "anon"}`,
            );
            if (sub)
              await tx.query(
                "select set_config('request.jwt.claim.sub', $1, true)",
                [sub],
              );
            const r = await tx.query<{ out: unknown }>(
              `select public.${fn}(${names
                .map((n, i) => `${n} => $${i + 1}`)
                .join(", ")}) as out`,
              names.map((n) =>
                typeof args[n] === "object" ? JSON.stringify(args[n]) : args[n],
              ),
            );
            return r.rows[0]?.out ?? null;
          });
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify(out));
        } catch (e) {
          res.writeHead(400, { "Content-Type": "application/json" });
          res.end(
            JSON.stringify({ code: "P0001", message: (e as Error).message }),
          );
        }
      })();
    });
  });
  await new Promise<void>((ok) => server.listen(port, "127.0.0.1", ok));
  return { db, server };
}

if (process.argv[1] === import.meta.filename) {
  const port = Number(process.argv[2] ?? 54331);
  void serveStandin(port).then(() =>
    console.log(`Supabase stand-in on http://127.0.0.1:${port}`),
  );
}
