import type { APIRoute } from "astro";
import { config } from "../../config";
import { getDocs, getSlug, getTitle } from "../content-utils";
import { prompt } from "../repo";

export const GET: APIRoute = async ({ site }) => {
  const docs = await getDocs();
  const abs = (path: string) => (site ? new URL(path, site).href : path);

  const line = (doc: any) => {
    const desc = doc.data?.shortDescription || doc.data?.description;
    return `- [${getTitle(doc)}](${abs(`${config.BASE ?? ""}/${getSlug(doc)}/llms.txt`)})${desc ? `: ${desc}` : ""}`;
  };
  const sections = docs
    .map(({ category, docs: entries }) => {
      const heading = category || "Overview";
      return `## ${heading}\n\n${entries.map(line).join("\n")}`;
    })
    .join("\n\n");

  const body =
    `# ${config.SITE_NAME || "Documentation"}\n\n` +
    (config.SITE_DESCRIPTION ? `> ${config.SITE_DESCRIPTION}\n\n` : "") +
    (prompt ? `## Quick start prompt\n\n${prompt}\n\n` : "") +
    `${sections}\n\n` +
    `## Optional\n\n- [Full documentation](${abs((config.BASE ?? "") + "/llms-full.txt")})\n`;

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
