# Folio development guide

## Books and links

Keep Markdown parsing, link resolution, rendering and verification in Jihoop.
Resolve config paths relative to `folio.toml` and CLI paths relative to the
working directory. Use a dedicated output directory. Builds can leave
previously generated files there. Use a fresh directory for publication and
the same `--out DIR` for both build and verify.

- [Chapters](docs/writing.md) have one top-level title. Preserve sidebar
  order, directory URLs, language-local fragments and site-root assets when
  a book is deployed under a prefix. Use strict verification when editions
  share an outline. Keep code literal and escape raw Markdown HTML.
- [Library pages](docs/reference.md) expose public names, aliases, contracts
  and re-exports. Keep the search index, import examples and source line
  links consistent with the declarations. Render accessible MathML with
  the TeX annotation in [math.jhp](src/math.jhp).
- Keep [preview](src/preview.jhp) on loopback. Reject links in request
  paths. Publish reloads after successful builds. When serving a child
  command, pass the URL via `FOLIO_URL`, propagate its status and stop
  the server on exit.

## Runtime and checks

Keep [runtime assets](runtime/) with the executable. Plain Jihoop fences
stay display-only. Fetch the compiler on demand for run and check blocks.
Match the WebAssembly compiler and library. Preserve a readable fallback,
one job per page, execution and output bounds, and source-only drafts.
Map compiler byte columns to editor offsets when revealing an error.

| Change | Cases |
| --- | --- |
| Localized links and prefixes | `starter/links`, `book/language`, `book/chapter_links`, `theme/prefix`, `verify/destinations` |
| Parsing and math | `markdown/code_spans`, `markdown/duplicate`, `math/structure`, `math/invalid` |
| Library reference and search | `library/lines`, `library/contracts`, `search/reexports` |
| Serving and reload | `preview/paths`, `preview/arguments`, `preview/reload` |
| Worker and input | `starter/worker`, `starter/stdin`, `starter/stdin_limit` |

Use `jihoop build --offline` for the native CLI. See [Develop](README.md#develop)
for curl and Node.js prerequisites. To exercise real compiler blocks, use
`jihoop build playground -- DIR` with a Jihoop source checkout. Chromium
cases such as `browser/drafts` and `browser/api_examples` need Playwright
Core and the matching playground.

## Shared tools

Look for problems in dependencies even when only this project shows them.
When you copy a helper, rely on a private API, pack typed values into an
integer or rebuild arguments as text, reduce the problem to a small example.
Check the public API, the revision in use and other callers. Prefer an
existing operation and improve its examples if it was hard to find.

If a manual has to repair generated links, reproduce the issue with a
small book here and verify a consuming manual at its actual deployment
prefix. Keep chapter order, content and site policy in the book.

Fix shared behavior in the component that owns it. Use the smallest useful
change here and test both the owner and the original workflow, including
boundaries and failures. Remove obsolete workarounds. If an upstream fix
is out of scope or its source is unavailable, report the reproducer, impact,
paths, proposed fix and when any remaining workaround can go.

## Tests and CI

Keep the entry, dependencies and resources in [project.jhp](project.jhp),
targets in [build.jhp](build.jhp) and repeatable jobs in [ci.jhp](ci.jhp).
Write scripts and helpers in Jihoop. Use `std.task` with separate arguments.
Register one file per topic with `pub import` in `tests/main.jhp` or use
`tests/optional.jhp` for groups that need extra tools. Use `std.testing` and
put shared helpers under `testing/`. Do not add private runners.

Give each `pub fn test_name` a stable ID, a short behavior description and
an observable expectation. Use `jihoop test --groups`, `jihoop test --list`
and `jihoop test --show GROUP/CASE` to choose cases. Run each new case by
ID and its group when relevant. Check affected script modes and arguments.
Write guides, default docs and examples in English. Put Korean translations
in `*.ko.md` or `docs/ko/`. Test behavior independently of each edition's
examples. Check changed links, examples and workflow commands.

In each checkout, read the README and local instructions, check Git status
and preserve local work. Reuse valid caches. Leave full suites,
installation sweeps and unrelated optional checks to CI unless requested
or needed to reproduce a failure. Push commits or tags only when authorized.
Report the commit or tag, local results and an Actions link. Leave CI,
deployments and releases running unless asked to monitor them.
