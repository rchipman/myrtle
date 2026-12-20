/**
 * What the corner sound widget offers (components/shell/sound-widget.tsx):
 * the music moods, the sounds of a scene and every piece's name, fetched
 * once per tab when the widget first needs them. Prerendered at build time,
 * so no page carries it in its own payload.
 */
import { soundCatalog } from "@/lib/content/sound-beds";

export async function GET() {
  return Response.json(soundCatalog());
}
