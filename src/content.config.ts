import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { glob } from "astro/loaders";
import { contentRoot } from "../config.server";
import { entryId, ignoredPatterns, pagePatterns } from "./repo";

export const docsSchema = z.object({
  title: z.string().optional(),
  description: z.string().optional(),
  shortDescription: z.string().optional(),
});

const docs = defineCollection({
  loader: glob({
    pattern: [...pagePatterns, ...ignoredPatterns.map((p) => "!" + p)],
    base: contentRoot,
    generateId: ({ entry, data }) => entryId(entry, data.slug),
  }),
  schema: docsSchema,
});

export const collections = { docs };
