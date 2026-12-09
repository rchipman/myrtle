/**
 * Every question that could come up for review on My Journey, by question
 * key. Prerendered; fetched once per tab by the hub and Review now.
 */
import { reviewQuestions } from "@/app/(site)/journey/journey-props";

export async function GET() {
  return Response.json(reviewQuestions());
}
