import type { GeneratorGuide } from "./types";

const guide: GeneratorGuide = {
  intro: [
    "Formation puts a flight of fighter jets above the clouds with the sun sitting low on the horizon. They bank together, engines lit, with their trails running out of the frame behind them.",
    "The jets are the same three original designs as in Afterburner: a twin-tail, a delta with canards and a faceted stealth jet. Here they are solid shapes that catch the light, so you can turn them to any angle and the shading follows.",
  ],
  howItWorks: [
    "Every jet is a small 3D model built from a few hundred flat faces. The look turns the whole formation to the heading, climb and bank you choose, works out how directly each face points at the light, and paints it in one of a few tones between shadow and sunlight. Faces pointing away from you are dropped, and the rest are drawn from the farthest to the nearest.",
    "The places in the formation are set relative to the leader, so the group banks as one. The seed moves each wingman slightly off the perfect spot, because nobody holds station exactly. The whole flight is then measured and fitted into the free part of the sky.",
    "The cloud sea is seven banks of overlapping circles. Each bank is nearer, larger and darker than the one behind it, follows its own gentle noise curve, and has a thin lit edge on the side facing the sun.",
  ],
  settings: [
    { name: "Jet", text: "Twin-tail, Delta, Stealth, or One of each, which mixes all three through the formation." },
    { name: "Formation and How many", text: "A V, an echelon (a slanted line) or a diamond, with one to nine jets. Four and nine make complete diamonds." },
    { name: "Heading, Climb and Bank", text: "Heading turns the jets away from you or towards you, Climb points the noses up or down, and Bank rolls them to show their wings." },
    { name: "Afterburner and Trails", text: "Afterburner sets the length of the flames. Trails sets how long and how bright the lines behind the jets are. Both can be turned off at zero." },
    { name: "Cloud height, Sun size and Stars", text: "Raise the clouds for a fuller foreground, or set the sun to zero for a plain glow-free sky." },
  ],
  bestFor: [
    "Last light and Flypast are made for wide desktops, where the trails have room to run. On a phone the formation sits in the upper half, clear of the dock, and Ghost shows one large stealth jet against a black sky. Above the weather (light) is the daytime option.",
    "The True black (OLED) toggle turns the top of the sky and the clouds black and keeps the glow on the horizon. With a quote or the lock screen safe area on, the jets move into the sky that is left.",
  ],
  faq: [
    { q: "Are these real aircraft or a real display team?", a: "No. The jets are generic designs made for Seedwall, with no markings, and the formations are common shapes that many teams fly." },
    { q: "How do I get a single jet?", a: "Set How many to 1, or start from the Ghost preset." },
    { q: "Why do my jets look so thin?", a: "You are seeing them edge on. Raise Bank to roll the wings towards you." },
    { q: "Can I see the jets as a technical drawing?", a: "Yes. The Afterburner look draws the same three jets in outline, from above and from the side." },
  ],
};

export default guide;
