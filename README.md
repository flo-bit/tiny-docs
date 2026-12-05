# Tiny docs

Quick to set up, simple, minimalistic docs for your GitHub project.

## How to use

1. Enable GitHub Pages in the repo settings: _Settings → Pages → Source: GitHub Actions_.

2. Add `.github/workflows/docs.yml`:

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

3. Push to `main`. After a minute or two the docs are live at `https://<owner>.github.io/<repo>/`.

The site is built from `README.md` and every markdown file in `docs/`. Relative links to other files in the repo keep working: they open the file on GitHub.

If the repo has a `docs/PROMPT.md`, it is shown at the top of the home page with a copy button, as a prompt to paste into a coding agent.

More:

- [Configuration](./docs/01-configuration.md)
- [Links](./docs/02-internal-links.md)
- [Embeds](./docs/03-embeds.md)
- [Customizing](./docs/04-customizing.md)
