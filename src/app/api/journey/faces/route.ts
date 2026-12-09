/**
 * Every card's face for My Journey (the hub's fan, Cards and Books).
 * Prerendered; fetched once per tab.
 */
import { journeyFaces } from "@/app/(site)/journey/journey-props";

export async function GET() {
  return Response.json(journeyFaces());
}
