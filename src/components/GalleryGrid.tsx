"use client";

import { useMemo, useState } from "react";
import { getGenerator } from "@/generators";
import { previewSize, type GalleryItem } from "@/lib/gallery";
import { WallpaperDialog } from "./WallpaperDialog";

type Shape = "all" | "desktop" | "phone";
type TextFilter = "all" | "text-free" | "with-text";

/** Sets smaller than this are easier to look through than to filter. */
const FILTER_FROM = 12;

/** The wallpapers of one collection. Large sets get filters, and only the ones that would change something. */
export function GalleryGrid({ items }: { items: GalleryItem[] }) {
  const [shape, setShape] = useState<Shape>("all");
  const [text, setText] = useState<TextFilter>("all");
  const [tag, setTag] = useState("all");
  const [open, setOpen] = useState<GalleryItem | null>(null);

  const has = useMemo(() => {
    const skip = new Set(["desktop", "phone", "text-free", "with-text"]);
    const count = (t: string) => items.filter((i) => i.tags.includes(t)).length;
    return {
      shape: new Set(items.map((i) => i.height > i.width)).size > 1,
      text: new Set(items.map((i) => i.hasTextFree)).size > 1,
      tags: [...new Set(items.flatMap((i) => i.tags))].filter((t) => !skip.has(t) && count(t) < items.length).sort(),
    };
  }, [items]);
  const filters = items.length >= FILTER_FROM;

  const shown = items.filter(
    (i) =>
      (shape === "all" || (shape === "phone" ? i.height > i.width : i.width >= i.height)) &&
      (text === "all" || (text === "text-free") === i.hasTextFree) &&
      (tag === "all" || i.tags.includes(tag)),
  );

  /** Descriptive alt: look + title (Drive titles like "Frame 3" mean nothing alone), shape and size. */
  const altFor = (i: GalleryItem) => {
    const name = getGenerator(i.generator)?.name;
    const label = name && !i.title.startsWith(name) ? `${name} (${i.title})` : i.title;
    return `${label}: ${i.height > i.width ? "phone" : "desktop"} wallpaper, ${i.width}×${i.height}`;
  };

  const chips = <T extends string>(value: T, set: (v: T) => void, options: [T, string][], label: string) => (
    <div className="field">
      <span className="label">{label}</span>
      <div className="chips" role="group" aria-label={label}>
        {options.map(([v, l]) => (
          <button key={v} type="button" className="chip" aria-pressed={value === v} onClick={() => set(v)}>
            {l}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <>
      {filters && (
        <div className="filters">
          {has.shape && chips(shape, setShape, [["all", "Any"], ["desktop", "Desktop"], ["phone", "Phone"]], "Device")}
          {has.text && chips(text, setText, [["all", "Any"], ["text-free", "Text-free"], ["with-text", "With text"]], "Text")}
          {has.tags.length > 1 && (
            <div className="field">
              <label className="label" htmlFor="gf-tag">Colour or style</label>
              <select id="gf-tag" className="select" value={tag} onChange={(e) => setTag(e.target.value)}>
                <option value="all">All</option>
                {has.tags.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}
      {filters && <p className="result-count" aria-live="polite">{shown.length} wallpapers</p>}
      <div className={`gallery-grid${filters ? "" : " gallery-large"}`}>
        {shown.map((item, index) => {
          const size = previewSize(item);
          return (
            // A real link to the full image (crawlable, opens in a new tab with a modifier key); a plain click opens the dialog.
            <a
              key={item.id}
              href={item.downloadUrl}
              className={`gallery-item${item.height > item.width ? " portrait" : ""}`}
              rel={item.source === "drive" ? "noreferrer" : undefined}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                e.preventDefault();
                setOpen(item);
              }}
            >
              <div className="gi-media">
                {/* eslint-disable-next-line @next/next/no-img-element -- remote Drive thumbnails, no optimiser needed */}
                <img
                  src={item.previewUrl}
                  alt={altFor(item)}
                  width={size.width}
                  height={size.height}
                  loading={index < 4 ? "eager" : "lazy"}
                  fetchPriority={index === 0 ? "high" : undefined}
                  decoding="async"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="gi-body">
                <strong>{item.title}</strong>
                <span className="tag">{item.height > item.width ? "phone" : "desktop"}{item.hasTextFree ? " · no text" : ""}</span>
              </div>
            </a>
          );
        })}
      </div>
      {!shown.length && <p className="empty">No wallpapers match those filters.</p>}
      <WallpaperDialog item={open} onClose={() => setOpen(null)} />
    </>
  );
}
