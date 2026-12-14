/**
 * GET /tfl/requests/img/<file>: a before or after picture from docs/requests,
 * kept out of public/ so it never ships. Dev only (route.dev.ts).
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { REQUESTS_DIR } from "@/lib/tfl/status";

const TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const { name } = await params;
  const type = TYPES[name.split(".").pop()?.toLowerCase() ?? ""];
  if (process.env.NODE_ENV === "production" || !type || !/^[\w.-]+$/.test(name))
    return new Response("Not found", { status: 404 });
  try {
    const bytes = await readFile(join(REQUESTS_DIR, name));
    return new Response(bytes, {
      headers: { "content-type": type, "cache-control": "no-store" },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
