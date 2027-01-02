---
name: seedwall-wallpaper
description: Use when adding, redesigning or restyling a Seedwall wallpaper look or preset, when choosing what wallpaper to make next, or when someone asks for trendy or popular wallpaper ideas for Seedwall.
---

# Seedwall wallpaper

Every new look follows one house style: **a precise outline drawing over a real photograph, with a few calm words.**
The model to copy is High Altitude (`src/generators/high-altitude.ts`). Open its contact sheet before designing anything:

```bash
npx tsx scripts/look-sheet.ts high-altitude desktop <scratch>/model.png
```

If the owner asks for another style in so many words, follow the owner. Everything below still applies except the drawing style.

## 1. Check what is trending

Trends choose the **subject and the mood**. They never change the house style.

1. Read `trends.md` in this folder. If its date is more than 60 days old, search again and rewrite it, with a link and a date for each claim.
2. Search for: this year's phone wallpaper trends, Pinterest Predicts, the newest iOS, macOS and Android wallpapers, and the subject you were given plus "wallpaper".
3. Pick the trend that fits the subject. Tell the owner which source supports it. If none does, say that plainly.

Buyers are in the US, UK, EU and other international markets, so choose subjects that are known there.

## 2. Write the brief

Fill in every line, show it to the owner with the first contact sheet, and build from it.

| Line | What it must say |
|---|---|
| Subject | One thing people already love, drawn from original, generic geometry. No brand, badge, team, character or real product name. |
| Drawing | Outline only: a bold contour, thinner inner lines, real construction detail (panels, spokes, seams). Nearer parts hide the lines behind them. The photo shows through the body, with at most a faint tint. |
| Photo | At least two real photographs, CC0 or public domain, found through Openverse or Wikimedia Commons. Name, author and link for each. The scene is where the subject belongs. |
| Contact | How drawing and photo meet: it passes behind a peak, sits on the road, rises from the water. One preset must show this. |
| Colour | Each preset takes its mood from its photo, usually through a tint. Blues, violets, slate, deep green and neutrals lead. White lines on deep photos, near-black navy lines on bright ones. Orange may appear only as real light in a photo, never as a line, accent or flat colour. A subject known for its colour may carry it as the faint body tint, in one preset. |
| Words | Two to five words, upright, Schibsted Grotesk (`grotesk`), bottom left, size 7. A quiet thought about the subject ("Above it all."), not a slogan or a joke. White, on a soft pool of shade. |
| Presets | Six: about half deep, at least one bright, one very dark for night, one with a single large subject, one with a group. |
| Desktop | Subject in the upper right or centre, words at bottom left, calm space on the left for icons. |
| Phone | Top fifth quiet for the clock, subject in the upper middle, words above the bottom edge. Its own placement, not a crop of the desktop. |
| Seed | What it moves. It never changes the photo or the words. |

## 3. Build

1. Copy `src/generators/_template.ts` and read `CONTRIBUTING.md`. Reuse what fits: `shared/skies.ts` shows how to describe a photo (size, credit, focus, what the subject passes behind). `shared/jetLines.ts` draws jets only, so for another subject write its own file with the same method: 3D parts, far to near, each skin hiding the lines behind it. The tint and the shade pool (`ha-pool`) are inside `high-altitude.ts`; move them to `shared/` when a second look needs them, and check that High Altitude's hash stays the same.
   For a subject on the ground, record the horizon and the ground line of each photo. Put the camera at that horizon height, so that the wheels or feet touch the ground and the sizes agree.
2. Put photos in `public/<topic>/` in two sizes, as `public/skies` does, with a `CREDITS.md`. Check the licence on the photo's own page, not only in the search result.
3. Register the look **last** in `src/generators/index.ts`. That alone puts it first on the home page, in the gallery and on the looks page.
4. Add the guide in `src/content/generators/<id>.ts` and that folder's `index.ts`, and the id to the seed list in `tests/generators.test.ts`.
5. Leave existing looks and `POOL_V1` in `src/lib/seed.ts` alone. Seed links are permanent.

The PNG renderer (resvg) has two traps:
- A `<g opacity>` that falls fully outside the canvas **crashes the process**. Use `stroke-opacity` and `fill-opacity` on the shapes.
- Masks inside masks, and blend modes inside a masked group, are cut off when the group starts off the canvas. Use one mask level.

## 4. Judge it with your eyes

Render both sheets, open them, and fix and repeat until every answer is yes.

```bash
npx tsx scripts/look-sheet.ts <id> desktop <scratch>/d.png
npx tsx scripts/look-sheet.ts <id> phone <scratch>/p.png
```

- Next to High Altitude's sheet, does it look like the same artist made it?
- Can you name the subject in one second at thumbnail size?
- Is every line visible where it crosses the brightest and the darkest part of the photo?
- Are the words easy to read in every preset, and is nothing running through them?
- On the phone, is the clock area quiet and the subject whole, or clearly cropped on purpose?
- Are the six presets different from each other in photo, colour and arrangement?

Then try several seeds of two presets by passing the JSON argument shown at the top of the script.

## 5. Finish

```bash
cp tests/fixtures/render-hashes.json <scratch>/before.json
npx tsx scripts/og.ts <id>
npx tsx scripts/samples.ts <id>
npm run home:art
UPDATE_GOLDEN=1 npx vitest run tests/unchanged.test.ts
diff <scratch>/before.json tests/fixtures/render-hashes.json
npm test && npx tsc --noEmit
```

The diff must show only your look. Any other line means you changed an existing look: undo that.

Send the owner both sheets. Commit, push, open a pull request or deploy only when the owner asks.
