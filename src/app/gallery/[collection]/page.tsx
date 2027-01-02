import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CollectionCard } from "@/components/CollectionCard";
import { DrivePackButton } from "@/components/DrivePackButton";
import { GalleryGrid } from "@/components/GalleryGrid";
import { LiveThumb } from "@/components/LiveThumb";
import { clampDescription, pageMetadata } from "@/config/seo";
import { getGenerator } from "@/generators";
import { COLLECTION_IDS, collectionsFrom } from "@/lib/collections";
import { previewSize } from "@/lib/gallery";
import { getGallery, posterFor } from "@/lib/galleryData";

export const dynamicParams = false;
export const revalidate = 3600;

export function generateStaticParams() {
  return COLLECTION_IDS.map((collection) => ({ collection }));
}

type Props = { params: Promise<{ collection: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = (await params).collection;
  const c = collectionsFrom(await getGallery()).find((x) => x.id === id);
  if (!c) return {};
  return pageMetadata({
    title: `${c.title} wallpapers`,
    description: clampDescription(`${c.items.length} free wallpapers. ${c.text}`),
    // A look already has a page with the same pictures and more to read, so search engines are sent there.
    path: c.pack ? `/gallery/${c.id}` : `/generators/${c.id}`,
    image: `/og/${c.generator}.png`,
  });
}

export default async function CollectionPage({ params }: Props) {
  const id = (await params).collection;
  const all = collectionsFrom(await getGallery());
  const at = all.findIndex((x) => x.id === id), c = all[at], gen = c && getGenerator(c.generator);
  if (!c || !gen) notFound();
  const next = Array.from({ length: 3 }, (_, k) => all[(at + 1 + k) % all.length]!);
  return (
    <div className="container section">
      <div className="section-head">
        <div>
          <nav className="eyebrow breadcrumb" aria-label="Breadcrumb">
            <ol>
              <li><Link href="/gallery">Gallery</Link></li>
              <li aria-current="page">{c.title}</li>
            </ol>
          </nav>
          <h1 className="page-h1">{c.title}</h1>
          <p>{c.text}</p>
        </div>
        {c.pack ? <DrivePackButton primary /> : <Link className="btn btn-primary" href={`/studio?g=${gen.id}&p=${gen.presets[0]?.id ?? ""}`}>Open in the studio</Link>}
      </div>
      <GalleryGrid items={c.items} />

      {!c.pack && (
        <section className="section" aria-labelledby="presets-h">
          <div className="section-head">
            <div>
              <h2 id="presets-h">Every version of it</h2>
              <p>Open one in the studio to change it and download it at your screen&apos;s size. <Link href={`/generators/${gen.id}`}>Read how {gen.name} works</Link>.</p>
            </div>
          </div>
          <div className="grid-cards">
            {gen.presets.map((p) => {
              const sample = posterFor(gen.id, p.id);
              return (
                <Link key={p.id} href={`/studio?g=${gen.id}&p=${p.id}`} className="card">
                  <div className="card-media">
                    <LiveThumb gen={gen.id} preset={p.id} w={1600} h={1000} label={p.title} poster={sample && { src: sample.previewUrl, ...previewSize(sample), alt: `${gen.name} wallpaper, ${p.title} preset` }} />
                  </div>
                  <div className="card-body"><h3>{p.title}</h3></div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <section className="section" aria-labelledby="next-h">
        <div className="section-head"><h2 id="next-h">More collections</h2></div>
        <ul className="collections">
          {next.map((n) => <li key={n.id}><CollectionCard collection={n} /></li>)}
        </ul>
      </section>
    </div>
  );
}
