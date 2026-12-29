# Design a bilingual site

Folio reads `folio.toml` in the current directory. Use nonempty, double-quoted strings, one setting per line. Paths are relative to the config file. This is the configuration for the site you are reading.

```toml
title = "Folio"
languages = "en ko"
theme = "jihoop"
repository = "https://github.com/jihoop-lang/folio/blob/main/"
output = "out/site"
playground = "off"
```

## Files and paths

| Setting | Purpose |
| --- | --- |
| `content` | Directory containing the first language’s `README.md`. Defaults to `docs`. |
| `output` | Directory for generated files. Defaults to `dist`. The CLI option `--out` takes precedence. |
| `public` | Directory of static files to copy to the site root. Hidden files are skipped. |
| `repository` | HTTP or HTTPS source URL ending in a slash. Used by `{{source}}`. |
| `playground` | Use `off` for static examples, `local` for files already in the output, or the directory containing `jihoop.wasm` and `lib.json`. |

## Translate a chapter

Put English chapters in `docs` and their Korean counterparts in `docs/ko`. Each directory needs a `README.md`. Match filenames to enable language links. Match the sequence of heading levels to keep section links when switching. Open search with / or Ctrl+K. Each language has its own index.

To link directly to another edition, use the path from the Markdown file
you are writing. In `docs/layout.md`, write `[한국어](ko/writing.md#목차에-추가하기)`.
In `docs/ko/layout.md`, write `[English](../writing.md#add-a-navigation-link)`.
Use the heading ID from the destination page. Folio keeps the query string
and fragment when it converts a chapter path to its published URL.
Run `folio verify` after building to check that each section exists.

Choose **Contents** to find a chapter. **On this page** lists its
`##` and `###` headings, including individual declarations on a library
page. On a narrow screen, open the list above the text to jump to a
section. Escape closes it without leaving your place.

## The Jihoop theme

Use this theme for Jihoop project manuals. Replace the starter’s `folio.toml` with the example above and point `repository` to your source tree ending in a slash. Each overview starts with the project name, a short paragraph and a list of two links to the first chapter and examples. Follow the [English overview](../docs/README.md) and [Korean overview](../docs/ko/README.md) for the required headings.

- `## Guides` contains three linked summaries. Start with a chapter link, then add an optional icon like `![](@/jihoop/computer.svg)` and a plain text summary.
- `## Examples` has a short introduction, then a `###` heading per example. Use an image or code block and a caption. Arrow keys move between examples. A link to a `####` heading inside an example opens that tab and scrolls to the section. Without JavaScript all examples stay visible.
- `## Resources` lists additional chapters, related manuals and the repository.

## Custom templates

Omit `theme` for the default reader. Set `layout = "layout.html"` to customize chapters. A themed overview keeps its own layout. Use `{{head}}` for browser assets and `{{body}}` inside an article. Include a partial with `{{> footer.html}}`. A separate root homepage uses `home = "home.html"` and a book prefix such as `prefix = "docs"`.
