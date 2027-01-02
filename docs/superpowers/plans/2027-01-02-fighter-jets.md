# Fighter jets implementation plan

**Goal:** add the `afterburner` and `formation` looks. **Spec:** `../specs/2027-01-02-fighter-jets-design.md`

## Global constraints

Rules in CONTRIBUTING.md. Existing entries in `tests/fixtures/render-hashes.json` and `POOL_V1` must not change.
SVG id prefixes: `ab-` and `fm-`.

## Review focus

- Every jet × view × backdrop renders cleanly, not only the presets.
- Formation stays on the canvas for 1 to 9 jets, on desktop and phone.
- Quote or lock screen clock on: jets move out of the way.
- Labels disappear rather than smudge on thumbnails.
- True black leaves the jets visible.

## Tasks

- [x] 1. `shared/jets.ts`: `JETS: Record<JetId, Airframe>`, `quadAt()`, `jetMesh()`. Test: `tests/jets.test.ts`.
- [x] 2. `afterburner.ts`, registered, with six presets.
- [x] 3. `formation.ts`, registered, with five or more presets.
- [x] 4. Guides, `NEW_GENERATORS`, seed-sensitivity list, new render hashes, share images, gallery samples.
- [x] 5. `npx tsc --noEmit`, `npm test`, `npm run build`, and a look at every preset on desktop and phone.
