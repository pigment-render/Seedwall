// Cloudflare entry point. Wraps the OpenNext worker that `opennextjs-cloudflare build` writes.
//
// PNG rasterising (resvg) can't run on Workers. Until the Pigment renderer (github.com/pigment-render)
// replaces it, PNG requests to the image API go to PNG_ORIGIN when one is set, and otherwise get a 503
// saying PNGs are coming back with Pigment, with a link to the SVG (a 503 tells crawlers the outage is
// temporary). SVG and JSON responses, and every page, are served here.
import { browserCacheControl } from "./src/lib/browserCache";
import { embedPhotos, hasPhotos } from "./src/lib/photos";
// @ts-expect-error: generated at build time
import { default as handler } from "./.open-next/worker.js";

interface Env { PNG_ORIGIN?: string; ASSETS: Fetcher; [key: string]: unknown }

const PNG_ROUTES = /^\/api\/(render|daily|s\/[^/]+|u\/[^/]+)\/?$/;

export function isPngRequest(url: URL): boolean {
  const format = url.searchParams.get("format");
  return PNG_ROUTES.test(url.pathname) && format !== "svg" && format !== "json";
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    if ((request.method === "GET" || request.method === "HEAD") && isPngRequest(url) && !env.PNG_ORIGIN) {
      const svg = new URL(url);
      svg.searchParams.set("format", "svg");
      const notice = [
        "PNG export is paused while Seedwall moves to Pigment, its new renderer. PNGs will be back soon.",
        `Until then, here is the same image as SVG: ${svg}`,
        "",
      ].join("\n");
      return new Response(notice, {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8", "Retry-After": "86400", "Cache-Control": "no-store", "Access-Control-Allow-Origin": "*", Link: `<${svg}>; rel="alternate"; type="image/svg+xml"` },
      });
    }
    if (env.PNG_ORIGIN && (request.method === "GET" || request.method === "HEAD") && isPngRequest(url)) {
      const upstream = new URL(url.pathname + url.search, env.PNG_ORIGIN);
      const res = await fetch(upstream, { method: request.method, headers: { accept: request.headers.get("accept") ?? "*/*" } });
      const headers = new Headers(res.headers);
      for (const h of ["x-vercel-id", "x-vercel-cache", "server", "strict-transport-security"]) headers.delete(h);
      return new Response(res.body, { status: res.status, headers });
    }
    const res: Response = await handler.fetch(request, env, ctx);
    const cache = res.headers.get("Cache-Control"), fresh = browserCacheControl(url.pathname, cache);
    if (fresh && fresh !== cache) {
      const headers = new Headers(res.headers);
      headers.set("Cache-Control", fresh);
      return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
    }
    // An SVG opened on its own can't load the photos some looks link to, so put them in the file.
    if (!url.pathname.startsWith("/api/") || !res.headers.get("Content-Type")?.startsWith("image/svg+xml") || !res.body) return res;
    const svg = await res.text(), headers = new Headers(res.headers);
    if (!hasPhotos(svg)) return new Response(svg, { status: res.status, headers });
    headers.delete("Content-Length");
    headers.delete("ETag");
    const full = await embedPhotos(svg, async (path) => {
      const photo = await env.ASSETS.fetch(new URL(path, url));
      if (!photo.ok) throw new Error(`photo ${path}: ${photo.status}`);
      return `data:image/jpeg;base64,${Buffer.from(await photo.arrayBuffer()).toString("base64")}`;
    });
    return new Response(full, { status: res.status, headers });
  },
} satisfies ExportedHandler<Env>;
