import type { Certainty } from "./schema";

/**
 * How each certainty level looks and reads. The border style is the same
 * vocabulary maps use for routes and pins: solid → dashed → dotted.
 */
export const CERTAINTY: Record<
  Certainty,
  {
    label: string;
    short: string;
    border: "double" | "solid" | "dashed" | "dotted";
    description: string;
  }
> = {
  scripture: {
    label: "Scripture says",
    short: "Scripture",
    border: "double",
    description:
      "What the biblical text states, with its reference. A statement about the text, not a historical verdict.",
  },
  consensus: {
    label: "Historical consensus",
    short: "Consensus",
    border: "solid",
    description:
      "Broadly accepted by mainstream historians and archaeologists.",
  },
  debated: {
    label: "Debated",
    short: "Debated",
    border: "dashed",
    description:
      "Credible scholars disagree. We give the main positions briefly.",
  },
  tradition: {
    label: "Tradition",
    short: "Tradition",
    border: "dashed",
    description:
      "From later religious tradition — church fathers, Jewish tradition, local traditions — not independently verified.",
  },
  speculative: {
    label: "Speculative",
    short: "Speculative",
    border: "dotted",
    description:
      "An informed guess or reconstruction: approximate routes, uncertain locations or dates, artistic reconstructions.",
  },
};
