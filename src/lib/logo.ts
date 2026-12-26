/**
 * The logo on a 100x100 box: a 3x3 kernel melted into an "h", and one dot that
 * completes it to a K. Single source for the header, the record and the OG
 * images. The icon files in public/ and src/assets/brand/ hold a copy.
 */
export const LOGO_BODY =
  "M14.22 31.36A15.17 15.17 0 1 1 34.71 31.36A5.06 5.06 0 0 0 34.71 38.81A15.17 15.17 0 0 1 35.08 39.17A5.06 5.06 0 0 0 42.16 39.17A15.17 15.17 0 0 1 67.9 51.22A13.15 13.15 0 0 0 77.99 65.07A15.17 15.17 0 1 1 59.4 78.62A13.15 13.15 0 0 0 49.31 64.77A15.17 15.17 0 0 1 42.16 60.83A5.06 5.06 0 0 0 35.08 60.83A15.17 15.17 0 0 1 34.71 61.19A5.06 5.06 0 0 0 34.71 68.64A15.17 15.17 0 1 1 14.22 68.64A5.06 5.06 0 0 0 14.22 61.19A15.17 15.17 0 0 1 14.22 38.81A5.06 5.06 0 0 0 14.22 31.36Z";
export const LOGO_DOT = { x: 76.54, y: 19.66, r: 14.16 };
/** The logo always sits on this green, in both themes. */
export const LOGO_GREEN = "#1e4a38";

/** Seconds before the dot shows up, and how long it takes to settle. */
export const HOP_DELAY = 0.6;
export const HOP_SECONDS = 1.1;

/**
 * Offset of the dot from its place at `t` (0..1): it drops onto the stem, hops
 * over and settles with a small bounce.
 */
export function dotOffset(t: number): [number, number] {
  const stem: [number, number] = [-52.07, -28.83];
  if (t >= 1) return [0, 0];
  if (t < 0.3) return [stem[0], stem[1] - 60 * (1 - (t / 0.3) ** 2)];
  if (t < 0.74) {
    const u = (t - 0.3) / 0.44;
    return [stem[0] * (1 - u), stem[1] * (1 - u) - 120 * u * (1 - u)];
  }
  const u = (t - 0.74) / 0.26;
  return [0, -28 * u * (1 - u)];
}

/** The same motion as CSS keyframes. */
export function hopKeyframes(name: string): string {
  const steps = 25;
  const frames = Array.from({ length: steps + 1 }, (_, i) => {
    const [x, y] = dotOffset(i / steps).map((v) => Number(v.toFixed(1)));
    const opacity = i === 0 ? ";opacity:0" : i === 2 ? ";opacity:1" : "";
    return `${(100 * i) / steps}%{transform:translate(${x}px,${y}px)${opacity}}`;
  });
  return `@keyframes ${name}{${frames.join("")}}`;
}
