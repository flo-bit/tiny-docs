# Configuration

## Workflow inputs

```yaml
jobs:
  docs:
    uses: flo-bit/tiny-docs/.github/workflows/tiny-docs.yml@v1
    with:
      site: https://example.com # default: the repo's GitHub Pages URL
      base: /my-repo # default: the repo's GitHub Pages path
      name: My Project # default: the repo name
```

`site` and `base` default to what GitHub Pages reports, so custom domains work without setting them.

## tdocs.config.json

Add a `tdocs.config.json` file to the root of your repo to override defaults:

```json
{
  "SITE_NAME": "My Project",
  "SITE_DESCRIPTION": "A short description",
  "BASE_COLOR": "zinc",
  "ACCENT_COLOR": "emerald",
  "SEARCH_ENABLED": true,
  "SHOW_THEME_TOGGLE": true,
  "EXCLUDE_README": false,
  "REPLACE_README_WITH_TITLE": "Introduction",
  "GITHUB_URL": "https://github.com/you/your-repo",
  "EXTRA_PAGES": ["packages/*/README.md"],
  "LINK_CHECK": "warn",
  "EDIT_LINK": true
}
```

All fields are optional.

- `BASE_COLOR`: slate, gray, zinc, neutral or stone. `ACCENT_COLOR`: any Tailwind color.
- `EXTRA_PAGES`: markdown files outside `docs/` to build as pages, as globs from the repo root. Useful for monorepos whose packages have their own READMEs. Without it, links to those files open them on GitHub.
- `LINK_CHECK`: what the build does with links it cannot resolve. `warn` (default) lists them in the build log, `error` fails the build, `off` skips the check.
- `EDIT_LINK`: show "Edit this page on GitHub" under each page.
- Socials: `TWITTER_URL`, `BLUESKY_URL`, `DISCORD_URL`, `YOUTUBE_URL`, `LINKEDIN_URL`, `FACEBOOK_URL`, `EMAIL`.

See [`config.type.ts`](../config.type.ts) for the full list.

## Quick start prompt

Add `docs/PROMPT.md` (or `PROMPT.md` at the repo root) to show a prompt at the top of the home page, with a button that copies it. It is meant to be pasted into a coding agent to get started with your project. It is not a page of its own and is included in `llms.txt`.

## File ordering and categories

- Prefix a filename with digits + dash to control order, e.g. `01-intro.md`, `02-setup.md`. The prefix is stripped from the URL.
- Put files in a subfolder to group them under a sidebar category, e.g. `docs/guide/01-install.md` → category "guide".
