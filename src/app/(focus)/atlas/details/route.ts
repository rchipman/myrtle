import { atlasDetails } from "@/lib/atlas";

/**
 * What the Atlas's place and event cards add to the map's own data (each
 * place's ideas, an event's picture, detail and sources), built once with
 * the site and fetched by the map after it starts (src/components/atlas/
 * load-details.ts). Kept out of the page so a phone parses far less first.
 */
export function GET() {
  return Response.json(atlasDetails());
}
