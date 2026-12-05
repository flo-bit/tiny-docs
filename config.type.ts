export type Config = {
  SITE?: string;
  BASE?: string;
  SITE_NAME?: string;
  SITE_DESCRIPTION?: string;
  SITE_FAVICON?: string;
  SHOW_THEME_TOGGLE?: boolean;
  SEARCH_ENABLED?: boolean;
  BASE_COLOR?: string;
  ACCENT_COLOR?: string;

  FACEBOOK_URL?: string;
  TWITTER_URL?: string;
  GITHUB_URL?: string;
  LINKEDIN_URL?: string;
  YOUTUBE_URL?: string;
  BLUESKY_URL?: string;
  DISCORD_URL?: string;
  EMAIL?: string;

  EXCLUDE_README?: boolean;
  REPLACE_README_WITH_TITLE?: string;

  // Extra markdown files to build as pages: globs from the repo root, e.g. packages/<name>/README.md
  EXTRA_PAGES?: string[];
  /** What to do with links the build cannot resolve: "warn" (default), "error" (fail the build) or "off". */
  LINK_CHECK?: "warn" | "error" | "off";
  /** Show an "Edit on GitHub" link on every page (default true). */
  EDIT_LINK?: boolean;
};
