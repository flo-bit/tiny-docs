import type { APIRoute } from "astro";
import { config } from "../../config";
import { getSortedDocs } from "../content-utils";
import { prompt } from "../repo";

export const GET: APIRoute = async () => {
  const docs = await getSortedDocs();
  const parts = [`# ${config.SITE_NAME || "Documentation"} Full Documentation`];
  if (prompt) parts.push(`## Quick start prompt\n\n${prompt}`);
  parts.push(...docs.map((doc) => (doc.body ?? "").trim()));
  return new Response(parts.join("\n\n") + "\n", {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
