import { getCollection } from "astro:content";
import { z } from "astro/zod";
import { docsSchema } from "./content.config";
import { removeNumbersAtBeginningOfString } from "./utils";
import { config } from "../config.server";
import { pageUrl, slugFromId } from "./repo";

function sortByCategory(a: any, b: any): number | undefined {
  const aCategory = getSortedCategory(a);
  const bCategory = getSortedCategory(b);
  if (aCategory !== bCategory) {
    return aCategory.localeCompare(bCategory);
  }
  return getSortTitle(a).localeCompare(getSortTitle(b)) ?? 0;
}

export const getSortedDocs = async () => {
  return (await getCollection("docs")).sort((a, b) => {
    let categorySort = sortByCategory(a, b);
    if (categorySort !== undefined) return categorySort;

    return getSortTitle(a).localeCompare(getSortTitle(b)) ?? 0;
  });
};

export const getDocs = async () => {
  const docs = await getSortedDocs();

  const categories = docs
    .map((doc) => getCategory(doc))
    .filter((category) => category);
  const uniqueCategories = [...new Set(categories)];

  uniqueCategories.unshift("");

  // turn into array of objects with category names and docs for each category
  const sortedDocs = uniqueCategories.map((category) => {
    return {
      category: category,
      docs: docs.filter((doc) => getCategory(doc) === category),
    };
  });
  return sortedDocs;
};

export async function hasSidebar() {
  const docs = await getSortedDocs();
  return docs.length > 1;
}

export const getNextAndPreviousDocs = async (doc: any) => {
  const docs = await getSortedDocs();

  const index = docs.findIndex((d) => d.id === doc.id);
  return {
    previous: index > 0 ? docs[index - 1] : null,
    next: index < docs.length - 1 ? docs[index + 1] : null,
  };
};

const docDataSchema = z.object({
  data: docsSchema,
  id: z.string(),
});

export const getSortTitle = (doc: z.infer<typeof docDataSchema>) => {
  const parts = doc.id.split("/");
  let title = parts.pop() || doc.id;

  if (doc.id === "readme") {
    title = "0000-" + (config.REPLACE_README_WITH_TITLE || "readme");
  } else if (title === "readme" && parts.length) {
    // packages/foo/README.md → "foo"
    title = parts.pop()!;
  }

  return title;
};

export const getSortedCategory = (doc: z.infer<typeof docDataSchema>) => {
  let id = doc.id;
  if (id.startsWith("docs/")) {
    id = id.slice(5);
  }

  let parts = id.split("/");
  // packages/foo/README.md belongs to "packages", not "foo"
  if (parts.length > 1 && parts[parts.length - 1] === "readme") parts.pop();
  const category = parts[parts.length - 2] ?? "";
  return category;
};

export const getCategory = (doc: z.infer<typeof docDataSchema>) => {
  return removeNumbersAtBeginningOfString(getSortedCategory(doc))?.replace(
    /-/g,
    " ",
  );
};

export const getTitle = (doc: z.infer<typeof docDataSchema>) => {
  let title = getSortTitle(doc);
  title = removeNumbersAtBeginningOfString(title) ?? "";

  title = title.replace(/-/g, " ");

  if (title) {
    return title.charAt(0).toUpperCase() + title.slice(1);
  }

  return title;
};

/** URL path segment(s) of a doc, without base: numbers stripped. */
export function getSlug(doc: z.infer<typeof docDataSchema>) {
  return slugFromId(doc.id);
}

/** Full URL of a doc, with base and trailing slash (the README is the home page). */
export function getUrl(doc: z.infer<typeof docDataSchema>) {
  return pageUrl(doc.id);
}
