import type { GeneratorGuide } from "./types";

const guide: GeneratorGuide = {
  intro: [
    "High Altitude flies Seedwall's fighter jets through photographs of real skies: the snow peaks of the Andes, a summit standing out of pink cloud, a sunrise over a sea of mist and a storm front over a winter forest.",
    "The jets are the same three original designs as in Afterburner and Formation, drawn here with rounded bodies, panel lines, intakes, glass canopies and engine petals, and lit from the same side as the sky behind them.",
  ],
  howItWorks: [
    "Each photo comes with notes about its light: where the sun is, what colour it is, how blue the sky above is and how much light bounces back from the clouds below. Every jet is a 3D model cut into thousands of small faces, and each face is coloured from those notes, so a jet over the snow looks cold and a jet against the sunrise looks warm.",
    "Distance matters too. Wingmen that are farther away are smaller and fade towards the colour of the air. In Rose peak the mountain and the nearest cloud are laid back over the jets, so a jet can slip behind the summit.",
    "The seed moves each wingman a little off the perfect spot and changes the shape of the trails. The photo itself never changes.",
  ],
  settings: [
    { name: "Photo and Pan", text: "Pick one of four skies. Pan slides the photo when it is larger than your screen, which is most useful on a phone." },
    { name: "Tint and Darken", text: "Tint works like a coloured filter on a camera. A deep blue at full strength turns day into night, while the flames stay bright. Darken dims everything, for clearer icons." },
    { name: "Heading, Climb and Bank", text: "Heading turns the jets away from you or towards you, Climb points the noses up or down, and Bank rolls them to show their wings." },
    { name: "Move across and Move up", text: "Slide the whole flight around the sky. In Rose peak, move it down to hide more of it behind the mountain." },
    { name: "Trails and Wing vapour", text: "Trails sets the length of the white lines behind the engines. Wing vapour adds the mist that forms over the wings in a hard turn." },
  ],
  bestFor: [
    "Behind the summit and Over the Andes are made for wide desktops. Blue ghost shows one large stealth jet and works well on a phone, where the photo is cropped around its best part. Night crossing (dark) is the one for dark mode.",
    "The photos are up to 3840 pixels wide, so they are sharp on a 4K screen and slightly soft above that.",
  ],
  faq: [
    { q: "Who took the photos?", a: "Andes is by Julian Mora, Rose peak by Cédric Servay, Sunbreak by Sebastien Gabriel and Blue front by Anton Gudkov. All four were found through Openverse and are in the public domain (CC0)." },
    { q: "Are the jets real photos too?", a: "No. Only the skies are photographs. The jets are generic designs made for Seedwall, with no markings." },
    { q: "How do I get a single jet?", a: "Set How many to 1, or start from the Blue ghost preset." },
    { q: "Why is the SVG file larger than for other looks?", a: "The photo is saved inside the file, so the wallpaper also opens without the site." },
  ],
};

export default guide;
