/**
 * A stick person walking on a spinning record while the needle draws the world
 * ahead. Plain canvas, no library.
 *
 * "hero": big on the landing page; scrolling turns it 90 degrees into the dock.
 * "dock": always the right-hand strip.
 *
 * Runs until paused. With prefers-reduced-motion it starts paused, scrolling
 * doesn't spin the record, and the turn happens in one step.
 */
import {
  HOP_DELAY,
  HOP_SECONDS,
  LOGO_BODY,
  LOGO_DOT,
  LOGO_GREEN,
  dotOffset,
} from "~/lib/logo";
import {
  CAMP,
  DRAWINGS,
  FRIENDS,
  SCENES,
  type Action,
  type Colour,
  type Hat,
  type Stroke,
} from "./walker-scenery";

type Pt = [number, number];
type Pose = Record<
  "a" | "b" | "c" | "d" | "lean" | "e" | "f" | "g" | "h" | "hop",
  number
>;
type Doing = Action | "wave" | "stand" | null;

const TAU = Math.PI * 2;
const RAD = Math.PI / 180;
/** Record radius in scenery units. */
const UNIT = 280;
/** Where the needle touches, in degrees from the walker (negative = ahead). */
const NEEDLE = -40;
/** Ground covered by one full step cycle, in scenery units. */
const STRIDE = 67;
const DEG_PER_SECOND = 9.5;
/** Degrees the record turns while the camera flash fades. */
const FLASH = 3.2;
/** How far ahead (degrees) a sight is when the flash fires. */
const FLASH_AHEAD = 8;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);
/** Degrees wrapped to -180..180. */
const wrap = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

export function startWalker(
  canvas: HTMLCanvasElement,
  button: HTMLButtonElement,
) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const x = context;
  const hero = canvas.dataset.mode === "hero";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const measure = document.createElementNS(
    "http://www.w3.org/2000/svg",
    "path",
  );
  const scenery = new Map(
    Object.entries<Stroke[]>(DRAWINGS).map(([name, strokes]) => [
      name,
      strokes.map(([d, fill, stroke = "text"]) => {
        measure.setAttribute("d", d);
        return {
          path: new Path2D(d),
          length: measure.getTotalLength(),
          fill,
          stroke,
        };
      }),
    ]),
  );

  const colours: Record<Colour, string> = {
    bg: "",
    surface: "",
    text: "",
    border: "",
    accent: "",
  };
  const readColours = () => {
    const css = getComputedStyle(document.documentElement);
    for (const k of Object.keys(colours) as Colour[])
      colours[k] = css.getPropertyValue(`--${k}`).trim();
  };

  const logoBody = new Path2D(LOGO_BODY);
  const intro = "intro" in document.documentElement.dataset;

  let spin = 8;
  let playing = !reduced;
  let radius = UNIT;
  let turned = hero ? 0 : 1;
  let lastTime = 0;
  let lastScroll = scrollY;
  let frame = 0;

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

  /** Draw a piece of scenery up to `t` (0..1), stroke by stroke. */
  function drawScenery(name: string, t: number) {
    const strokes = scenery.get(name) ?? [];
    strokes.forEach((s, i) => {
      const u = clamp(t * (1 + 0.35 * (strokes.length - 1)) - i * 0.35);
      if (u <= 0) return;
      if (s.fill) {
        x.globalAlpha = clamp((u - 0.55) / 0.45);
        x.fillStyle = colours[s.fill];
        x.fill(s.path);
        x.globalAlpha = 1;
      }
      x.strokeStyle = colours[s.stroke];
      x.lineWidth = 2.4;
      x.setLineDash(u < 1 ? [s.length * u, s.length + 9] : []);
      x.stroke(s.path);
    });
    x.setLineDash([]);
  }

  /** One person facing +x, feet at the origin. `hat` marks a friend. */
  function drawPerson(
    doing: Doing,
    amount: number,
    step: number,
    time: number,
    hat?: Hat,
    flash = 0,
  ) {
    const ink = colours.text;
    const hot = colours.accent;
    const swing = Math.sin(step);
    const knee = (p: number) => 0.15 + 0.8 * Math.max(0, Math.cos(p));
    // a/c thighs, b/d knees, e/g upper arms, f/h elbows (radians)
    const pose: Pose = {
      a: 0.5 * swing,
      b: knee(step),
      c: -0.5 * swing,
      d: knee(step + Math.PI),
      lean: 0.07,
      e: -0.5 * swing,
      f: 0.35,
      g: 0.5 * swing,
      h: 0.35,
      hop: 0,
    };
    const targets: Record<NonNullable<Doing>, Partial<Pose>> = {
      ski: {
        a: 0.75,
        b: 1.15,
        c: 0.65,
        d: 1.1,
        lean: 0.5,
        e: 0.7,
        f: 0.5,
        g: 0.5,
        h: 0.5,
      },
      photo: { e: 1.15, f: 1.3, g: 1.2, h: 1.25, lean: -0.05 },
      dance: {
        e: -2.2 + 0.4 * swing,
        f: -0.5,
        g: 2.1 + 0.4 * swing,
        h: 0.6,
        hop: 7 * Math.abs(swing),
      },
      pack: { lean: 0.2 },
      wave: {
        a: 0.12,
        b: 0,
        c: -0.12,
        d: 0,
        e: -2.1,
        f: -0.5 + 0.45 * Math.sin(time * 7),
      },
      stand: {
        a: 0.12,
        b: 0,
        c: -0.12,
        d: 0,
        e: -0.12,
        f: 0.15,
        g: 0.12,
        h: 0.15,
        lean: 0.03,
      },
    };
    if (doing)
      for (const [k, v] of Object.entries(targets[doing]) as [
        keyof Pose,
        number,
      ][])
        pose[k] = mix(pose[k], v, amount);

    const leg = (thigh: number, bend: number): [Pt, Pt] => {
      const k: Pt = [14 * Math.sin(thigh), 14 * Math.cos(thigh)];
      const s = thigh - bend;
      return [k, [k[0] + 14 * Math.sin(s), k[1] + 14 * Math.cos(s)]];
    };
    const front = leg(pose.a, pose.b);
    const back = leg(pose.c, pose.d);
    // The lower foot always touches the ground.
    const hip = -Math.max(front[1][1], back[1][1]) - 1.5 - pose.hop;
    const shoulder: Pt = [
      23 * Math.sin(pose.lean),
      hip - 23 * Math.cos(pose.lean),
    ];
    const head: Pt = [
      shoulder[0] + 12 * Math.sin(pose.lean * 1.3),
      shoulder[1] - 12 * Math.cos(pose.lean),
    ];
    const armpit: Pt = [shoulder[0], shoulder[1] + 3];
    const arm = (upper: number, bend: number): [Pt, Pt] => {
      const t = upper + pose.lean;
      const e: Pt = [
        armpit[0] + 11 * Math.sin(t),
        armpit[1] + 11 * Math.cos(t),
      ];
      return [
        e,
        [e[0] + 11 * Math.sin(t + bend), e[1] + 11 * Math.cos(t + bend)],
      ];
    };
    const backArm = arm(pose.e, pose.f);
    const hand = arm(pose.g, pose.h);
    const drawLeg = ([k, f]: [Pt, Pt]) =>
      line(
        [
          [0, hip],
          [k[0], k[1] + hip],
          [f[0], f[1] + hip],
          [f[0] + 4.5, f[1] + hip],
        ],
        ink,
        3.4,
      );

    if (doing === "pack" || hat) {
      x.save();
      if (!hat) x.globalAlpha = amount;
      x.fillStyle = hat ? colours.border : hot;
      x.translate(shoulder[0] - 7, shoulder[1] + 11);
      x.rotate(pose.lean);
      x.beginPath();
      x.roundRect(-7, -11, 13, 22, 4);
      x.fill();
      x.fillRect(-9, -15, 17, 5);
      x.restore();
    }
    line([armpit, ...backArm], ink, 3);
    drawLeg(back);
    drawLeg(front);
    line([[0, hip], shoulder, head], ink, 3.4);
    line([armpit, ...hand], ink, 3);

    const [hx, hy] = head;
    dot(hx, hy, 8, colours.bg);
    x.strokeStyle = ink;
    x.lineWidth = 3;
    x.stroke();
    dot(hx + 4.5, hy - 0.5, 1.3, ink);
    if (hat === "bun") dot(hx - 6, hy - 8, 4.5, hot);
    else if (hat) {
      x.fillStyle = hot;
      x.beginPath();
      x.arc(hx, hy - 2, 8.6, Math.PI, 0);
      x.fill();
      if (hat === "cap")
        line(
          [
            [hx + 5, hy - 2.5],
            [hx + 14, hy - 2],
          ],
          hot,
          2.6,
        );
      else dot(hx, hy - 12, 3, ink);
    } else {
      // Headphones: the band runs over the head into a cup on each ear.
      x.strokeStyle = hot;
      x.lineWidth = 2.8;
      x.beginPath();
      x.arc(hx, hy, 9.8, Math.PI, 0);
      x.stroke();
      for (const side of [-9.6, 9.6])
        line(
          [
            [hx + side, hy - 1],
            [hx + side, hy + 3],
          ],
          hot,
          5,
        );
    }

    const [ax, ay] = hand[1];
    x.globalAlpha = amount;
    if (doing === "ski") {
      const fx = front[1][0];
      const [bx, by] = backArm[1];
      line(
        [
          [fx - 26, 1],
          [fx + 24, 1],
          [fx + 30, -4],
        ],
        hot,
        3,
      );
      line(
        [
          [ax, ay],
          [ax - 20, ay + 22],
        ],
        ink,
        1.8,
      );
      line(
        [
          [bx, by],
          [bx - 22, by + 20],
        ],
        ink,
        1.8,
      );
    }
    if (doing === "photo") {
      x.fillStyle = hot;
      x.fillRect(ax - 3, ay - 7, 9, 9);
      dot(ax + 7, ay - 2.5, 2.6, ink);
      if (flash > 0) {
        x.globalAlpha = 0.85 * flash;
        const [lx, ly] = [ax + 10, ay - 7];
        dot(lx, ly, 2.2, ink);
        for (let i = 0; i < 8; i++) {
          const [c, d] = [Math.cos((i * TAU) / 8), Math.sin((i * TAU) / 8)];
          const far = i % 2 ? 6 : 9;
          line(
            [
              [lx + 4 * c, ly + 4 * d],
              [lx + far * c, ly + far * d],
            ],
            ink,
            1.3,
          );
        }
      }
    }
    x.globalAlpha = 1;
  }

  function draw(time: number) {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(2, devicePixelRatio || 1);
    if (
      canvas.width !== Math.round(w * ratio) ||
      canvas.height !== Math.round(h * ratio)
    ) {
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
    }

    const scrolled = clamp(scrollY / (h * 0.85));
    turned = !hero ? 1 : reduced ? Number(scrolled > 0.5) : ease(scrolled);
    const s = turned;
    const wide = w > 760;
    // Keep in sync with --dock in global.css.
    const dock = clamp(w * 0.27, 84, 350);
    const R0 = wide
      ? Math.min(w * 0.33, h * 0.54)
      : Math.min(w * 0.62, h * 0.4);
    const R1 = Math.min(h * 0.6, (dock * 0.62) / 0.42);
    const R = mix(R0, R1, s);
    const cx = mix(wide ? w * 0.69 : w * 0.52, w - dock + 1.42 * R1, s);
    const cy =
      mix(wide ? h * 0.82 : h * 0.8, h * 0.5, s) -
      Math.sin(Math.PI * s) * h * 0.06;
    const k = R / UNIT;
    radius = R;

    x.setTransform(ratio, 0, 0, ratio, 0, 0);
    x.clearRect(0, 0, w, h);
    x.lineCap = x.lineJoin = "round";
    x.translate(cx, cy);
    x.rotate(-90 * s * RAD);

    /** Run `f` standing on the rim at `deg` from the walker. */
    const onRim = (deg: number, f: () => void) => {
      x.save();
      x.rotate(deg * RAD);
      x.translate(0, -R);
      x.scale(k, k);
      f();
      x.restore();
    };

    let doing: Doing = null;
    let amount = 0;
    let flash = 0;
    for (const scene of SCENES) {
      const f = wrap(spin - scene.at);
      // Drawn as it passes the needle, undrawn once it's well behind.
      const t = reduced
        ? Number(Math.abs(f) < 100)
        : Math.min(clamp((f - NEEDLE + 4) / 26), clamp((118 - f) / 16));
      if (t > 0) onRim(f, () => drawScenery(scene.drawing, t));
      if (scene.action && scene.reach && Math.abs(f) < scene.reach) {
        doing = scene.action;
        amount = clamp((scene.reach - Math.abs(f)) / 4);
        // One short camera flash per sight, while it is still ahead.
        const since = f + FLASH_AHEAD;
        if (doing === "photo" && playing && since > 0)
          flash = clamp(1 - since / FLASH);
      }
    }

    // Record
    dot(0, 0, R, colours.surface);
    x.strokeStyle = colours.text;
    x.lineWidth = Math.max(2, 2.4 * k);
    x.beginPath();
    x.arc(0, 0, R, 0, TAU);
    x.stroke();
    x.save();
    x.rotate(spin * RAD);
    x.lineWidth = Math.max(1, k);
    x.strokeStyle = colours.border;
    for (let i = 0; i < 17; i++) {
      if (i % 5 === 4) continue;
      x.beginPath();
      x.arc(0, 0, R * (0.94 - i * 0.034), i * 0.9, i * 0.9 + TAU * 0.93);
      x.stroke();
    }
    dot(0, 0, R * 0.32, LOGO_GREEN);
    x.strokeStyle = colours.text;
    x.lineWidth = Math.max(1.5, 1.8 * k);
    x.beginPath();
    x.arc(0, 0, R * 0.32, 0, TAU);
    x.stroke();
    x.scale(R * 0.004, R * 0.004);
    x.translate(-50, -50);
    x.fillStyle = colours.text;
    x.fill(logoBody);
    const hop = intro && playing ? (time - HOP_DELAY) / HOP_SECONDS : 1;
    if (hop > 0) {
      const [dx, dy] = dotOffset(hop);
      dot(LOGO_DOT.x + dx, LOGO_DOT.y + dy, LOGO_DOT.r, colours.accent);
    }
    x.restore();

    // People
    const step = ((spin * RAD * UNIT) / STRIDE) * TAU;
    for (const friend of FRIENDS) {
      const f = ((((spin - friend.at + 60) % 360) + 360) % 360) - 60;
      const along = CAMP - friend.at - friend.place;
      const joined = f >= friend.place;
      const walking = joined && f <= friend.place + along;
      const at = !joined ? f : walking ? friend.place : f - along;
      if (at < NEEDLE || at > 112) continue;
      onRim(at, () => {
        const size = 1.3 * clamp((at - NEEDLE) / 7);
        x.scale(-size, size);
        drawPerson(
          walking ? "pack" : joined ? "stand" : "wave",
          1,
          step + friend.at,
          time,
          friend.hat,
        );
      });
    }
    onRim(0, () => {
      x.scale(-1.3, 1.3);
      drawPerson(doing, amount, step, time, undefined, flash);
    });

    // Tone arm. Lifts away while the record turns so it never crosses text.
    const at = (deg: number, r: number): Pt => [
      R * r * Math.sin(deg * RAD),
      -R * r * Math.cos(deg * RAD),
    ];
    const tip = at(NEEDLE, 1);
    const elbow = at(NEEDLE - 13, 1.12);
    const pivot = at(-104, 1.3);
    x.globalAlpha = clamp(Math.abs(s - 0.5) * 5 - 1.5);
    line([pivot, elbow, tip], colours.text, 6 * k);
    dot(...pivot, 20 * k, colours.text);
    line(
      [[mix(elbow[0], tip[0], 0.45), mix(elbow[1], tip[1], 0.45)], tip],
      colours.accent,
      13 * k,
    );
    dot(...tip, 3.5 * k, colours.text);
    x.globalAlpha = 1;
  }

  const tick = (now: number) => {
    frame = 0;
    const elapsed = Math.min(50, now - lastTime);
    lastTime = now;
    if (playing) spin += (elapsed / 1000) * DEG_PER_SECOND;
    draw(now / 1000);
    // Hidden (small screens on subpages) or background tab: stop the loop.
    if (playing && !document.hidden && canvas.clientWidth) request();
  };
  const request = () => {
    if (!frame) frame = requestAnimationFrame(tick);
  };

  addEventListener(
    "scroll",
    () => {
      const moved = scrollY - lastScroll;
      lastScroll = scrollY;
      // Docked, the ground moves at the same speed as the page.
      if (!reduced)
        spin += (clamp(moved, -160, 160) / radius / RAD) * mix(0.35, 1, turned);
      request();
    },
    { passive: true },
  );

  // Drag the record sideways on the landing page.
  let dragX: number | null = null;
  const stage = document.querySelector<HTMLElement>("[data-walker-stage]");
  stage?.addEventListener("pointerdown", (e) => {
    if (!(e.target as Element).closest("a, button")) dragX = e.clientX;
  });
  addEventListener("pointermove", (e) => {
    if (dragX === null) return;
    spin += (e.clientX - dragX) / radius / RAD;
    dragX = e.clientX;
    request();
  });
  for (const end of ["pointerup", "pointercancel"])
    addEventListener(end, () => (dragX = null));

  const label = () => {
    button.textContent =
      (playing ? button.dataset.pause : button.dataset.play) ?? "";
  };
  button.addEventListener("click", () => {
    playing = !playing;
    label();
    request();
  });
  button.hidden = false;

  const refresh = () => {
    readColours();
    request();
  };
  new MutationObserver(refresh).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  matchMedia("(prefers-color-scheme: dark)").addEventListener(
    "change",
    refresh,
  );
  new ResizeObserver(request).observe(canvas);
  document.addEventListener("visibilitychange", request);
  label();
  refresh();
}
