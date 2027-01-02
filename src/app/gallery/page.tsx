import type { Metadata } from "next";
import { CollectionCard } from "@/components/CollectionCard";
import { CollectionFinder } from "@/components/CollectionFinder";
import { DrivePackButton } from "@/components/DrivePackButton";
import { JsonLd } from "@/components/JsonLd";
import { absoluteUrl, pageMetadata, AUTHOR_ID } from "@/config/seo";
import { collectionsFrom } from "@/lib/collections";
import { getGallery } from "@/lib/galleryData";

export const metadata: Metadata = pageMetadata({
  title: "Gallery: free desktop & phone wallpapers",
  description:
    "Free wallpaper collections for desktop and phone: the Cutting Mat pack for MacBook and iPhone, and a set from every Seedwall look. Download one or open it in the studio.",
  path: "/gallery",
  image: "/og/gallery.png",
});

// Re-read the Drive folder at most once an hour.
export const revalidate = 3600;

export default async function GalleryPage() {
  const items = await getGallery();
  const collections = collectionsFrom(items);
  const structured = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Seedwall wallpaper gallery",
    url: absoluteUrl("/gallery"),
    author: { "@id": AUTHOR_ID },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: collections.length,
      // A look's own page is the main one for it, so that is what the list points at.
      itemListElement: collections.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.title, url: absoluteUrl(c.pack ? `/gallery/${c.id}` : `/generators/${c.id}`) })),
    },
  };
  return (
    <div className="container section">
      <JsonLd data={structured} />
      <div className="section-head">
        <div>
          <h1 className="page-h1">Wallpaper collections</h1>
          <p>{items.length} wallpapers in {collections.length} sets, newest looks first. Open a set to download from it or to change one in the studio.</p>
        </div>
        <DrivePackButton primary />
      </div>
      <CollectionFinder names={collections.map((c) => `${c.title} ${c.text}`)}>
        {collections.map((c, i) => <CollectionCard key={c.id} collection={c} eager={i < 4} />)}
      </CollectionFinder>
    </div>
  );
}
