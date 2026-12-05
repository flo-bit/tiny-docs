// After the build: list every internal link that does not resolve.
// Checks markdown links to repo files (collected while rendering) and every
// href/src in the built HTML that points into the site, including #anchors.
import type { AstroIntegration } from "astro";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "../config.server";
import { brokenLinks } from "../transform-links";

function htmlFiles(dir: string, prefix = ""): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? htmlFiles(join(dir, e.name), prefix + e.name + "/")
      : e.name.endsWith(".html")
        ? [prefix + e.name]
        : [],
  );
}

const decode = (s: string) =>
  s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'");

export default function linkCheck(): AstroIntegration {
  return {
    name: "tiny-docs-link-check",
    hooks: {
      "astro:build:done": ({ dir, logger }) => {
        const mode = config.LINK_CHECK ?? "warn";
        if (mode === "off") return;

        const out = fileURLToPath(dir);
        const base = (config.BASE ?? "").replace(/\/$/, "");
        const pages = htmlFiles(out);
        const ids = new Map<string, Set<string>>();
        const html = new Map<string, string>();
        for (const page of pages) {
          const text = readFileSync(join(out, page), "utf8");
          html.set(page, text);
          ids.set(
            page,
            new Set([...text.matchAll(/\sid="([^"]+)"/g)].map((m) => decode(m[1]))),
          );
        }

        // Which built file GitHub Pages would serve for a path (null: outside the base).
        const target = (pathname: string) => {
          let p = decodeURI(pathname);
          if (base && p !== base && !p.startsWith(base + "/")) return null;
          p = p.slice(base.length).replace(/^\/+/, "");
          const candidates =
            p === "" || p.endsWith("/")
              ? [p + "index.html"]
              : [p, p + "/index.html", p + ".html"];
          return candidates.find((c) => {
            const f = join(out, c);
            return existsSync(f) && statSync(f).isFile();
          });
        };

        const problems: string[] = brokenLinks.map(
          (l) => `${l.file}${l.line ? ":" + l.line : ""}  ${l.url}  (${l.reason})`,
        );
        // Already reported with file and line by the markdown pass.
        const seen = new Set<string>(brokenLinks.map((l) => l.url));
        for (const [page, text] of html) {
          const pageUrl = new URL(
            "http://site" + base + "/" + page.replace(/(^|\/)index\.html$/, "$1"),
          );
          // Only look inside <body> links and <head> stylesheet/script refs we emit.
          for (const m of text.matchAll(/\s(?:href|src)="([^"]*)"/g)) {
            const raw = decode(m[1]);
            if (!raw || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(raw)) continue;
            const url = new URL(raw, pageUrl);
            const file = url.pathname === pageUrl.pathname ? page : target(url.pathname);
            let problem: string | undefined;
            if (file === null) problem = "outside the site base " + (base || "/");
            else if (file === undefined) problem = "page or file not found";
            else if (url.hash && file.endsWith(".html")) {
              const id = decodeURIComponent(url.hash.slice(1));
              if (id && !ids.get(file)?.has(id)) problem = `no heading #${id}`;
            }
            if (!problem) continue;
            if (seen.has(raw) || seen.has(page + raw)) continue;
            seen.add(page + raw);
            problems.push(`${base}/${page.replace(/index\.html$/, "")}  ${raw}  (${problem})`);
          }
        }

        if (!problems.length) {
          logger.info(`All internal links resolve (${pages.length} pages).`);
          return;
        }
        const msg =
          `${problems.length} broken link${problems.length > 1 ? "s" : ""}:\n  ` +
          problems.join("\n  ");
        if (mode === "error") {
          logger.error(msg);
          throw new Error(
            `Link check failed. Fix the links above or set "LINK_CHECK": "warn" in tdocs.config.json.`,
          );
        }
        logger.warn(msg);
      },
    },
  };
}
