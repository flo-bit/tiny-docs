// Rewrites links in markdown so links that work on GitHub also work on the docs site:
// links to pages go to the page, links to any other file in the repo go to GitHub.
// Links it cannot resolve are collected and reported by the link check.
import { posix, relative } from "node:path";
import { visit } from "unist-util-visit";
import { contentRoot } from "../config.server";
import { repoPathFromGithubUrl, resolveRepoPath, sourcePath } from "../src/repo";

export type BrokenLink = { file: string; line?: number; url: string; reason: string };
export const brokenLinks: BrokenLink[] = [];

const SCHEME = /^[a-z][a-z0-9+.-]*:/i;

/**
 * Rewrite one URL found in `file` (repo path of the markdown file).
 * Returns the new URL, or undefined to leave it untouched.
 */
export function rewriteUrl(url: string, file: string, report: (reason: string) => void) {
  url = url.trim();
  if (!url || url.startsWith("#") || url.startsWith("//")) return;

  let path: string;
  if (SCHEME.test(url)) {
    const repoPath = repoPathFromGithubUrl(url);
    if (repoPath === undefined) return;
    const resolved = resolveRepoPath(repoPath);
    if (resolved.kind !== "page") return; // keep the GitHub link as written
    return resolved.url + (url.match(/#.*$/)?.[0] ?? "");
  }

  const hashIndex = url.indexOf("#");
  const hash = hashIndex >= 0 ? url.slice(hashIndex) : "";
  path = (hashIndex >= 0 ? url.slice(0, hashIndex) : url).replace(/\?.*$/, "");
  if (!path) return;

  // "/x" is relative to the repo root on GitHub; otherwise relative to the file.
  const repoPath = path.startsWith("/")
    ? path
    : posix.join(posix.dirname(file), path);
  const resolved = resolveRepoPath(repoPath);
  if (resolved.kind === "missing") {
    report(`no file or page "${resolved.path || "/"}" in the repo`);
    return;
  }
  return resolved.url + hash;
}

function remarkRepoLinks() {
  return (tree: any, vfile: any) => {
    if (!vfile.path) return;
    const file = sourcePath(
      relative(contentRoot, vfile.path).split(/[\\/]/).join("/"),
    );
    const fix = (node: any, key: string, url: string) => {
      const next = rewriteUrl(url, file, (reason) =>
        brokenLinks.push({ file, line: node.position?.start?.line, url, reason }),
      );
      if (next !== undefined) node[key] = next;
      return next;
    };

    visit(tree, (node: any) => {
      if ((node.type === "link" || node.type === "definition") && node.url) {
        fix(node, "url", node.url);
      } else if (
        (node.type === "mdxJsxTextElement" || node.type === "mdxJsxFlowElement") &&
        node.name === "a"
      ) {
        // <a href="..."> in .mdx (the workflow renames .md to .mdx)
        for (const attr of node.attributes ?? []) {
          if (attr.name === "href" && typeof attr.value === "string")
            fix(Object.assign(attr, { position: node.position }), "value", attr.value);
        }
      } else if (node.type === "html" && typeof node.value === "string") {
        node.value = node.value.replace(
          /(<a\b[^>]*?\shref=)(["'])(.*?)\2/gi,
          (m: string, pre: string, q: string, href: string) => {
            const holder = { position: node.position, href };
            const next = fix(holder, "href", href);
            return next === undefined ? m : `${pre}${q}${next}${q}`;
          },
        );
      }
    });
  };
}

export default remarkRepoLinks;
