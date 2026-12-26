/**
 * Scenery for the walker (see walker.ts). Everything here is data: to change
 * the story, edit SCENES (what stands where) or add a drawing to DRAWINGS.
 *
 * Units: the record's radius is 280. Ground is y = 0, up is negative, and the
 * walker moves towards negative x.
 */
export type Colour = "bg" | "surface" | "text" | "border" | "accent";
/** SVG path, fill, stroke (default: text colour). Drawn in order. */
export type Stroke = [d: string, fill: Colour | null, stroke?: Colour];
export type Action = "ski" | "pack" | "photo" | "dance";

const circle = (x: number, y: number, r: number) =>
  `M${x} ${y - r}a${r} ${r} 0 1 1 -.1 0`;
const rect = (x: number, y: number, w: number, h: number) =>
  `M${x} ${y}h${w}v${h}h${-w}z`;
const pine = (x: number, h: number) =>
  `M${x} 6V${-h * 0.2}M${x - h * 0.28} ${-h * 0.2}L${x} ${-h * 0.62}L${x + h * 0.28} ${-h * 0.2}z` +
  `M${x - h * 0.21} ${-h * 0.5}L${x} ${-h}L${x + h * 0.21} ${-h * 0.5}`;

const RIM = 46;
const HUB = -66;
const onRim = (i: number): [number, number] => [
  RIM * Math.cos((i * Math.PI) / 6),
  RIM * Math.sin((i * Math.PI) / 6),
];
const SPOKES = Array.from({ length: 6 }, (_, i) => {
  const [x, y] = onRim(i);
  return `M${x} ${HUB + y}L${-x} ${HUB - y}`;
}).join("");
const CABINS = Array.from({ length: 12 }, (_, i) => {
  const [x, y] = onRim(i);
  return rect(x - 4, HUB + y - 3, 8, 7);
}).join("");

export const DRAWINGS = {
  wheel: [
    ["M-34 8L0 -66L34 8", null],
    [circle(0, -66, 46), "border"],
    [SPOKES, null],
    [CABINS, "accent"],
  ],
  tram: [
    [rect(-62, -52, 124, 44), "accent"],
    [
      rect(-52, -44, 24, 17) + rect(-20, -44, 24, 17) + rect(12, -44, 24, 17),
      "bg",
    ],
    ["M44 -8V-44H56V-8M-10 -52L4 -68L18 -52M-90 -69H90", null],
    [circle(-36, -4, 8) + circle(36, -4, 8), "surface"],
  ],
  alp: [
    ["M-120 26L-58 -70L-34 -42L6 -118L64 -40L84 -58L128 26", "border"],
    ["M6 -118L-14 -80L-2 -86L8 -72L20 -88L30 -84z", "text"],
    ["M70 -86a14 14 0 1 1 28 0a14 14 0 1 1-28 0", "accent"],
  ],
  camp: [
    [pine(-80, 92), "border"],
    [pine(-52, 66), "border"],
    ["M-22 6L18 -50L58 6M8 6L18 -50L28 6", "bg"],
    ["M82 2C70 -10 80 -20 84 -34C94 -22 100 -10 90 2z", "accent"],
    ["M72 4L100 -2M72 -2L100 4", null],
  ],
  stage: [
    ["M-74 4V-86H74V4M-74 -86L-56 -104H56L74 -86", "border"],
    [rect(-66, -46, 26, 48) + rect(40, -46, 26, 48), "surface"],
    [
      circle(-53, -14, 9) +
        circle(-53, -34, 6) +
        circle(53, -14, 9) +
        circle(53, -34, 6),
      "accent",
    ],
    ["M-30 -86L-44 -56M0 -86V-60M30 -86L44 -56", null],
    ["M0 2V-34M-6 -38a6 6 0 1 1 12 0a6 6 0 1 1-12 0", "text"],
  ],
  trail: [
    ["M0 6V-88", null],
    ["M-5 -84H-36L-48 -73L-36 -62H-5zM5 -58H30L42 -47L30 -36H5z", "accent"],
    ["M-30 -73H-14M12 -47H26", null],
  ],
  summit: [
    ["M-96 24L-48 -40L-30 -26L0 -84L36 -34L56 -48L100 24", "border"],
    ["M0 -84V-122M-11 -110H11", null, "accent"],
    ["M-20 10q14 -12 4 -24t10 -24t2 -22", null],
  ],
  dom: [
    ["M-52 8V-34L-16 -66L22 -34V8", "border"],
    ["M22 8V-74L36 -132L50 -74V8z", "border"],
    [
      "M-52 -34L-16 -66L22 -34M-42 -30L-32 -44M-28 -30L-16 -50L-4 -30M22 -74H50M36 -132V-142",
      null,
      "accent",
    ],
    [
      "M-22 8V-10a7 7 0 0 1 14 0V8M30 -56v14M42 -56v14M30 -30v14M42 -30v14",
      null,
    ],
  ],
} satisfies Record<string, Stroke[]>;

export interface Scene {
  /** Position on the record in degrees, in walking order. */
  at: number;
  drawing: keyof typeof DRAWINGS;
  /** What the walker does there, and for how many degrees either side. */
  action?: Action;
  reach?: number;
}

export const SCENES: Scene[] = [
  { at: 20, drawing: "alp", action: "ski", reach: 22 },
  { at: 64, drawing: "trail" },
  { at: 106, drawing: "summit", action: "pack", reach: 42 },
  { at: 156, drawing: "camp" },
  { at: 206, drawing: "wheel", action: "photo", reach: 17 },
  { at: 252, drawing: "dom", action: "photo", reach: 15 },
  { at: 290, drawing: "tram" },
  { at: 328, drawing: "stage", action: "dance", reach: 17 },
];

/** Friends wait at `at`, hike along at `place` degrees from the walker, and stop at CAMP. */
export const FRIENDS = [
  { at: 70, place: 11, hat: "cap" },
  { at: 78, place: 21, hat: "beanie" },
  { at: 84, place: -12, hat: "bun" },
] as const;
export const CAMP = 150;
export type Hat = (typeof FRIENDS)[number]["hat"];
