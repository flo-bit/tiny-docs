// @ts-check
import { defineConfig } from "astro/config";
import { resolve } from "node:path";
import { unified } from "@astrojs/markdown-remark";
import remarkMath from "remark-math";
import rehypeMathjax from "rehype-mathjax";
import remarkGithubAdmonitionsToDirectives from "remark-github-admonitions-to-directives";
import {
  transformerMetaHighlight,
  transformerNotationHighlight,
} from "@shikijs/transformers";

import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import svelte from "@astrojs/svelte";
import tailwindcss from "@tailwindcss/vite";
import pagefind from "astro-pagefind";

import customEmbeds from "./custom-embeds";
import LinkCardEmbed from "./src/embeds/link-card/embed";
import YoutubeEmbed from "./src/embeds/youtube/embed";
import ExcalidrawEmbed from "./src/embeds/excalidraw/embed";
import GithubEmbed from "./src/embeds/github/embed";
import { calloutEmbeds } from "./src/embeds/callouts/embeds";

import { config } from "./config.server";
import remarkRepoLinks from "./transform-links";
import linkCheck from "./link-check";
import { legacyRedirects } from "./src/repo";

// https://astro.build/config
export default defineConfig({
  site: config.SITE || undefined,
  base: config.BASE || "/",
  trailingSlash: "ignore",
  output: "static",
  redirects: legacyRedirects,

  vite: {
    plugins: [tailwindcss()],
    resolve: {
      alias: {
        $components: resolve("./src/components"),
        $layouts: resolve("./src/layouts"),
        $assets: resolve("./src/assets"),
      },
    },
    define: {
      __PUBLIC_CONFIG__: JSON.stringify(config),
    },
  },

  integrations: [
    pagefind(),
    customEmbeds({
      embeds: [
        ExcalidrawEmbed,
        YoutubeEmbed,
        GithubEmbed,
        LinkCardEmbed,
        ...calloutEmbeds,
      ],
    }),
    mdx(),
    ...(config.SITE ? [sitemap()] : []),
    svelte(),
    linkCheck(),
  ],

  markdown: {
    processor: unified({
      remarkPlugins: [
        remarkGithubAdmonitionsToDirectives,
        remarkMath,
        remarkRepoLinks,
      ],
      rehypePlugins: [rehypeMathjax],
    }),
    shikiConfig: {
      themes: {
        light: "github-light",
        dark: "github-dark",
      },
      defaultColor: false,
      transformers: [
        transformerMetaHighlight(),
        transformerNotationHighlight(),
      ],
      wrap: true,
    },
  },

  prefetch: {
    prefetchAll: true,
  },
});
