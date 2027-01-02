# Fighter jets: two looks, three airframes

**Why.** A visitor asked for fighter jet wallpapers "just like" the Formula 1 one (Open Wheel).

**Goal.** Two new looks that share the same three original jets:

- **Afterburner** (`afterburner`): clean line work, sibling of Open Wheel. Top, side or both to one scale.
- **Formation** (`formation`): the jets as shaded solids flying over a sea of clouds at dusk, with trails.

**Jets.** Delta with canards (one engine), twin-tail (two engines), stealth (faceted, flat nozzles).
Recognisable as types, not copies of real aircraft. No insignia, national markings or real names.

**Anti-goals.** Changing any existing look, render hash or seed pool. New dependencies. SVG filters in Afterburner.

## Approaches

1. Line drawing with three jets, as its own look. **Picked.**
2. Sky scene with a formation. **Also picked.** It is a second look, not a mode of the first,
   because the two would share almost no settings.
3. One generic jet. Dropped: "jets" asks for variety.
4. A jet option inside Open Wheel. Dropped: its name, guide and settings are all about a car.

## How

- `shared/jets.ts` holds each airframe as numbers in millimetres (fuselage stations, wing, tail and fin
  corners, canopy, nozzles). Afterburner draws plan and side views from it; Formation builds a mesh from it.
- The seed varies fin sweep, load under the wings, panel lines and nozzle petals in Afterburner, and the sky,
  clouds and small position errors in Formation.
- Both keep the jets clear of the quote and the lock screen clock, and both support true black.
