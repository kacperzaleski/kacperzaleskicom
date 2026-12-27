/**
 * The people on the record: Kacper with one outfit per kind of scene, and the
 * friends from the hike. Everyone faces +x with their feet at the origin.
 *
 * The upper body is drawn in its own frame (hip at 0,-30, head at 4,-71) that
 * leans as one piece, so clothes can be plain SVG paths in that frame.
 */
import type { Action, Friend } from "./walker-scenery";

type Pt = [number, number];
type Pose = Record<
  "a" | "b" | "c" | "d" | "lean" | "e" | "f" | "g" | "h" | "hop",
  number
>;
export type Doing = Action | "wave" | "stand" | null;
export type Outfit = "hoodie" | "ski" | "hike" | "sight";

const TAU = Math.PI * 2;
const SKIN = "#f4f6ea";
const INK = "#12261d";
const ORANGE = "#ff8a4c";
const MINT = "#a9cdb8";
const RUST = "#b5492a";
const SAND = "#dcc48e";
const BROWN = "#6b4428";
const BLONDE = "#f2c75c";
const BLONDE_SHADE = "#c98f35";
export const HAIR = "#8a5a34";
const SHADE = "rgb(18 38 29 / 0.28)";

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const between = (p: Pt, q: Pt, t: number): Pt => [
  mix(p[0], q[0], t),
  mix(p[1], q[1], t),
];

/** What Kacper wears from each angle on. The change takes CHANGE degrees. */
const WARDROBE: [from: number, outfit: Outfit][] = [
  [50, "hike"],
  [178, "sight"],
  [225, "hoodie"],
  [268, "sight"],
  [349, "ski"],
];
const CHANGE = 6;

/** Outfit at this angle, and the one before while still changing (t < 1). */
export function outfitAt(spin: number): [Outfit, Outfit, number] {
  const deg = ((spin % 360) + 360) % 360;
  let i = WARDROBE.findLastIndex(([from]) => deg >= from);
  if (i < 0) i = WARDROBE.length - 1;
  const [from, now] = WARDROBE[i]!;
  const before = WARDROBE.at(i - 1)![1];
  const since = (deg - from + 360) % 360;
  return [now, before, clamp(since / CHANGE)];
}

// Head paths: a circle of radius 10.5 at the origin.
export const HAIR_PATH =
  "M10.6 -3L8.4 -4.8L7.2 -2.2L5 -4.8L3.4 -1.8L1 -4.6C.6 -2.6 .4 -.6 .2 2.4L-1.6 -.4C-3.4 -1.6 -5.6 -1 -6.6 1.4C-6.8 4 -7 6 -7.6 8L-8.6 10.4L-10.2 9L-12.8 10.4L-12.4 7.4C-11.8 5.6 -11.5 4 -11.6 2.4L-13.8 2.2C-12.8 .4 -12.8 -1.4 -13 -3C-13 -7 -10.8 -11.6 -6 -13L-5.8 -14.8L-2.8 -13.9L-1.2 -15.2L1 -13.8C6.4 -13.4 10.6 -9 10.6 -3Z";
export const MOUSTACHE =
  "M12.4 3C9.8 2.3 7 2.7 4.8 4.2C4 4.7 3.3 4.6 2.6 4C3.2 6.4 5.6 7.3 8 6.6C9.8 6.1 11.4 5.9 12.6 5Z";

// Shoulder-length curls, as [x, y, radius]: behind the face and over it.
const CURLS: Record<"back" | "front", [number, number, number][]> = {
  back: [
    [-9, 0, 5.5],
    [-12, 5, 5],
    [-9.5, 10, 5.2],
    [-13, 13.5, 4.4],
    [-7, 15.5, 4.6],
    [-3, 11, 4.6],
  ],
  front: [
    [8, -8.6, 3.6],
    [3.6, -11.6, 4.6],
    [-2.5, -12.6, 5],
    [-8, -9.8, 5],
    [-11.6, -4.4, 4.8],
    [-3, -7.4, 5],
    [-7, -2, 4.6],
    [-9.6, 3, 4.4],
    [-6.6, 7, 3.8],
  ],
};
const CURL_LINES =
  "M1.6 -12.6A2.4 2.4 0 1 1 4.6 -9.8M-5 -13A2.6 2.6 0 1 1 -1.6 -10.2M-10.6 -9.4A2.4 2.4 0 1 1 -7 -7.4M-13.4 -2.8A2.3 2.3 0 1 1 -10 -1M-8.6 -1A2.2 2.2 0 1 1 -5.4 .4M-12 6.6A2.3 2.3 0 1 1 -8.6 8M-14.6 13.6A2.1 2.1 0 1 1 -11.6 15M-8.4 15.4A2.1 2.1 0 1 1 -5.4 16.6";

export interface Look {
  doing: Doing;
  /** 0..1, how far into the action's pose. */
  amount: number;
  /** Phase of the walk in radians. */
  step: number;
  time: number;
  /** 0..1, brightness of the camera flash. */
  flash?: number;
}

export function createFigures(x: CanvasRenderingContext2D) {
  const cache = new Map<string, Path2D>();
  const path = (d: string) => {
    let p = cache.get(d);
    if (!p) cache.set(d, (p = new Path2D(d)));
    return p;
  };
  const fill = (d: string, colour: string) => {
    x.fillStyle = colour;
    x.fill(path(d));
  };
  const stroke = (d: string, colour: string, width: number) => {
    x.strokeStyle = colour;
    x.lineWidth = width;
    x.stroke(path(d));
  };
  const line = (points: Pt[], colour: string, width: number) => {
    x.strokeStyle = colour;
    x.lineWidth = width;
    x.beginPath();
    for (const [px, py] of points) x.lineTo(px, py);
    x.stroke();
  };
  const dot = (cx: number, cy: number, r: number, colour: string) => {
    x.fillStyle = colour;
    x.beginPath();
    x.arc(cx, cy, r, 0, TAU);
    x.fill();
  };

  function poseFor({ doing, amount, step, time }: Look): Pose {
    const swing = Math.sin(step);
    const knee = (p: number) => 0.1 + 0.85 * Math.max(0, Math.cos(p));
    // a/c thighs, b/d knees, e/g upper arms, f/h elbows (radians)
    const pose: Pose = {
      a: 0.46 * swing,
      b: knee(step),
      c: -0.46 * swing,
      d: knee(step + Math.PI),
      lean: 0.1,
      e: 0.45 * swing,
      f: 0.38,
      g: -0.45 * swing,
      h: 0.38,
      hop: 0,
    };
    const still = { a: 0.12, b: 0, c: -0.12, d: 0 };
    const targets: Record<NonNullable<Doing>, Partial<Pose>> = {
      ski: {
        ...{ a: 0.82, b: 1.26, c: 0.74, d: 1.2, lean: 0.6 },
        ...{ e: 0.75, f: 0.5, g: 0.85, h: 0.5 },
      },
      photo: { e: 1.05, f: 0.95, g: 1.05, h: 0.95, lean: 0.06 },
      dance: {
        e: -2.3 + 0.25 * swing,
        f: 0,
        g: 1.5 + 0.18 * swing,
        h: 0.85,
        hop: 6 * Math.abs(swing),
      },
      pack: { lean: 0.16 },
      wave: { ...still, e: -2.1, f: -0.5 + 0.45 * Math.sin(time * 7) },
      stand: { ...still, e: -0.12, f: 0.15, g: 0.12, h: 0.15, lean: 0.07 },
    };
    if (doing)
      for (const [k, v] of Object.entries(targets[doing]) as [
        keyof Pose,
        number,
      ][])
        pose[k] = mix(pose[k], v, amount);
    return pose;
  }

  /** Knee, ankle and toe, measured from the hip. */
  function leg(thigh: number, bend: number, flat: number): [Pt, Pt, Pt] {
    const s = thigh - bend;
    const k: Pt = [14.5 * Math.sin(thigh), 14.5 * Math.cos(thigh)];
    const a: Pt = [k[0] + 13.5 * Math.sin(s), k[1] + 13.5 * Math.cos(s)];
    const f = s * 0.7 * (1 - flat);
    return [k, a, [a[0] + 4.5 * Math.cos(f), a[1] - 4.5 * Math.sin(f)]];
  }

  function drawLeg([k, a, toe]: [Pt, Pt, Pt], wear: Outfit | null) {
    const hip: Pt = [0, 0];
    if (wear === "ski") {
      line([hip, k, a], SKIN, 7);
      line([between(k, a, 0.75), a, toe], ORANGE, 6);
      return;
    }
    line([hip, k, a, toe], SKIN, 3.6);
    if (wear === "hike") {
      line([hip, between(hip, k, 0.8)], SAND, 7.4);
      line([between(k, a, 0.5), between(k, a, 0.7)], ORANGE, 5);
      line([a, toe], BROWN, 5.6);
    } else if (wear === "sight") line([a, toe], ORANGE, 4.6);
  }

  function arm(upper: number, bend: number): [Pt, Pt, Pt] {
    const t = upper + bend;
    const e: Pt = [2 + 10.5 * Math.sin(upper), -52 + 10.5 * Math.cos(upper)];
    return [[2, -52], e, [e[0] + 10 * Math.sin(t), e[1] + 10 * Math.cos(t)]];
  }

  /** `sleeve`: how far down the forearm it reaches (0..1). */
  function drawArm(
    [s, e, h]: [Pt, Pt, Pt],
    colour: string,
    sleeve: number,
    near: boolean,
  ) {
    const cuff = between(e, h, sleeve);
    if (near) line([s, e, cuff], SHADE, 9);
    line([e, h], SKIN, 3.6);
    line([s, e, cuff], colour, 6.6);
  }

  function drawTorso(wear: Outfit) {
    const body = "M.4 -31L2.2 -51.5";
    if (wear === "hoodie") {
      stroke("M.8 -34L2.2 -51.5", ORANGE, 13.6);
      stroke("M-4.6 -29.2L6 -29.8", ORANGE, 4);
      stroke("M-3.4 -35.5L5 -34.8", SHADE, 1.4);
      const hood =
        "M4.5 -58C-1 -60.5 -10.5 -59 -10 -53.5C-9.5 -48.5 -1 -48.5 4.5 -53Z";
      fill(hood, ORANGE);
      stroke(hood, SHADE, 1.2);
    } else if (wear === "ski") {
      stroke(body, MINT, 13);
      stroke("M.4 -31L1 -37", ORANGE, 13);
      stroke("M-5.8 -42.5L7.6 -43.6", SKIN, 2.4);
      stroke("M-1.5 -56.5L6 -57", MINT, 5);
    } else if (wear === "hike") {
      stroke("M-9 -52V-34", ORANGE, 12);
      stroke("M-12 -61H-5", SAND, 5.4);
      stroke("M-14 -39H-7", SHADE, 1.4);
      stroke(body, RUST, 12.4);
      const check =
        "M-5.6 -36L6.6 -37M-5 -44L7.4 -45M-1.6 -28L.2 -56M3.6 -28L5.4 -56";
      stroke(check, "rgb(244 246 234 / 0.55)", 1);
      stroke("M3.5 -56.5C6 -51 4 -45 -2 -41", ORANGE, 2.6);
    } else {
      stroke(body, SKIN, 12);
      stroke("M-1.8 -31L-.4 -51.5", MINT, 9);
      stroke("M6.6 -31.5L7.2 -48", MINT, 2.6);
    }
  }

  function drawFace() {
    dot(0, 0, 10.5, SKIN);
    dot(10.7, 0.8, 2, SKIN);
    dot(6.4, -1, 1.3, INK);
  }

  function drawKacpersHead(wear: Outfit) {
    drawFace();
    fill(MOUSTACHE, HAIR);
    fill(HAIR_PATH, HAIR);
    if (wear === "ski") {
      fill(
        "M10.8 -4C10.8 -11 6 -15.6 -1 -15.6C-9 -15.6 -13.8 -10 -13.4 -1.5L-4 -1.5L-1 -4.2Z",
        ORANGE,
      );
      stroke("M-13 -5.2L2 -4.6", INK, 2.2);
      const goggles =
        "M2 -5.6C5 -6.2 9 -6 11.8 -5.4V-.2C11.6 1.6 9.8 1.6 8.8 .8C7 2 3 2.2 2 .6Z";
      fill(goggles, INK);
      stroke(goggles, SKIN, 1);
      stroke("M4.5 -3.8L8 -4", ORANGE, 1.2);
    } else if (wear === "sight") {
      // Rectangular sunglasses.
      stroke("M3 -2.6L-3.5 -3", INK, 1.5);
      const glasses = "M2.4 -3.7H12L11.7 .9H2.7Z";
      fill(glasses, INK);
      stroke(glasses, INK, 0.8);
      stroke("M4.6 -2.2H7.4", "rgb(244 246 234 / 0.7)", 0.9);
    } else {
      stroke("M-3 -1.5C-3 -8.5 -2.6 -13.6 0 -14.8", ORANGE, 2.6);
      stroke("M-3 -1V2.2", ORANGE, 6);
    }
  }

  function drawCamera([hx, hy]: Pt, flash: number) {
    x.save();
    x.translate(hx + 2, hy - 1);
    fill("M-5 -4H5V4.5H-5Z", ORANGE);
    dot(6, 0.3, 3, SKIN);
    dot(6, 0.3, 1.8, INK);
    if (flash > 0) {
      x.globalAlpha *= 0.85 * flash;
      x.translate(8, -8);
      dot(0, 0, 2.2, SKIN);
      const rays: string[] = [];
      for (let i = 0; i < 8; i++) {
        const c = Math.cos((i * TAU) / 8);
        const s = Math.sin((i * TAU) / 8);
        const far = i % 2 ? 6 : 9;
        rays.push(`M${4 * c} ${4 * s}L${far * c} ${far * s}`);
      }
      stroke(rays.join(""), SKIN, 1.3);
    }
    x.restore();
  }

  /** Hip height that puts the lowest foot on the ground, plus both legs. */
  function stance(pose: Pose, flat: number) {
    const front = leg(pose.a, pose.b, flat);
    const back = leg(pose.c, pose.d, flat);
    const low = Math.max(front[1][1], front[2][1], back[1][1], back[2][1]);
    return { front, back, hip: -low - 2 - pose.hop };
  }

  /** Run `f` in the leaning upper-body frame. */
  function upperBody(hip: number, tilt: number, f: () => void) {
    x.save();
    x.translate(0, hip);
    x.rotate(tilt);
    x.translate(0, 30);
    f();
    x.restore();
  }
  function headFrame(tilt: number, f: () => void) {
    x.save();
    x.translate(4, -71);
    x.rotate(-tilt * 0.65);
    f();
    x.restore();
  }

  function dressed(look: Look, wear: Outfit) {
    const { doing, amount, flash = 0 } = look;
    const pose = poseFor(look);
    const skiing = doing === "ski" ? amount : 0;
    const { front, back, hip } = stance(pose, skiing);
    const tilt = pose.lean - 0.1;
    const [colour, sleeve] = (
      {
        hoodie: [ORANGE, 0.7],
        ski: [MINT, 0.7],
        hike: [RUST, 0.3],
        sight: [MINT, 0.3],
      } as const
    )[wear];
    const far = arm(pose.e, pose.f);
    const near = arm(pose.g, pose.h);

    if (skiing) {
      x.save();
      x.globalAlpha *= skiing;
      stroke("M-24 -.5H28C31 -.5 33 -2 35 -5", ORANGE, 3);
      x.restore();
    }
    upperBody(hip, tilt, () => drawArm(far, colour, sleeve, false));
    x.save();
    x.translate(0, hip);
    drawLeg(back, wear);
    drawLeg(front, wear);
    x.restore();
    upperBody(hip, tilt, () => {
      line(
        [
          [2.2, -52],
          [3, -62],
        ],
        SKIN,
        3.6,
      );
      drawTorso(wear);
      headFrame(tilt, () => drawKacpersHead(wear));
      if (doing === "photo") {
        x.save();
        x.globalAlpha *= amount;
        drawCamera(near[2], flash);
        x.restore();
      }
      if (skiing) {
        // Poles trail behind the hands.
        x.save();
        x.globalAlpha *= skiing;
        for (const [hx, hy] of [far[2], near[2]]) {
          const a = 2.72 - tilt;
          line(
            [
              [hx, hy],
              [hx + 32 * Math.cos(a), hy + 32 * Math.sin(a)],
            ],
            SAND,
            1.6,
          );
        }
        x.restore();
      }
      drawArm(near, colour, sleeve, true);
      if (wear === "ski") dot(...near[2], 2.8, INK);
    });
  }

  /** While changing, the new outfit rises from the feet to the head. */
  function drawKacper(look: Look, spin: number) {
    const [now, before, t] = outfitAt(spin);
    if (t >= 1) return dressed(look, now);
    const edge = mix(2, -100, t);
    for (const [wear, top, height] of [
      [before, -140, edge + 140],
      [now, edge, 20 - edge],
    ] as const) {
      x.save();
      x.beginPath();
      x.rect(-70, top, 140, height);
      x.clip();
      dressed(look, wear);
      x.restore();
    }
  }

  const SHIRTS = { cap: MINT, beanie: SAND, curls: RUST } as const;

  function drawFriend(look: Look, hat: Friend["hat"], pack: string) {
    const pose = poseFor(look);
    const { front, back, hip } = stance(pose, 0);
    const tilt = pose.lean - 0.1;
    const shirt = SHIRTS[hat];
    upperBody(hip, tilt, () => drawArm(arm(pose.e, pose.f), shirt, 0, false));
    x.save();
    x.translate(0, hip);
    drawLeg(back, null);
    drawLeg(front, null);
    x.restore();
    upperBody(hip, tilt, () => {
      stroke("M2.2 -52L3 -62", SKIN, 3.6);
      stroke("M-9 -51V-36", SKIN, 12.6);
      stroke("M-9 -51V-36", pack, 9.4);
      stroke("M.4 -31L2.2 -51.5", shirt, 11.5);
      headFrame(tilt, () => {
        if (hat === "curls") for (const c of CURLS.back) dot(...c, BLONDE);
        drawFace();
        if (hat === "curls") {
          for (const c of CURLS.front) dot(...c, BLONDE);
          stroke(CURL_LINES, BLONDE_SHADE, 1);
          return;
        }
        x.fillStyle = ORANGE;
        x.beginPath();
        x.arc(0, -2.6, 11.2, Math.PI, 0);
        x.fill();
        if (hat === "cap") stroke("M7 -3.4L18 -2.8", ORANGE, 3.2);
        else dot(0, -15.6, 3.6, SKIN);
      });
      drawArm(arm(pose.g, pose.h), shirt, 0, true);
    });
  }

  return { drawKacper, drawFriend };
}
