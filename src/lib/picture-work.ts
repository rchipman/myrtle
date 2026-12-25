/**
 * Which work a picture file shows (go-further-same-picture-two-files): the
 * same painting can be saved twice under two names (Bloch's Sermon on the
 * Mount as a stop picture and as an idea picture), and both name the source
 * record they were cut from. Two files with one source are one picture, so
 * a stop that shows one never shows the other.
 *
 * The key is the record's own name: a Commons file title, decoded, spaces as
 * underscores and case folded, so `File:A%20b.jpg` and `File:A_b.jpg` agree.
 * The whole title is kept, "?" included (Commons titles such as
 * "Toulouse(?)" carry one). Only a Commons file names a work: a picture
 * with no source, or one citing another page (a museum's collection, an
 * article several pictures may share), is its own work.
 */
const COMMONS_FILE = /^https?:\/\/commons\.wikimedia\.org\/wiki\/(File:.+)$/i;

export function workOf(img: { src: string; sourceUrl?: string }): string {
  const file = img.sourceUrl?.match(COMMONS_FILE)?.[1];
  if (!file) return img.src;
  let name = file;
  try {
    name = decodeURIComponent(name);
  } catch {
    // a stray % in a title: keep it as written
  }
  return `work:${name.replace(/ /g, "_").toLowerCase()}`;
}

type Picture = {
  src: string;
  sourceUrl?: string;
  swap?: { src: string; sourceUrl?: string };
};

/** Every key a picture is known by: its file, its work, and its nudity
 * swap's file and work. A picture is shown when any of them is. */
export const pictureKeys = (img: Picture): string[] => [
  img.src,
  workOf(img),
  ...(img.swap ? [img.swap.src, workOf(img.swap)] : []),
];
