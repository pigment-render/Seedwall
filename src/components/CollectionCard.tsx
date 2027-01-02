import Link from "next/link";
import { coverOf, isPhone, type Collection } from "@/lib/collections";
import { previewSize } from "@/lib/gallery";

/** A collection as a small wall of its own wallpapers, with its name and size underneath. */
export function CollectionCard({ collection: c, eager = false }: { collection: Collection; eager?: boolean }) {
  return (
    <Link href={`/gallery/${c.id}`} className={`collection${c.pack ? " collection-pack" : ""}`}>
      <span className="collection-wall">
        {coverOf(c).map((i) => (
          // eslint-disable-next-line @next/next/no-img-element -- small previews from /public or Drive
          <img key={i.id} className={isPhone(i) ? "is-phone" : undefined} src={i.previewUrl} {...previewSize(i)} alt="" loading={eager ? "eager" : "lazy"} decoding="async" referrerPolicy="no-referrer" />
        ))}
      </span>
      <span className="collection-name">
        <strong>{c.title}</strong>
        {c.isNew && <span className="new-tag">New</span>}
      </span>
      <span className="collection-size">{c.items.length} wallpapers</span>
    </Link>
  );
}
