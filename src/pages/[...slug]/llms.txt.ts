import type { APIRoute, GetStaticPaths } from "astro";
import { getSortedDocs, getSlug, getTitle } from "../../content-utils";
import { prompt } from "../../repo";

export const getStaticPaths: GetStaticPaths = async () => {
  const docs = await getSortedDocs();
  return docs.map((doc) => ({
    params: { slug: getSlug(doc) },
    props: { doc },
  }));
};

export const GET: APIRoute = async ({ props }) => {
  const doc = (props as any).doc;
  const raw = (doc.body ?? "").trimStart();
  let body = raw.startsWith("# ") ? raw : `# ${getTitle(doc)}\n\n${raw}`;
  if (doc.id === "readme" && prompt)
    body += `\n\n## Quick start prompt\n\n${prompt}`;
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
