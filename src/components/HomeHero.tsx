import Link from "next/link";
import { GENERATORS, newestGenerators } from "@/generators";
import { HOME_ART } from "@/lib/homeArt";
import { HeroStage } from "./HeroStage";

/** The home hero: the newest look fills the screen, with the copy along the bottom and the next newest beside it. */
export function HomeHero() {
  const looks = newestGenerators(HOME_ART.looks).map((g) => {
    const preset = g.presets[0];
    return { id: g.id, name: g.name, preset: preset?.title ?? "default", href: `/studio?g=${g.id}&p=${preset?.id ?? ""}` };
  });
  return (
    <section className="stage" aria-labelledby="hero-h">
      <HeroStage looks={looks}>
        <h1 id="hero-h">Wallpapers grown from a seed.</h1>
        <div className="stage-pitch">
          <p>
            Pick one of {GENERATORS.length} looks, change the colours, add a line of your own, and download it at the exact size of your
            screen. Free, open source, no account.
          </p>
          <div className="hero-actions">
            <Link className="btn btn-primary btn-lg" href="/studio">Open the studio</Link>
            <Link className="btn btn-lg" href="/gallery">Browse the gallery</Link>
          </div>
        </div>
      </HeroStage>
    </section>
  );
}
