import manifest from "../../content/art/portraits.json";
import { PortraitAsset } from "./content/schema";

const portraits = new Map(
  manifest.portraits.map((p) => {
    const asset = PortraitAsset.parse(p);
    return [asset.id, asset] as const;
  }),
);

export function getPortrait(id: string | undefined): PortraitAsset | undefined {
  return id ? portraits.get(id) : undefined;
}

export function allPortraits(): PortraitAsset[] {
  return [...portraits.values()];
}

export function portraitSrc(
  id: string,
  variant: "medallion" | "bust" | "face",
) {
  return `/art/portraits/${id}-${variant}.webp`;
}
