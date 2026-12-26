/**
 * Build-time sync of project cards from GitHub.
 *
 *   node scripts/sync-projects.ts            (runs before `astro build`)
 *
 * For each repo in projects.config.yml:
 *   - GitHub API: description, language, stars, last push, default branch
 *   - raw portfolio.yml from the default branch (optional)
 *   - local overrides from src/content/projects/<slug>.md front matter
 *   - downloads the screenshot into src/assets/projects/<slug>.<ext>
 * Merge order: repo facts < portfolio.yml < local override.
 * Entries without a repo are built from the local override alone.
 *
 * Writes src/generated/projects.json. Never fails the build because GitHub is
 * unreachable: any repo that can't be fetched keeps its entry (and image) from
 * the last committed projects.json.
 *
 * Set GITHUB_TOKEN to raise the API rate limit or read private repos.
 */
import {
  existsSync,
  readFileSync,
  writeFileSync,
  readdirSync,
  rmSync,
} from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CONFIG = join(ROOT, "projects.config.yml");
const OVERRIDES = join(ROOT, "src/content/projects");
const OUT = join(ROOT, "src/generated/projects.json");
const IMG_DIR = join(ROOT, "src/assets/projects");
// Image paths in the JSON are relative to the JSON file (Astro image() resolves them).
const IMG_REL = "../assets/projects";

const STATUSES = ["live", "demo", "wip", "archived"] as const;
type Status = (typeof STATUSES)[number];

interface Credit {
  name: string;
  url: string;
}

interface Project {
  slug: string;
  repo?: string | undefined;
  repoUrl?: string | undefined;
  title: string;
  tagline: string;
  status: Status;
  featured: boolean;
  tags: string[];
  demoUrl?: string | undefined;
  /** Button text instead of "Live demo". */
  demoLabel?: string | undefined;
  screenshot?: string | undefined;
  screenshotFit: "cover" | "contain";
  screenshotAlt?: string | undefined;
  /** Teammates, shown as "With <name>" on the card. */
  credits?: Credit[] | undefined;
  language?: string | undefined;
  stars: number;
  pushedAt?: string | undefined;
  body?: string | undefined;
  /** German texts from the local override's `de:` block (falls back to English). */
  de?:
    | Partial<
        Record<
          "title" | "tagline" | "body" | "screenshotAlt" | "demoLabel",
          string
        >
      >
    | undefined;
}

const token = process.env.GITHUB_TOKEN;
const headers: Record<string, string> = {
  "User-Agent": "kacperzaleskicom-sync",
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
};

const log = (msg: string) => console.log(`[sync-projects] ${msg}`);
const warn = (msg: string) => console.warn(`[sync-projects] WARN ${msg}`);

async function get(url: string, accept: string): Promise<Response> {
  return fetch(url, {
    headers: { ...headers, Accept: accept },
    signal: AbortSignal.timeout(10_000),
  });
}

async function getJson<T>(url: string): Promise<T> {
  const res = await get(url, "application/vnd.github+json");
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  return (await res.json()) as T;
}

/** Raw file from a repo; undefined on 404, throws on other errors. */
async function getRaw(
  repo: string,
  ref: string,
  path: string,
): Promise<Response | undefined> {
  const url = `https://raw.githubusercontent.com/${repo}/${ref}/${path.replace(/^\/+/, "")}`;
  const res = await get(url, "*/*");
  if (res.status === 404) return undefined;
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  return res;
}

function readOverride(slug: string): {
  data: Record<string, unknown>;
  body?: string | undefined;
} {
  const file = join(OVERRIDES, `${slug}.md`);
  if (!existsSync(file)) return { data: {} };
  const text = readFileSync(file, "utf8");
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  if (!m) return { data: {}, body: text.trim() || undefined };
  return {
    data: (parse(m[1] ?? "") as Record<string, unknown> | null) ?? {},
    body: m[2]?.trim() || undefined,
  };
}

const str = (v: unknown) =>
  typeof v === "string" && v.trim() ? v.trim() : undefined;

function pick(...layers: Record<string, unknown>[]) {
  return (key: string): unknown => {
    for (let i = layers.length - 1; i >= 0; i--) {
      const v = layers[i]?.[key];
      if (v !== undefined && v !== null) return v;
    }
    return undefined;
  };
}

/**
 * Offline fallback: local override files are always available, so re-apply
 * their text fields on top of the last good entry. (A changed screenshot path
 * can't be fetched offline; the previous image is kept.)
 */
function applyOverride(
  prev: Project,
  override: { data: Record<string, unknown>; body?: string | undefined },
): Project {
  const d = override.data;
  const status = str(d["status"]);
  const fit = str(d["screenshot_fit"]);
  return {
    ...prev,
    title: str(d["title"]) ?? prev.title,
    tagline: str(d["tagline"]) ?? prev.tagline,
    status: STATUSES.includes(status as Status)
      ? (status as Status)
      : prev.status,
    featured:
      typeof d["featured"] === "boolean" ? d["featured"] : prev.featured,
    tags: Array.isArray(d["tags"])
      ? (d["tags"] as unknown[]).map(String)
      : prev.tags,
    demoUrl: str(d["demo_url"]) ?? prev.demoUrl,
    screenshotFit:
      fit === "contain" || fit === "cover" ? fit : prev.screenshotFit,
    screenshotAlt: str(d["screenshot_alt"]) ?? prev.screenshotAlt,
    credits: credits(d["credits"]) ?? prev.credits,
    body: override.body ?? prev.body,
    de: germanTexts(d["de"]) ?? prev.de,
  };
}

/** `de:` block in an override: { title, tagline, body, screenshot_alt }. */
function germanTexts(value: unknown): Project["de"] {
  if (!value || typeof value !== "object") return undefined;
  const v = value as Record<string, unknown>;
  const out: NonNullable<Project["de"]> = {};
  for (const [from, to] of [
    ["title", "title"],
    ["tagline", "tagline"],
    ["body", "body"],
    ["screenshot_alt", "screenshotAlt"],
    ["demo_label", "demoLabel"],
  ] as const) {
    const text = str(v[from]);
    if (text) out[to] = text;
  }
  return Object.keys(out).length ? out : undefined;
}

/** `credits:` in an override: a list of { name, url }. */
function credits(value: unknown): Credit[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const out = (value as Record<string, unknown>[]).flatMap((c) => {
    const name = str(c?.["name"]);
    const url = str(c?.["url"]);
    return name && url ? [{ name, url }] : [];
  });
  return out.length ? out : undefined;
}

/**
 * A repo's "Website" field counts as its live demo, unless it just points back
 * to this site (e.g. https://kacperzaleski.com/projects). Demos on
 * <slug>.kacperzaleski.com subdomains still count.
 */
function demoFromHomepage(homepage: string | null): string | undefined {
  if (!homepage) return undefined;
  try {
    const host = new URL(homepage).hostname;
    if (host === "kacperzaleski.com" || host === "www.kacperzaleski.com")
      return undefined;
    return homepage;
  } catch {
    return undefined;
  }
}

function removeImages(slug: string) {
  for (const f of readdirSync(IMG_DIR)) {
    if (f.replace(extname(f), "") === slug) rmSync(join(IMG_DIR, f));
  }
}

interface RepoFacts {
  name: string;
  description: string | null;
  html_url: string;
  language: string | null;
  stargazers_count: number;
  pushed_at: string;
  default_branch: string;
  homepage: string | null;
  topics?: string[];
}

/** "./file.png" is an image committed in src/assets/projects/. */
function localImage(slug: string, path: string): string | undefined {
  const file = path.slice(2);
  if (existsSync(join(IMG_DIR, file))) return `${IMG_REL}/${file}`;
  warn(`${slug}: screenshot ${path} not found in src/assets/projects`);
  return undefined;
}

type Entry = { repo?: string; slug?: string };

const slugOf = (e: Entry): string => {
  const slug = e.slug ?? e.repo?.split("/")[1]?.toLowerCase();
  if (!slug) throw new Error("projects.config.yml: entry needs repo or slug");
  return slug;
};

/** A project without a public repo: the override file is the only source. */
function fromOverride(slug: string): Project {
  const { data, body } = readOverride(slug);
  const title = str(data["title"]);
  const status = String(data["status"] ?? "wip") as Status;
  if (!title) throw new Error(`${slug}: no repo and no title in its override`);
  if (!STATUSES.includes(status))
    throw new Error(`${slug}: invalid status "${status}"`);
  const shot = str(data["screenshot"]);
  return {
    slug,
    title,
    tagline: str(data["tagline"]) ?? "",
    status,
    featured: data["featured"] === true,
    tags: Array.isArray(data["tags"]) ? data["tags"].map(String) : [],
    demoUrl: str(data["demo_url"]),
    demoLabel: str(data["demo_label"]),
    screenshot: shot?.startsWith("./") ? localImage(slug, shot) : undefined,
    screenshotFit: data["screenshot_fit"] === "contain" ? "contain" : "cover",
    screenshotAlt: str(data["screenshot_alt"]),
    credits: credits(data["credits"]),
    language: str(data["language"]),
    stars: 0,
    pushedAt: str(data["updated"]),
    body,
    de: germanTexts(data["de"]),
  };
}

async function syncOne(
  entry: Entry & { repo: string },
  previous: Project | undefined,
): Promise<Project> {
  const slug = slugOf(entry);
  const override = readOverride(slug);

  try {
    const facts = await getJson<RepoFacts>(
      `https://api.github.com/repos/${entry.repo}`,
    );
    const ref = facts.default_branch;

    let portfolio: Record<string, unknown> = {};
    const pf = await getRaw(entry.repo, ref, "portfolio.yml");
    if (pf)
      portfolio =
        (parse(await pf.text()) as Record<string, unknown> | null) ?? {};

    const base: Record<string, unknown> = {
      title: facts.name,
      tagline: facts.description ?? "",
      tags: facts.topics ?? [],
      status: "wip",
      featured: false,
      demo_url: demoFromHomepage(facts.homepage),
    };
    const v = pick(base, portfolio, override.data);

    const status = String(v("status"));
    if (!STATUSES.includes(status as Status)) {
      throw new Error(
        `invalid status "${status}" (use ${STATUSES.join(" | ")})`,
      );
    }
    const tagline = str(v("tagline")) ?? "";
    if (tagline.length > 100)
      warn(`${slug}: tagline is ${tagline.length} chars (limit 100)`);

    // Screenshot: always a path inside the repo, downloaded and committed.
    let screenshot: string | undefined;
    const shotPath = str(v("screenshot"));
    if (shotPath?.startsWith("./")) {
      screenshot = localImage(slug, shotPath);
    } else if (shotPath) {
      const res = await getRaw(entry.repo, ref, shotPath);
      if (!res) {
        warn(
          `${slug}: screenshot ${shotPath} not found in ${entry.repo}@${ref}`,
        );
      } else {
        const ext = extname(shotPath).toLowerCase() || ".png";
        removeImages(slug);
        writeFileSync(
          join(IMG_DIR, `${slug}${ext}`),
          Buffer.from(await res.arrayBuffer()),
        );
        screenshot = `${IMG_REL}/${slug}${ext}`;
      }
    } else {
      removeImages(slug);
    }

    const fit = str(v("screenshot_fit"));
    return {
      slug,
      repo: entry.repo,
      repoUrl: facts.html_url,
      title: str(v("title")) ?? facts.name,
      tagline,
      status: status as Status,
      featured: v("featured") === true,
      tags: Array.isArray(v("tags"))
        ? (v("tags") as unknown[]).map(String)
        : [],
      demoUrl: str(v("demo_url")),
      demoLabel: str(v("demo_label")),
      screenshot,
      screenshotFit: fit === "contain" ? "contain" : "cover",
      screenshotAlt: str(v("screenshot_alt")),
      credits: credits(v("credits")),
      language: facts.language ?? undefined,
      stars: facts.stargazers_count,
      pushedAt: facts.pushed_at,
      body: override.body,
      de: germanTexts(override.data["de"]),
    };
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    if (previous) {
      warn(`${slug}: ${reason}; using last committed data + local overrides`);
      return applyOverride(previous, override);
    }
    throw new Error(
      `${slug}: ${reason}, and no previous data to fall back to`,
      {
        cause: err,
      },
    );
  }
}

async function main() {
  const config = parse(readFileSync(CONFIG, "utf8")) as {
    projects: Entry[];
  };
  const previous: Project[] = existsSync(OUT)
    ? (JSON.parse(readFileSync(OUT, "utf8")) as Project[])
    : [];
  const prevBySlug = new Map(previous.map((p) => [p.slug, p]));

  const results = await Promise.allSettled(
    config.projects.map(async (e) =>
      e.repo
        ? syncOne({ ...e, repo: e.repo }, prevBySlug.get(slugOf(e)))
        : fromOverride(slugOf(e)),
    ),
  );

  const projects: Project[] = [];
  for (const r of results) {
    if (r.status === "fulfilled") projects.push(r.value);
    else
      warn(
        `skipped: ${r.reason instanceof Error ? r.reason.message : r.reason}`,
      );
  }

  projects.sort(
    (a, b) =>
      Number(b.featured) - Number(a.featured) ||
      (b.pushedAt ?? "").localeCompare(a.pushedAt ?? ""),
  );

  writeFileSync(OUT, JSON.stringify(projects, null, 2) + "\n");
  log(`wrote ${projects.length} project(s) to ${OUT.replace(ROOT + "/", "")}`);
}

main().catch((err) => {
  // Last resort: never break the build if a committed copy exists.
  if (existsSync(OUT)) {
    warn(
      `sync failed (${err instanceof Error ? err.message : err}); using committed projects.json`,
    );
    process.exit(0);
  }
  console.error(err);
  process.exit(1);
});
