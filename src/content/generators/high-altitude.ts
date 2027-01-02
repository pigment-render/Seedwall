import type { GeneratorGuide } from "./types";

const guide: GeneratorGuide = {
  intro: [
    "High Altitude draws Seedwall's fighter jets in clean outline over photographs of real skies: the snow peaks of the Andes, a summit standing out of cloud, a sunrise over a sea of mist and a storm front over a winter forest.",
    "The jets are the same three original designs as in Afterburner and Formation. Here they are line drawings with the sky showing through them, and each version carries a few words in large type that you can change or remove.",
  ],
  howItWorks: [
    "Every jet is a 3D model turned to its own heading, climb and bank, then drawn as outlines: fuselage, wings, panel lines, canopy, intakes and engine petals. Nearer parts hide the lines behind them, so it reads as a solid aircraft although only its edges are drawn.",
    "Distance matters too. Wingmen that are farther away are smaller and fainter. In Rose peak the drawing is cut away along the edge of the mountain, so a jet can slip behind the summit.",
    "The seed moves each wingman a little off the perfect spot. The photo itself never changes.",
  ],
  settings: [
    { name: "Photo and Pan", text: "Pick one of four skies. Pan slides the photo when it is larger than your screen, which is most useful on a phone." },
    { name: "Line, Line weight and Body tint", text: "White lines suit deep skies and dark lines suit bright ones. Body tint fills the jets with a little of the line colour; at zero they are only lines." },
    { name: "Tint and Darken", text: "Tint works like a coloured filter on a camera. A deep blue at full strength turns day into night. Use it to make a bright cloud dark enough for white lines." },
    { name: "Heading, Climb and Bank", text: "Heading turns the jets away from you or towards you, Climb points the noses up or down, and Bank rolls them to show their wings." },
    { name: "Move across and Move up", text: "Slide the whole flight around the sky. In Rose peak, move it down to hide more of it behind the mountain." },
    { name: "Text", text: "The words sit on a soft pool of shade, so they stay readable on any photo. Turn on No text for a plain sky." },
  ],
  bestFor: [
    "Behind the summit and Over the Andes are made for wide desktops. Blue ghost shows one large stealth jet and works well on a phone, where the photo is cropped around its best part. Night crossing (dark) is the one for dark mode.",
    "The photos are up to 3840 pixels wide, so they are sharp on a 4K screen and slightly soft above that.",
  ],
  faq: [
    { q: "Who took the photos?", a: "Andes is by Julian Mora, Rose peak by Cédric Servay, Sunbreak by Sebastien Gabriel and Blue front by Anton Gudkov. All four were found through Openverse and are in the public domain (CC0)." },
    { q: "Are the jets real photos too?", a: "No. Only the skies are photographs. The jets are drawn from generic designs made for Seedwall, with no markings." },
    { q: "How do I get a single jet?", a: "Set How many to 1, or start from the Blue ghost preset." },
    { q: "Why is the SVG file larger than for other looks?", a: "The photo is saved inside the file, so the wallpaper also opens without the site." },
  ],
};

export default guide;
