/** "Wikimedia Commons" for a Commons page, else the site's own host name. */
export const sourceName = (url: string) => {
  const host = new URL(url).hostname.replace(/^www\./, "");
  return host === "commons.wikimedia.org" ? "Wikimedia Commons" : host;
};
