/**
 * A stick person walking on a spinning record while the needle draws the world
 * ahead. Plain canvas, no library.
 *
 * Starts big; scrolling turns it 90 degrees into the dock, a strip on the right.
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
  type Colour,
  type Stroke,
} from "./walker-scenery";
import { createFigures, type Doing } from "./walker-figure";

type Pt = [number, number];
const TAU = Math.PI * 2;
const RAD = Math.PI / 180;
/** Record radius in scenery units. */
const UNIT = 280;
/** Where the needle touches, in degrees from the walker (negative = ahead). */
const NEEDLE = -40;
/** Ground covered by one full step cycle, in scenery units. */
const STRIDE = 67;
const DEG_PER_SECOND = 9.5;
/** Room for the scenery above the rim, in scenery units. */
const SKY = 175;
/** Size of the people compared to the scenery. */
const PERSON = 1.2;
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

  const { drawKacper, drawFriend } = createFigures(x);

  const above = document.querySelector("[data-walker-above]");

  let spin = 8;
  let playing = !reduced;
  let radius = UNIT;
  let turned = 0;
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
    turned = reduced ? Number(scrolled > 0.5) : ease(scrolled);
    const s = turned;
    const wide = w > 760;
    // Keep in sync with --dock in global.css.
    const dock = clamp(w * 0.27, 84, 350);
    const R1 = Math.min(h * 0.6, (dock * 0.62) / 0.42);
    // On phones the record starts at its docked size, below the buttons, and
    // centred in whatever room is left there.
    // Phones held sideways: keep the scenery below the menu.
    const R0 = wide
      ? Math.min(w * 0.33, h < 600 ? (h * 0.82 - 76) / 1.45 : h * 0.54)
      : R1;
    const top = above ? above.getBoundingClientRect().bottom + scrollY : 0;
    const art = R0 * (SKY / UNIT + 2);
    const below = top + Math.max(0, h - top - art) / 2 + art - R0;
    const R = mix(R0, R1, s);
    const cx = mix(wide ? w * 0.69 : w * 0.5, w - dock + 1.42 * R1, s);
    const cy =
      mix(wide ? h * 0.82 : below, h * 0.5, s) -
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
        const size = PERSON * clamp((at - NEEDLE) / 7);
        x.scale(-size, size);
        const doing = walking ? "pack" : joined ? "stand" : "wave";
        drawFriend(
          { doing, amount: 1, step: step + friend.at, time },
          friend.hat,
          colours.border,
        );
      });
    }
    onRim(0, () => {
      x.scale(-PERSON, PERSON);
      drawKacper({ doing, amount, step, time, flash }, spin);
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
    // Background tab: stop the loop.
    if (playing && !document.hidden) request();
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
    const text = (playing ? button.dataset.pause : button.dataset.play) ?? "";
    button.ariaLabel = button.title = text;
    button.toggleAttribute("data-paused", !playing);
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
