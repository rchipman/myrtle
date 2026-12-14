/**
 * POST /tfl/requests/action: Rob's async feedback, written to status.yaml.
 *   { kind: "note", text, page }               a note from any /tfl page
 *   { kind: "decide", id, decision, reply? }   his answer to a proposal
 * Dev only (route.dev.ts), and only from this site's own pages.
 */
import { decide, logFeedback } from "@/lib/tfl/requests";
import { DECISIONS, type Decision } from "@/lib/tfl/status";

const LOCAL = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

export async function POST(request: Request) {
  if (process.env.NODE_ENV === "production")
    return new Response("Not found", { status: 404 });
  const origin = request.headers.get("origin") ?? "";
  if (!LOCAL.test(origin))
    return Response.json({ error: "local pages only" }, { status: 403 });
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "not JSON" }, { status: 400 });
  }
  const str = (k: string) => (typeof body[k] === "string" ? body[k] : "");
  try {
    if (body.kind === "note") {
      const page = str("page").startsWith("/") ? str("page") : "/tfl";
      return Response.json({ id: logFeedback(str("text"), page) });
    }
    if (body.kind === "decide") {
      const d = str("decision") as Decision;
      if (!DECISIONS.includes(d))
        return Response.json({ error: "unknown decision" }, { status: 400 });
      decide(str("id"), d, str("reply"));
      return Response.json({ id: str("id"), decision: d });
    }
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
  return Response.json({ error: "unknown kind" }, { status: 400 });
}
