// What the build knows about the repository the docs come from: which files
// exist, which become pages, and where each one lives on GitHub.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, posix } from "node:path";
import picomatch from "picomatch";
import { slug as githubSlug } from "github-slugger";
import { config, contentRoot } from "../config.server";

// The workflow renames .md to .mdx before building, so both spellings are the same file.
const MD = /\.mdx?$/i;
const stripMd = (p: string) => p.replace(MD, "");

/** Files (relative to the repo root) that become pages. */
export const pagePatterns = [
  "docs/**/[^_]*.{md,mdx}",
  ...(config.EXCLUDE_README ? [] : ["[Rr][Ee][Aa][Dd][Mm][Ee].{md,mdx}"]),
  // The workflow renames .md to .mdx, so "x/README.md" must also match "x/README.mdx".
  ...(config.EXTRA_PAGES ?? []).map((p) => p.replace(/\.mdx?$/i, ".{md,mdx}")),
];
export const ignoredPatterns = [
  "docs/[Pp][Rr][Oo][Mm][Pp][Tt].{md,mdx}",
  "**/node_modules/**",
  "docs-builder/**",
];
export const isPagePath = picomatch(pagePatterns, { ignore: ignoredPatterns });

function git(args: string[]) {
  try {
    return execFileSync("git", args, {
      cwd: contentRoot,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
      maxBuffer: 64 * 1024 * 1024,
    });
  } catch {
    return undefined;
  }
}

function walk(dir: string, prefix = ""): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if ([".git", "node_modules", "docs-builder", "dist"].includes(entry.name))
      continue;
    const rel = prefix + entry.name;
    if (entry.isDirectory()) out.push(...walk(join(dir, entry.name), rel + "/"));
    else out.push(rel);
  }
  return out;
}

const list = (s?: string) =>
  (s ?? "").split("\0").filter((f) => f && !f.startsWith("docs-builder/"));
const notBuilder = ["--", ".", ":(exclude)docs-builder"];
const tracked = list(git(["ls-files", "-z", ...notBuilder]));
const untracked = list(
  git(["ls-files", "-z", "--others", "--exclude-standard", ...notBuilder]),
);
const isGit = tracked.length > 0;
const files = isGit ? [...tracked, ...untracked] : walk(contentRoot);

/** Repo path of every file; markdown keyed without extension, preferring the tracked spelling. */
const fileByKey = new Map<string, string>();
for (const f of isGit ? [...untracked, ...tracked] : files)
  fileByKey.set(MD.test(f) ? stripMd(f) : f, f);
const dirs = new Set<string>([""]);
for (const f of files) {
  const parts = f.split("/");
  for (let i = 1; i < parts.length; i++) dirs.add(parts.slice(0, i).join("/"));
}

function findFile(path: string) {
  return fileByKey.get(MD.test(path) ? stripMd(path) : path);
}

const parseRepo = (url?: string) =>
  url?.match(/github\.com[/:]([^/]+)\/([^/#?\s]+?)(?:\.git)?\/?\s*$/)?.slice(1, 3).join("/");

export const repo = {
  /** owner/name */
  name:
    process.env.GITHUB_REPOSITORY ||
    parseRepo(git(["remote", "get-url", "origin"])) ||
    parseRepo(config.GITHUB_URL),
  /** Commit the docs are built from, so file links do not drift. */
  commit: git(["rev-parse", "HEAD"])?.trim() || process.env.GITHUB_SHA || "HEAD",
  /** Branch for "Edit on GitHub" links. */
  branch:
    process.env.GITHUB_REF_TYPE === "branch"
      ? process.env.GITHUB_REF_NAME!
      : git(["rev-parse", "--abbrev-ref", "HEAD"])?.trim().replace(/^HEAD$/, "") ||
        "main",
  /** Path of the content root inside the git repo (for monorepo subfolders). */
  prefix: git(["rev-parse", "--show-prefix"])?.trim() ?? "",
};

export function githubUrl(path: string, kind: "blob" | "tree" | "edit" = "blob") {
  if (!repo.name) return undefined;
  const ref = kind === "edit" ? repo.branch : repo.commit;
  const full = posix.join(repo.prefix, path).replace(/^\.?\/?|\/$/g, "");
  return `https://github.com/${repo.name}/${kind}/${ref}/${encodeURI(full)}`;
}

/** Repo path of a page's source file as it is on GitHub (README.md, not the renamed README.mdx). */
export function sourcePath(path: string) {
  return findFile(path) ?? path;
}

export function removeNumberPrefix(str: string) {
  return str.replace(/^[0-9]+-/, "");
}

/** Collection id of a page file: same as Astro's default glob id. */
export function entryId(path: string, frontmatterSlug?: unknown) {
  if (frontmatterSlug) return String(frontmatterSlug);
  return stripMd(path)
    .split("/")
    .map((s) => githubSlug(s))
    .join("/")
    .replace(/\/index$/, "");
}

/** URL path of a page without base: numbers stripped from every segment. */
export function slugFromId(id: string) {
  return id.split("/").map(removeNumberPrefix).join("/");
}

const base = (config.BASE ?? "").replace(/\/$/, "");

/** Full URL path of a page, with base and trailing slash. */
export function pageUrl(id: string) {
  if (id === "readme") return base + "/";
  return `${base}/${slugFromId(id)}/`;
}

function frontmatterSlug(path: string) {
  for (const p of [path, stripMd(path) + ".mdx", stripMd(path) + ".md"]) {
    const file = join(contentRoot, p);
    if (!existsSync(file)) continue;
    const head = readFileSync(file, "utf8").slice(0, 4000);
    const fm = head.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1];
    return fm?.match(/^slug:\s*["']?([^"'\r\n]+?)["']?\s*$/m)?.[1];
  }
}

/** Page file (without extension) → URL. */
const pages = new Map<string, string>();
for (const f of files)
  if (MD.test(f) && isPagePath(f))
    pages.set(stripMd(f), pageUrl(entryId(f, frontmatterSlug(f))));

/**
 * Old URLs that still get links: the numbered file path (/docs/02-client) for
 * pages whose URL strips the number. Maps path (without base) → page URL.
 */
/** Folder → URL of its README page, if that README is a page. */
const readmePages = new Map<string, string>();
for (const [file, url] of pages) {
  const m = file.match(/^(?:(.*)\/)?readme$/i);
  if (m) readmePages.set(m[1] ?? "", url);
}

export const legacyRedirects: Record<string, string> = Object.fromEntries(
  [...pages].flatMap(([file, url]) => {
    const id = entryId(file);
    const from = "/" + id;
    return url !== pageUrl(id) || from === "/" + slugFromId(id) || id === "readme"
      ? []
      : [[from, url]];
  }),
);
if ([...pages.values()].includes(pageUrl("readme"))) legacyRedirects["/readme"] = base + "/";

export type Resolved =
  | { kind: "page"; url: string }
  | { kind: "github"; url: string }
  | { kind: "missing"; path: string };

/** Resolve a path relative to the repo root to a docs page, a GitHub URL, or nothing. */
export function resolveRepoPath(path: string): Resolved {
  path = posix.normalize(decodeURI(path)).replace(/^\/+|\/+$/g, "");
  if (path === ".") path = "";
  if (path.startsWith("..")) return { kind: "missing", path };

  // ./02-usage.md, ./02-usage (no extension), or a folder with a README page.
  const file = findFile(path);
  const page =
    (MD.test(path) || !file || MD.test(file) ? pages.get(stripMd(path)) : undefined) ??
    (dirs.has(path) ? readmePages.get(path) : undefined);
  if (page) return { kind: "page", url: page };

  const url = file
    ? githubUrl(file)
    : dirs.has(path)
      ? githubUrl(path, "tree")
      : undefined;
  if (url) return { kind: "github", url };
  return { kind: "missing", path };
}

/** For https://github.com/<this repo>/blob/<ref>/<path>: the path relative to the content root. */
export function repoPathFromGithubUrl(url: string) {
  if (!repo.name) return undefined;
  const m = url.match(
    /^https?:\/\/(?:www\.)?github\.com\/([^/]+\/[^/]+)\/(?:blob|tree)\/[^/]+\/([^#?]*)/i,
  );
  if (!m || m[1].toLowerCase() !== repo.name.toLowerCase()) return undefined;
  const path = decodeURIComponent(m[2]);
  if (!path.startsWith(repo.prefix)) return undefined;
  return path.slice(repo.prefix.length);
}

/** Quick start prompt: docs/PROMPT.md, or PROMPT.md at the repo root. */
export const prompt = (() => {
  for (const p of ["docs/PROMPT", "PROMPT"]) {
    for (const ext of [".md", ".mdx"]) {
      const file = join(contentRoot, p + ext);
      if (existsSync(file)) return readFileSync(file, "utf8").trim();
    }
  }
})();
