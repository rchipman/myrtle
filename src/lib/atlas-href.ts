/** The Atlas following a book at a chapter, with a place or event marked. */
export const atlasBookHref = (book: string, chapter: number, focus?: string) =>
  `/atlas?book=${book}&chapter=${chapter}${focus ? `&at=${focus}` : ""}`;
