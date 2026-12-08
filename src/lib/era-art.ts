/**
 * Each era's openly licensed picture, from the opened books' pictures: the
 * atlas medallions' twin when AI art is hidden (Rob, 2026-12-07), and the
 * Read page's story in order.
 */
import { bookArt } from "@/lib/book-art";
import type { BookArtSlotKey } from "@/lib/content/schema";
import type { EraId } from "@/lib/story";

const ERA_PLAIN: Partial<Record<EraId, [string, BookArtSlotKey]>> = {
  creation: ["genesis", "hero"], // Cole, The Garden of Eden
  patriarchs: ["genesis", "setting"], // the Aamu at Beni Hasan
  exodus: ["exodus", "author"], // Champaigne, Moses
  "conquest-judges": ["ruth", "hero"], // Poussin, Summer
  kingdom: ["1-chronicles", "hero"], // Honthorst, David with his harp
  "divided-kingdom": ["2-kings", "hero"], // Angeli, Elijah taken up
  exile: ["daniel", "setting"], // a lion from Babylon's Processional Way
  return: ["nehemiah", "hero"], // Doré, Nehemiah views the walls
  jesus: ["matthew", "hero"], // Claude, The Sermon on the Mount
  "early-church": ["romans", "author"], // Rembrandt, The Apostle Paul
};

export function eraPlain(era: EraId) {
  const at = ERA_PLAIN[era];
  return at ? bookArt(...at)?.image : undefined;
}
