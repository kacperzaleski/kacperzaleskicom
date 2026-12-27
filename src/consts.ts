export const SITE = {
  title: "Kacper Zaleski",
} as const;

// Adding a section = add a page under src/pages/[...locale]/, an entry here,
// and its label in both languages in src/i18n/index.ts.
// CV and projects are not in the menu: the signs on the landing page and in the
// footer lead there.
export const NAV = [
  { href: "/", key: "nav.home" },
  { href: "/blog", key: "nav.blog" },
  { href: "/contact", key: "nav.contact" },
] as const;

export const LEGAL_NAV = [
  { href: "/impressum", label: "Impressum" },
  { href: "/datenschutz", label: "Datenschutz" },
] as const;

// Contact email, split so it never appears as one string in the HTML.
// (e.g. { user: "hello", domain: "kacperzaleski.com" }).
// Cloudflare Email Routing forwards it to Kacper's inbox.
export const EMAIL = { user: "hello", domain: "kacperzaleski.com" } as const;
