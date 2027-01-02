# Preview and publish a manual

## Watch your changes

Start with [a new book](start.md). Run `folio dev notes/folio.toml` from its parent. The local server listens on loopback and reloads after a successful build. Linux uses inotify. macOS and Windows check file metadata every 250 ms. Stop with Ctrl+C.

To change the port, run `FOLIO_PORT=4180 folio dev notes/folio.toml` in a POSIX shell. In PowerShell, set `$env:FOLIO_PORT = "4180"` before starting Folio.

## Check a clean output directory

```sh
folio build notes/folio.toml --out preview
folio serve preview
```

Use an unused output directory. The CLI resolves `--out` from the working directory. A build replaces generated paths and leaves other files in place. Open the printed URL, follow a chapter link and search for a heading. The static server serves the existing files without rebuilding.

## Publish the contents

Upload the contents of `preview/` including fonts and search indexes.
Relative links work at a project subdirectory. Folio has already written
the [formulas](writing.md#formulas) as MathML. Each page with math links
the stylesheet for the local Gori Math font.

When you add a theme, keep paths in `@import` and `url()` relative to
the stylesheet that uses them. For example, `url("images/Map (2).svg")`
in `theme/main.css` points to `theme/images/Map (2).svg`. Run
`folio verify` to catch missing stylesheets, images and fonts.

Each language has a `search.json`. If you build a custom search tool,
the `text` field keeps the original Markdown inside paragraphs and the
literal contents of code blocks. The optional `markup` array gives pairs
of UTF-8 byte counts to keep and then skip. For example, `[0, 1, 3, 1]`
removes the backticks around `*u8` and keeps all three characters.
Keep any text after the last pair. `folio verify` checks these counts
and reports any pair that splits a character.

API records also include the dotted import path in `module`. For example,
`@std/slice.jhp` has `module` set to `std.slice`. Append a dot and the
`heading` to get a declaration's full name. When `heading` equals `page`,
the record describes the module itself.

A module record can include a `reexports` array. Each item names the
original `module`. A `name` selects one member and an optional `alias`
renames it. An `alias` alone names the module. Without either field, the
module forwards all public members with `*`.

## Run the same job as CI

From a Folio checkout, run `jihoop fetch --locked` once to get the Markdown
parser. Run `jihoop ci pages --offline` to build this
manual, typeset its formulas and check the generated site. To check
another project that has its own `folio.toml`, supply the project directory
after `--`. Each job writes `out/site` inside the selected project.

```sh
jihoop ci pages --offline -- "$PWD/../tui"
```

## Verify the generated files

Run `folio verify notes/folio.toml --out preview` after building. This command
reads the generated pages, source links, assets, search records and languages
without writing to the output directory. It also checks each formula's
MathML against its TeX annotation. It checks local destinations without
making network requests. For translations with matching outlines, add
`--strict` to require matching formulas and section links.

For custom layouts, the verifier checks `href`, `src` and `data-ko-href`
across line breaks, with single quotes, double quotes or unquoted values.
HTML examples in comments or a `textarea` do not count as links. Test
links created by JavaScript in a browser.
