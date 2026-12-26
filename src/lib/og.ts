import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";

/**
 * Open Graph images (1200x630 PNG), rendered at build time.
 * satori lays out text into SVG, resvg rasterises it. No browser needed.
 */

export interface OgPage {
  /** File name under /og/, without extension. */
  slug: string;
  /** Page path this image belongs to. */
  path: string;
  eyebrow: string;
  title: string;
  subtitle: string;
}

export const OG_PAGES: OgPage[] = [
  {
    slug: "home",
    path: "/",
    eyebrow: "AI / Machine Learning Engineer",
    title: "Kacper Zaleski",
    subtitle: "Model training and software engineering. Vienna.",
  },
  {
    slug: "cv",
    path: "/cv",
    eyebrow: "Kacper Zaleski",
    title: "CV",
    subtitle: "Experience, education and skills. PDF download included.",
  },
  {
    slug: "projects",
    path: "/projects",
    eyebrow: "Kacper Zaleski",
    title: "Projects",
    subtitle: "Medical imaging, knowledge graphs and other things I've built.",
  },
  {
    slug: "contact",
    path: "/contact",
    eyebrow: "Kacper Zaleski",
    title: "Get in touch",
    subtitle: "Email, GitHub and LinkedIn.",
  },
  {
    slug: "blog",
    path: "/blog",
    eyebrow: "Kacper Zaleski",
    title: "Blog",
    subtitle: "Notes on machine learning, projects and more.",
  },
  {
    slug: "de-blog",
    path: "/de/blog",
    eyebrow: "Kacper Zaleski",
    title: "Blog",
    subtitle: "Notizen zu Machine Learning, Projekten und mehr.",
  },
  {
    slug: "de-home",
    path: "/de",
    eyebrow: "AI / Machine Learning Engineer",
    title: "Kacper Zaleski",
    subtitle: "Modelltraining und Softwareentwicklung. Wien.",
  },
  {
    slug: "de-cv",
    path: "/de/cv",
    eyebrow: "Kacper Zaleski",
    title: "Lebenslauf",
    subtitle: "Berufserfahrung, Ausbildung und Kenntnisse. Mit PDF-Download.",
  },
  {
    slug: "de-projects",
    path: "/de/projects",
    eyebrow: "Kacper Zaleski",
    title: "Projekte",
    subtitle: "Medizinische Bildgebung, Knowledge Graphs und mehr.",
  },
  {
    slug: "de-contact",
    path: "/de/contact",
    eyebrow: "Kacper Zaleski",
    title: "Kontakt",
    subtitle: "E-Mail, GitHub und LinkedIn.",
  },
];

/** OG image URL path for a public page path; falls back to the home image of that language. */
export function ogImageFor(path: string, lang: "en" | "de" = "en"): string {
  const page = OG_PAGES.find((p) => p.path === path);
  return `/og/${page?.slug ?? (lang === "de" ? "de-home" : "home")}.png`;
}

const require = createRequire(import.meta.url);
const font = (file: string) => readFileSync(require.resolve(file));

const FONTS = [
  {
    name: "Display",
    data: font(
      "@fontsource/brygada-1918/files/brygada-1918-latin-700-normal.woff",
    ),
    weight: 700 as const,
  },
  {
    name: "Body",
    data: font("@fontsource/lato/files/lato-latin-400-normal.woff"),
    weight: 400 as const,
  },
  {
    name: "Body",
    data: font("@fontsource/lato/files/lato-latin-700-normal.woff"),
    weight: 600 as const,
  },
];

const W = 1200;
const H = 630;
const C = {
  bg: "#1e4a38",
  record: "#143428",
  groove: "#3c765a",
  text: "#f4f6ea",
  muted: "#c6d4c4",
  accent: "#ff8a4c",
  dark: "#12261d",
};

/** The landing page in one still: the walker on the record. */
function recordDataUrl(): string {
  const R = 400;
  const cx = 890;
  const cy = 640;
  const grooves = Array.from(
    { length: 17 },
    (_, i) =>
      `<circle cx="${cx}" cy="${cy}" r="${R * (0.94 - i * 0.034)}" stroke="${C.groove}" stroke-width="1.5"/>`,
  ).join("");
  const kz = "M92 376V136M256 136L92 256L256 376L420 136H256M256 376H420";
  const points =
    "M92 136h.1M92 256h.1M92 376h.1M256 136h.1M256 376h.1M420 136h.1M420 376h.1M338 256h.1";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<g fill="none" stroke-linecap="round" stroke-linejoin="round">
<path d="M930 262L1010 120L1046 158L1076 118L1160 340" fill="${C.groove}" stroke="${C.text}" stroke-width="4"/>
<circle cx="${cx}" cy="${cy}" r="${R}" fill="${C.record}" stroke="${C.text}" stroke-width="4"/>${grooves}
<circle cx="${cx}" cy="${cy}" r="128" fill="${C.accent}"/>
<g transform="translate(${cx - 72} ${cy - 122}) scale(.28)"><path d="${kz}" stroke="${C.dark}" stroke-width="36"/><path d="${points}" stroke="${C.text}" stroke-width="66"/></g>
<g stroke="${C.text}" stroke-width="6.5"><path d="M892 184L870 210L852 236H843M892 184L908 210L926 232H917M892 184L888 138M888 144L868 160L852 152M888 144L906 162L900 182"/><circle cx="885" cy="116" r="15" fill="${C.bg}"/></g>
<path d="M865 116A20 20 0 0 1 905 113" stroke="${C.accent}" stroke-width="5.5"/><path d="M893 113v9" stroke="${C.accent}" stroke-width="10"/><circle cx="877" cy="115" r="2.6" fill="${C.text}"/>
</g></svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

const RECORD = recordDataUrl();

// Minimal element helper so we don't need React/JSX for satori.
type Node = { type: string; props: Record<string, unknown> };
const el = (
  type: string,
  style: Record<string, unknown>,
  children?: (Node | string)[] | Node | string,
  extra: Record<string, unknown> = {},
): Node => ({ type, props: { style, children, ...extra } });

export async function renderOg(page: OgPage): Promise<Uint8Array<ArrayBuffer>> {
  const tree = el(
    "div",
    {
      width: W,
      height: H,
      display: "flex",
      flexDirection: "column",
      backgroundColor: C.bg,
      position: "relative",
      fontFamily: "Body",
    },
    [
      el(
        "img",
        { position: "absolute", left: 0, top: 0, width: W, height: H },
        undefined,
        {
          src: RECORD,
          width: W,
          height: H,
        },
      ),
      el(
        "div",
        {
          display: "flex",
          flexDirection: "column",
          padding: "72px 80px 0",
        },
        [
          el(
            "div",
            {
              fontSize: 28,
              fontWeight: 600,
              color: C.accent,
            },
            page.eyebrow,
          ),
          el(
            "div",
            {
              fontFamily: "Display",
              fontSize:
                page.title.length > 40
                  ? 64
                  : page.title.length > 24
                    ? 80
                    : page.title.length > 16
                      ? 96
                      : 120,
              fontWeight: 700,
              color: C.text,
              letterSpacing: -2,
              maxWidth: 640,
              lineHeight: 1.05,
              marginTop: 8,
            },
            page.title,
          ),
          el(
            "div",
            {
              fontSize: 34,
              color: C.muted,
              marginTop: 24,
              maxWidth: 430,
              lineHeight: 1.35,
            },
            page.subtitle,
          ),
        ],
      ),
      el(
        "div",
        {
          position: "absolute",
          left: 80,
          bottom: 48,
          fontSize: 26,
          fontWeight: 600,
          color: C.text,
        },
        "kacperzaleski.com",
      ),
    ],
  );

  // satori's types expect a ReactNode; our plain objects have the same shape.
  const svg = await satori(tree as unknown as Parameters<typeof satori>[0], {
    width: W,
    height: H,
    fonts: FONTS,
  });
  const png = new Resvg(svg, { fitTo: { mode: "width", value: W } })
    .render()
    .asPng();
  return new Uint8Array(png);
}
