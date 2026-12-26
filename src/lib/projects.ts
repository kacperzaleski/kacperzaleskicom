import { getCollection } from "astro:content";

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
