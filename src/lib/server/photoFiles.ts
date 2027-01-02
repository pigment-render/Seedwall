import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Embeds linked photos (see lib/photos.ts) from public/. Node-only: Cloudflare Workers have no files to
 * read, so there the links are left alone and worker.ts embeds them from the site's static assets.
 */
export const inlinePhotoFiles = (svg: string): string =>
  svg.replace(/href="\/skies\/([a-z-]+\.jpg)"/g, (link, name: string) => {
    const file = join(process.cwd(), "public", "skies", name);
    return existsSync(file) ? `href="data:image/jpeg;base64,${readFileSync(file).toString("base64")}"` : link;
  });
