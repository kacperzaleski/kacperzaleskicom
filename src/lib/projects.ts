import { getCollection, type CollectionEntry } from "astro:content";
import { localize, type Lang } from "~/i18n";

export type Project = CollectionEntry<"projects">["data"];

/**
 * Featured first, then most recently pushed. (The content store doesn't keep
 * the JSON's order, so sort here.)
 */
export async function getProjects() {
  return (await getCollection("projects"))
    .map((e) => e.data)
    .sort(
      (a, b) =>
        Number(b.featured) - Number(a.featured) ||
        (b.pushedAt ?? "").localeCompare(a.pushedAt ?? ""),
    );
}

/** Texts in a language: the override's `de:` block, English otherwise. */
export function projectText(p: Project, lang: Lang) {
  const de = lang === "de" ? p.de : undefined;
  return {
    title: de?.title ?? p.title,
    tagline: de?.tagline ?? p.tagline,
    body: de?.body ?? p.body,
    demoLabel: de?.demoLabel ?? p.demoLabel,
  };
}

/** A project's own page. */
export const projectPath = (slug: string, lang: Lang) =>
  localize(`/projects/${slug}`, lang);

/** Name of its social preview image under /og/. */
export const projectOgSlug = (slug: string, lang: Lang) =>
  `${lang === "de" ? "de-" : ""}project-${slug}`;
