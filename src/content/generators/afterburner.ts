import type { GeneratorGuide } from "./types";

const guide: GeneratorGuide = {
  intro: [
    "Afterburner draws a fighter jet as clean line work, the way it might hang on a design office wall: one view from straight above, one from the side, both to the same scale. It is the airborne sibling of Open Wheel, the racing car look.",
    "There are three jets to pick from. The twin-tail has two engines and two leaning fins, the delta has one big triangular wing with small canards behind the nose, and the stealth jet is all straight facets and sawtooth edges. All three are original, generic designs with no markings, badges or real aircraft names.",
  ],
  howItWorks: [
    "Each jet is described once, in millimetres: slices through the fuselage, the corners of the wings, tail and fins, the canopy and the engine outlets. Both views are drawn from that one description, so the cockpit, wing and fins line up when the top view sits above the side view. The top view is mirrored across the centre line, so it is always symmetrical.",
    "Parts are layered from back to front, and each panel is filled with a slightly tinted background colour so it hides the lines behind it. Full-weight lines mark the edges of panels, thinner ones mark flaps, ribs and joints, and the accent colour picks out the spine, the wing and fin stripes and the exhaust flame.",
    "The seed changes the details and leaves the type of jet alone: how far the fins sweep and lean, how many ribs and panel joints there are, the nozzle petals, where the stripes sit and how many missiles hang under each wing. The flame has a row of shock diamonds, the bright beads you see in a real afterburner. In the Wind tunnel backdrop the streamlines bend around the jet for looks. They are not an airflow simulation.",
  ],
  settings: [
    { name: "Jet", text: "Twin-tail, Delta or Stealth." },
    { name: "View", text: "Top and side together, or just one. On a phone the top view stands upright with the nose pointing up." },
    { name: "Afterburner", text: "The length of the exhaust flame. At zero the engines are off and the jet is drawn a little larger." },
    { name: "Missiles", text: "Adds missiles on the wingtips and under the wings. The stealth jet carries nothing outside, so it stays the same." },
    { name: "Size and Tilt", text: "Size scales the jet, and large values let it run off the edges. Tilt turns a single view; it does nothing when both views are shown." },
    { name: "Backdrop and Dimensions", text: "Choose plain, a drafting grid or wind tunnel streamlines. The streamlines need a single view. Dimensions adds the length and wingspan in millimetres." },
  ],
  bestFor: [
    "Night sortie is the default, with both views on a dark background. Works drawing (light) and Blueprint add a grid and dimensions, and suit a desktop. On a phone, Wind tunnel and Overhead fill the screen best with one large jet, while Desert (light) keeps it small and leaves room for icons.",
    "Overhead already has a pure black background, and the True black (OLED) toggle does the same for any other preset. If you turn on the lock screen safe area, the jet is resized to sit below the clock.",
  ],
  faq: [
    { q: "Are these real aircraft?", a: "No. They are generic jets drawn for Seedwall, with proportions typical of each type. They are not copies of a real aircraft and have no connection to any air force or manufacturer." },
    { q: "What does changing the seed do?", a: "It gives you a slightly different jet of the same type: fins, panel lines, nozzles, stripes and the load under the wings can all change. Length and wingspan stay the same." },
    { q: "Why are there no streamlines when I pick Wind tunnel?", a: "They only run when one view is shown, because with both views the lines would cross the other drawing. Set View to Top or Side." },
    { q: "Can I get the same jets in a scene?", a: "Yes. The Formation look flies the same three jets over a sea of clouds." },
  ],
};

export default guide;
