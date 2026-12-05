# Embeds

Drop a URL on its own line, or use a `::directive{}` inside your markdown.

## Built-in

- **YouTube** — paste a youtube link, or `::youtube{#VIDEO_ID}`
- **GitHub repo card** — paste `https://github.com/owner/repo`
- **Link card** — any other URL on its own line becomes a rich link card
- **Excalidraw** — `::excalidraw{src="$assets/diagram.svg"}` with an SVG exported from Excalidraw (needs a vendored `docs-builder/`, the SVG goes in `src/assets/`)
- **Callouts** — GitHub-style `> [!NOTE]`, `> [!TIP]`, `> [!WARNING]`, `> [!CAUTION]`, `> [!IMPORTANT]`

## Math and code

- Math: `$inline$` and `$$block$$` (rendered via MathJax).
- Code blocks: Shiki highlighting with `// [!code highlight]` annotations.
