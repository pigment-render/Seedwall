/**
 * Next marks cached pages `s-maxage=…, stale-while-revalidate=2592000`. That is meant for a CDN, but browsers obey the
 * second part too and may show a page that is up to 30 days old, without the looks added since. Cloudflare keeps
 * its own copy behind the Worker, so browsers can be told to check every time at little cost.
 */
export function browserCacheControl(path: string, current: string | null): string | null {
  return !path.startsWith("/api/") && current?.includes("s-maxage") ? "public, max-age=0, must-revalidate" : current;
}
