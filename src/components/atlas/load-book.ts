import type { AtlasBook } from "./types";

const books = new Map<string, Promise<AtlasBook>>();

/** One book's map data (/atlas/book/<id>), fetched once per page. */
export function loadBook(id: string): Promise<AtlasBook> {
  let p = books.get(id);
  if (!p) {
    p = fetch(`/atlas/book/${id}`).then((r) => {
      if (!r.ok) throw new Error(`atlas book ${id}: ${r.status}`);
      return r.json() as Promise<AtlasBook>;
    });
    p.catch(() => books.delete(id));
    books.set(id, p);
  }
  return p;
}
