import type { APIRoute } from "astro";
import { OG_PAGES, renderOg, type OgPage } from "~/lib/og";
import { LANGS } from "~/i18n";
import { getPosts } from "~/lib/blog";
import {
  getProjects,
  projectOgSlug,
  projectPath,
  projectText,
} from "~/lib/projects";

// Prerendered at build time into dist/og/<slug>.png: fixed pages plus one
// image per project and language, and one per blog post.
export async function getStaticPaths() {
  const posts = await getPosts();
  const postPages: OgPage[] = posts.map((post) => ({
    slug: `blog-${post.id}`,
    path: `/blog/${post.id}`,
    eyebrow: "Kacper Zaleski · Blog",
    title: post.data.title,
    subtitle: post.data.subtitle,
  }));
  const projectPages: OgPage[] = (await getProjects()).flatMap((p) =>
    LANGS.map((lang) => {
      const { title, tagline } = projectText(p, lang);
      return {
        slug: projectOgSlug(p.slug, lang),
        path: projectPath(p.slug, lang),
        eyebrow: "Kacper Zaleski",
        title,
        subtitle: tagline,
      };
    }),
  );
  return [...OG_PAGES, ...projectPages, ...postPages].map((page) => ({
    params: { slug: page.slug },
    props: { page },
  }));
}

export const GET: APIRoute<{ page: OgPage }> = async ({ props }) => {
  const png = await renderOg(props.page);
  return new Response(png, { headers: { "Content-Type": "image/png" } });
};
