Set up tiny-docs for this GitHub repository so its README and `docs/` folder are published as a docs site on GitHub Pages.

1. Create `.github/workflows/docs.yml`:

   ```yaml
   name: Deploy Docs

   on:
     push:
       branches: [main]
     workflow_dispatch:

   permissions:
     contents: read
     pages: write
     id-token: write

   jobs:
     docs:
       uses: flo-bit/tiny-docs/.github/workflows/tiny-docs.yml@v1
   ```

   Use the repository's default branch instead of `main` if it differs.

2. Optional workflow inputs, under the `docs` job as `with:`:
   - `site`: site origin, default `https://<owner>.github.io` (set it if the repo uses a custom domain, e.g. `https://example.com`)
   - `base`: base path, default `/<repo>` (use `/` for a custom domain at the root)
   - `name`: site name, default the repo name

3. Put the docs in `docs/` as `.md` or `.mdx` files. The README is the home page. Prefix files and folders with numbers to order them (`01-install.md`); numbers are removed from URLs. Subfolders become sidebar sections. Link to other files with normal relative paths (`./02-usage.md`, `../src/index.ts`): links to docs pages stay on the site, links to any other file in the repo go to GitHub.

4. Optional: add `docs/PROMPT.md` with a short prompt like this one. It is shown at the top of the home page with a copy button and is not a page of its own.

5. Optional: add `tdocs.config.json` at the repo root. All keys are optional:

   ```json
   {
     "SITE_NAME": "My Project",
     "SITE_DESCRIPTION": "One sentence about the project.",
     "BASE_COLOR": "zinc",
     "ACCENT_COLOR": "blue",
     "SEARCH_ENABLED": true,
     "SHOW_THEME_TOGGLE": true,
     "REPLACE_README_WITH_TITLE": "Introduction",
     "EXCLUDE_README": false,
     "EXTRA_PAGES": ["packages/*/README.md"],
     "LINK_CHECK": "warn",
     "EDIT_LINK": true
   }
   ```

   `BASE_COLOR` is one of slate, gray, zinc, neutral, stone. `ACCENT_COLOR` is any Tailwind color name. `LINK_CHECK` is `warn`, `error` (fail the build on broken links) or `off`.

6. Tell me to enable GitHub Pages: Settings → Pages → Source: GitHub Actions. Do not change other repository settings.

7. After I push, check the "Deploy Docs" run in the Actions tab. The build log lists every link it could not resolve under `tiny-docs-link-check`; fix those in the markdown. The site is at `https://<owner>.github.io/<repo>/` unless `site`/`base` were set.
