# Links

Write links the way that works on GitHub: relative paths to the actual files. tiny-docs rewrites them for the site.

| Link in markdown | On the site |
| --- | --- |
| `./02-usage.md`, `./02-usage.md#options` | the page, `/docs/usage/#options` |
| `../README.md`, `/README.md` | the home page |
| `../src/index.ts#L10-L20` | the file on GitHub, at the commit the docs were built from |
| `../packages/foo/README.md` | GitHub, or the page if it is in `EXTRA_PAGES` |
| `../src/` | the folder on GitHub |
| `https://github.com/<you>/<repo>/blob/main/docs/x.md` | the page, if one exists |

- Paths may be relative to the file (`./foo.md`, `../bar.md`) or to the repo root (`/docs/foo.md`).
- Numeric prefixes (`01-`) and the extension can stay in the link; URLs drop them.
- Old URLs with the number (`/docs/02-usage`) redirect to the new ones.
- External links open in a new tab.

## Link check

Every build lists the links it could not resolve: links to files that do not exist and `#anchors` that match no heading. Look for `tiny-docs-link-check` in the build log. Set `"LINK_CHECK": "error"` in `tdocs.config.json` to fail the build instead.
