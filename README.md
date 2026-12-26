# kacperzaleski.com

Personal site: CV, projects, contact. Static [Astro](https://astro.build) site on
Cloudflare Pages. No cookies, no trackers, no client framework.

## Quick start

```sh
corepack enable          # once, provides pnpm
pnpm install
pnpm dev                 # http://localhost:4321
```

| Command        | What it does                                             |
| -------------- | -------------------------------------------------------- |
| `pnpm dev`     | Dev server with hot reload                               |
| `pnpm sync`    | Refresh project data from GitHub only                    |
| `pnpm build`   | `sync` + static build into `dist/`                       |
| `pnpm preview` | Serve `dist/` locally                                    |
| `pnpm check`   | Type-check (`astro check`)                               |
| `pnpm lint`    | ESLint + Prettier check (`pnpm format` fixes formatting) |

Node version: `.nvmrc` (24). TypeScript is pinned to 6.x because `astro check`
and `typescript-eslint` don't support TS 7 yet.

## Where things live

```
src/
  data/cv.yml                  CV content (source for /cv AND /cv.pdf)
  content/projects/<slug>.md   Local overrides for project cards
  generated/projects.json      Written by the sync script (committed)
  assets/projects/             Project screenshots (written by sync, committed)
  assets/brand/                Logo source files
  pages/[...locale]/           Pages in EN (/cv) and DE (/de/cv), one file each
  pages/impressum, datenschutz German-only legal pages
  i18n/index.ts                UI strings (en/de) and language/path helpers
  pages/og/[slug].png.ts       Social preview images, built at build time
  lib/cv.ts, lib/cv-pdf.ts     CV loader/validation and PDF renderer
  lib/og.ts                    OG image list + renderer
  components/project-art/      Drawings for projects without a screenshot (<slug>.astro)
  scripts/walker.ts            The stick person on the record (canvas)
  scripts/walker-scenery.ts    What is on the record: edit SCENES to change the story
  styles/global.css            Colours, fonts, base styles (tokens at the top)
  consts.ts                    Site title, nav, contact email
projects.config.yml            Which GitHub repos appear on /projects
scripts/sync-projects.ts       Build-time GitHub sync
functions/api/contact.ts       Sends the contact form (Cloudflare Pages Function)
public/                        Copied as-is (favicons, manifest)
```

## Languages (English / German)

- English lives at `/…`, German at `/de/…`. Every page in
  `src/pages/[...locale]/` is built twice. The EN | DE switch in the header
  links to the same page in the other language; `hreflang` links are in each
  page and in the sitemap.
- **UI text** (nav, buttons, headings): `src/i18n/index.ts`, one entry per
  language. A missing German string falls back to English.
- **CV**: any text in `cv.yml` is either a plain string (same in both) or
  `{ en: …, de: … }`. Quote values containing commas, or use the block form
  (`en: …` / `de: …` on separate lines); the build fails on a stray key.
- **Projects**: add a `de:` block to `src/content/projects/<slug>.md` with
  `title`, `tagline`, `body`, `screenshot_alt` (all optional).
- `/impressum` and `/datenschutz` are German only, on purpose.
- New page: put it in `src/pages/[...locale]/`, add
  `export const getStaticPaths = localeStaticPaths;` and read `lang` from
  `Astro.props` (see any existing page).

## Edit the CV

Edit `src/data/cv.yml`. `/cv`, `/de/cv`, `/cv.pdf` and `/de/cv.pdf` are all generated from it, so
they can't drift apart. The build fails with a clear message if a date is
malformed or a field is missing.

- Never put a phone number, home address or plain email in it: it's public.
- The PDF must stay one page; check `dist/cv.pdf` after bigger edits.
- If you use a character outside basic Latin (e.g. Polish "ł"), the build
  stops and tells you which font subset to add in `src/lib/cv-pdf.ts`.

## Add a project

1. In the project repo, add `portfolio.yml` at the root:

   ```yaml
   title: My Project
   tagline: One line, max 100 characters
   status: live # live | demo | wip | archived ("archived" shows as "Completed")
   featured: false
   tags: [PyTorch, FastAPI]
   demo_url: https://my-project.kacperzaleski.com # optional
   screenshot: docs/screenshot.png # path in that repo, 1600x900 preferred
   ```

2. Add the repo to `projects.config.yml`:

   ```yaml
   - repo: kacperzaleski/my-project
     slug: my-project
   ```

3. Optional: `src/content/projects/my-project.md` overrides any field from
   `portfolio.yml` (front matter), and its body becomes the longer
   description on featured cards. Extra local-only fields:
   `screenshot_fit: contain` (letterbox instead of crop), `screenshot_alt`,
   `demo_label` (button text), `credits` (teammates, `name` + `url`) and `screenshot: ./file.png` for an image
   committed in `src/assets/projects/`.

No public repo? Use only `- slug: my-project` in `projects.config.yml` and put
everything in the override file, plus `language` and `updated: YYYY-MM-DD`
(see `geobench.md`).

4. `pnpm build`, commit the updated `src/generated/projects.json` and
   `src/assets/projects/*`, open a PR.

**Priority:** GitHub repo facts < `portfolio.yml` < local `.md` override.

**If GitHub is down or rate-limited** during a build, each project falls back
to its entry in the committed `projects.json`, with your local override files
still applied on top. The build never fails because of GitHub. Local builds:
`GITHUB_TOKEN=$(gh auth token) pnpm build` avoids the rate limit.

## Write a blog post

1. Create `src/content/blog/my-post.md` (URL: `/blog/my-post`), or a folder
   `src/content/blog/my-post/index.md` if you want images next to it.
2. Start with this header:

   ```yaml
   ---
   title: My post
   subtitle: One line shown under the title in the list
   date: 2026-11-06
   lang: en # or de, the language you write in
   tags: [optional]
   draft: true # remove when it's ready
   ---
   ```

3. Write Markdown below it. `pnpm dev` → http://localhost:4321/blog shows
   drafts too, marked "Draft". Remove `draft: true`, commit, open a PR.

`src/content/blog/how-to-write-a-post.md` is a draft template showing every
option (images, cover, code, tables). Files or folders starting with `_` are
ignored, handy for notes.

- `/blog` and `/de/blog` list all posts (newest first). A post is in one
  language; posts in the other language get a small EN/DE badge.
- Each post gets a social preview image with its title automatically.
- To preview drafts in a production build: `SHOW_DRAFTS=1 pnpm build`.
- No photos of children (scouts). Group-level or text only.

## Add a new section

Adding a section is a folder + a collection, no refactor (the blog is an
example):

1. Define a collection in `src/content.config.ts`.
2. Add pages under `src/pages/[...locale]/<section>/` with
   `export const getStaticPaths = localeStaticPaths;`.
3. Add `{ href: "/<section>", key: "nav.<section>" }` to `NAV` in
   `src/consts.ts` and `"nav.<section>"` in both languages in
   `src/i18n/index.ts`.
4. Optional: an OG image entry in `OG_PAGES` (`src/lib/og.ts`).

Scouts section rule: text only or group-level. Never photos of minors,
never children's names.

## SEO

- Titles and descriptions: `site.title` / `*.description` in
  `src/i18n/index.ts` (keep descriptions under ~155 characters).
- Structured data (schema.org JSON-LD) in `src/lib/seo.ts`: Person + WebSite on
  the home page, ProfilePage on the CV, BlogPosting on posts. Built from
  `cv.yml`. Test a URL with https://search.google.com/test/rich-results.
- `public/_headers` sets `X-Robots-Tag: noindex` on all `*.pages.dev`
  addresses, so only kacperzaleski.com gets indexed.
- Sitemap: `/sitemap-index.xml` (with EN/DE alternates). RSS: `/blog/rss.xml`.
- Google Search Console (property `kacperzaleski.com`, verified via DNS) shows
  indexing status and search queries.

## Hosting, DNS and deploys

```
GitHub repo ──push──▶ Cloudflare Pages ──▶ kacperzaleski.com
     │                    ▲                 www → 301 → apex
     │ PR ───────────────▶│ preview URL per branch
     │                    │
GitHub Actions ──deploy hook (daily / on demand)──┘
```

- **Registrar:** Hostinger. Only the nameservers are set there
  (`athena.ns.cloudflare.com`, `john.ns.cloudflare.com`). Don't edit DNS in
  Hostinger: it isn't used.
- **DNS:** Cloudflare dashboard → `kacperzaleski.com` → DNS. The apex and
  `www` records were created by Pages "Custom domains"; don't edit them by hand.
- **www → apex redirect:** Cloudflare → `kacperzaleski.com` → Rules →
  Redirect Rule, condition `http.host eq "www.kacperzaleski.com"`, 301 to
  `concat("https://kacperzaleski.com", http.request.uri.path)`, keep query string.
- **Pages project** `kacperzaleskicom`: build `pnpm build`, output `dist`,
  env `NODE_VERSION=24`, production branch `main`. Optional env
  `GITHUB_TOKEN` (fine-grained, public repos read-only) to avoid GitHub API
  rate limits during the sync.
- **Deploys:** merge to `main` → production. Every PR/branch →
  `https://<branch>.kacperzaleskicom.pages.dev`, linked on the PR.
  Rollback: Pages project → Deployments → pick an older one → "Rollback".
- **Scheduled rebuild:** `.github/workflows/rebuild.yml` POSTs to the deploy
  hook stored in the GitHub secret `CF_DEPLOY_HOOK`: daily at 04:17 UTC,
  manually (Actions → Rebuild site → Run workflow), or when a project repo
  sends a `repository_dispatch` of type `project-updated`:

  ```yaml
  # in a project repo's workflow, after pushing
  - run: gh api repos/kacperzaleski/kacperzaleskicom/dispatches -f event_type=project-updated
    env:
      GH_TOKEN: ${{ secrets.SITE_DISPATCH_TOKEN }} # PAT with Contents: write on this repo
  ```

- **Project demos** live on `<slug>.kacperzaleski.com`: give each demo its
  own Pages project (or other host) and add the subdomain under that
  project's "Custom domains".
- **CI:** `.github/workflows/ci.yml` runs lint, check and build on every PR.

### Debugging

| Symptom                                                               | Likely cause                                                                                                                                               |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| You see Hostinger's "parked domain" page                              | Your DNS resolver still caches the old nameservers. Check `dig NS kacperzaleski.com @1.1.1.1` (should be Cloudflare); flush your DNS or switch to 1.1.1.1. |
| `www` doesn't redirect / redirect loop                                | Redirect rule condition must be `www.kacperzaleski.com`, not the apex.                                                                                     |
| Projects page shows old data                                          | Sync fell back to committed JSON (rate limit / GitHub down). See the build log for `[sync-projects] WARN`; set `GITHUB_TOKEN` in Cloudflare.               |
| Build fails on the CV                                                 | Message names the bad field or missing glyph in `cv.yml`.                                                                                                  |
| Pages build fails with "No preset version installed for command pnpm" | Branch has no `pnpm-lock.yaml` / `package.json` (e.g. an empty branch).                                                                                    |

## Contact email

`hello@kacperzaleski.com`, set in `src/consts.ts` (`EMAIL`). Cloudflare Email
Routing (Compute → Email Service → Email Routing → Routing Rules) forwards it
to Kacper's Gmail. On the site it's never written into the HTML as a plain
address; a small inline script builds the link.

## Contact form

The form on the landing page and `/contact` posts to
`functions/api/contact.ts`, a Cloudflare Pages Function that emails the message
to Kacper through Cloudflare Email Service. Nothing is stored. Sending to a
verified destination address is free. If a variable is missing or sending
fails, the visitor sees the email address instead.

Setup, once, in the Cloudflare dashboard:

1. Compute → Email Service → Email Sending: onboard `kacperzaleski.com`.
2. My Profile → API Tokens: create a token with only the **Email Sending: Edit**
   permission.
3. Workers & Pages → `kacperzaleskicom` → Settings → Variables and Secrets,
   for Production (and Preview, to test on a PR):
   - `CF_ACCOUNT_ID`: the account ID
   - `EMAIL_API_TOKEN` (secret): the token from step 2
   - `CONTACT_TO` (secret): the inbox, exactly as listed under Email Routing →
     Destination Addresses
4. Redeploy; variables only apply to new deployments.

If messages don't arrive, check the deployment's Functions log and the Email
Service activity log.

## Legal pages

`/impressum` and `/datenschutz` (German only), reviewed by Kacper. Update the
Datenschutz text if you add analytics, embeds, forms or another mail/hosting
provider. If analytics is wanted, use Cloudflare Web Analytics (cookieless).
For a temporary "draft" banner while reworking a text, pass `draft` to
`LegalLayout`.
