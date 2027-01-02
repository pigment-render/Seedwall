"use client";

import Link from "next/link";
import { useState } from "react";
import { HOME_ART, homeArtPath } from "@/lib/homeArt";

export interface HeroLook { id: string; name: string; preset: string; href: string }

/** One look, filling the hero. Tall screens get their own render, so nothing important is cropped away. */
function Art({ look, first }: { look: HeroLook; first: boolean }) {
  const wide = (ext: "avif" | "webp") => `${homeArtPath(look.id, "wide-1280", ext)} ${HOME_ART.wideSmall.w}w, ${homeArtPath(look.id, "wide", ext)} ${HOME_ART.wide.w}w`;
  return (
    <picture className={first ? undefined : "stage-in"}>
      <source media={HOME_ART.tallQuery} type="image/avif" srcSet={homeArtPath(look.id, "tall", "avif")} />
      <source media={HOME_ART.tallQuery} type="image/webp" srcSet={homeArtPath(look.id, "tall", "webp")} />
      <source type="image/avif" srcSet={wide("avif")} sizes="100vw" />
      <source type="image/webp" srcSet={wide("webp")} sizes="100vw" />
      {/* eslint-disable-next-line @next/next/no-img-element -- pre-rendered art with art direction; no optimiser needed */}
      <img
        src={homeArtPath(look.id, "wide", "webp")}
        width={HOME_ART.wide.w}
        height={HOME_ART.wide.h}
        alt={`${look.name} wallpaper, ${look.preset} preset`}
        fetchPriority={first ? "high" : undefined}
        // The first picture is painted together with the headline, never after it.
        decoding={first ? "sync" : "async"}
      />
    </picture>
  );
}

/**
 * The newest looks: one fills the hero, the rest wait in a strip of thumbnails. Only the first picture is in
 * the page's HTML; another loads when it is picked, and fades in over the one before it.
 */
export function HeroStage({ looks, children }: { looks: HeroLook[]; children: React.ReactNode }) {
  const [shown, setShown] = useState<number[]>([0]);
  const at = shown.at(-1) ?? 0, look = looks[at];
  if (!look) return null;
  return (
    <>
      <div className="stage-art">
        {shown.map((i, layer) => <Art key={`${i}-${layer === 0 && i === 0 ? "first" : "picked"}`} look={looks[i]!} first={layer === 0 && i === 0} />)}
      </div>
      <div className="container stage-copy">
        {children}
        <div className="stage-looks">
          <p className="stage-now" aria-live="polite">
            <span>{at === 0 ? `Newest look: ${look.name}` : look.name}</span>
            <Link href={look.href}>Use this wallpaper</Link>
          </p>
          <div className="stage-strip" role="group" aria-label="Newest looks">
            {looks.map((l, i) => (
              // The last two layers are enough: the one fading in and the one under it.
              <button key={l.id} type="button" aria-pressed={i === at} aria-label={`Show ${l.name}`} title={l.name} onClick={() => i !== at && setShown((s) => [s.at(-1) ?? 0, i])}>
                {/* eslint-disable-next-line @next/next/no-img-element -- a 2 KB thumbnail */}
                <img src={homeArtPath(l.id, "thumb", "webp")} width={HOME_ART.thumb.w} height={HOME_ART.thumb.h} alt="" decoding="async" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
