# Folio 0.1.0

[한국어](README.ko.md) · [Read the jihoop manual](https://jihoop-lang.github.io/jihoop/docs/) · [Try a program and proof](https://jihoop-lang.github.io/jihoop/docs/start/)

Folio turns a directory of Markdown files into a static site. The parser,
link resolver, template engine, search indexer and library reference generator
are [written in jihoop](src/main.jhp). A page can include LaTeX math,
[diagrams](#diagrams) and editable jihoop examples. Readers can **Run** a program or **Check** a proof
using the compiler in a browser worker.

## Make a site

Use Linux on x86-64 or AArch64 with procfs and jihoop 0.9.0. `./dev` builds
the native binary offline. It looks for the compiler in `JIHOOP`, then at
`../jihoop/out/jihoop`, then on `PATH`. To build the compiler and the
interactive starter from source, place the two repositories side by side.

```sh
git clone --branch v0.9.0 https://github.com/jihoop-lang/jihoop.git
git clone https://github.com/jihoop-lang/folio.git
./jihoop/dev
cd folio
./dev playground ../jihoop
out/folio init out/notes
out/folio dev out/notes/folio.toml
```

Visit [localhost](http://127.0.0.1:4173/). Change `out/notes/docs/README.md`
and save. The preview rebuilds and reloads. `FOLIO_PORT` selects another port.
Stop it with Ctrl+C. Preview and playground setup use Python 3.9 or newer.

```sh
out/folio build out/notes/folio.toml
node runtime/typeset.cjs out/notes/dist
```

Publish the contents of `out/notes/dist/` over HTTP. URLs are relative, so
a project subdirectory works. Use a fresh `--out DIR` for a release. Builds
overwrite generated paths and leave other files, including deleted pages
from older builds, alone. The Node.js step is optional. It renders formulas
into HTML and MathML at build time, reports invalid math and removes the
browser math script. Without that step, pages containing math load the
bundled KaTeX locally. No npm install or CDN is needed.

## Write a lesson

Start every file with one `# Title`. Put `- [Label](page.md)` entries under
`## Group` headings in `docs/README.md` to order the sidebar and previous
and next links. Other Markdown files follow in filename order. Each chapter
gets a directory URL. A link such as `[Proof](logic.md#double-negation)`
is resolved in the current language. Use `@/diagram.svg` for a file at the
site root.

````md
# Logic

## Double negation

For a Boolean $x$ we can check this identity.

$$
\neg(\neg x) = x
$$

```jihoop check
theorem twice : (x: Bool) -> Path(Bool, !(!x), x) by {
    intro x
    cases x
    refl
}
```

```jihoop run
import std.io

fn main() { io.println("Hello, Folio!") }
```
````

Each interactive block is a complete source file. Ctrl+Enter or Cmd+Enter
runs the selected block. Removing `refl` displays the unfinished goal.
The editor supports copying, stopping and resetting. A plain `jihoop` fence
is display-only. With the playground disabled, all examples remain readable
and copyable. The compiler is fetched only when a reader requests a run or
check. It uses an in-memory WASI filesystem, offline compilation, a ten-second
timeout and a 64 KiB output limit. Only one job runs on a page at a time.

For a multi-file example use `jihoop run project=demo` and put
`projects.json` next to `lib.json`. The example file is `demo.jhp`.
The JSON maps each project name to a map of relative filenames and their
text contents. Supply any required manifests, locks and dependency files
in advance. See the [jihoop site build](https://github.com/jihoop-lang/jihoop/blob/main/site/build)
for two working projects.

The Markdown dialect supports headings, paragraphs, flat ordered and
unordered lists, emphasis with asterisks, links, images, quotes, pipe
tables, horizontal rules, code spans, backtick and tilde fences, inline
`$…$` and display `$$…$$` math. Start display math on its own line. Escape
a literal dollar with `\$`. Code is kept literal. Raw HTML in Markdown
is escaped. This is a subset of Markdown. Use trusted layouts for HTML
and KaTeX-supported math commands for formulas.

## Diagrams

Write a short sentence about the result before the block. Readers of the
Markdown and `jihoop search` can then see what the paths mean. For example,
the unit of a monad gives two ways to get the same arrow from `x` to `T(y)`.

```diagram square
x --η(x)--> T(x) --T(f)--> T(y)
x --f--> y --η(y)--> T(y)
```

The first path goes right then down. The second goes down then right.
Each must have two arrows, with the same start and end as the other path.
All four corners can have the same name. An optional label after
`diagram square` goes in the center. Folio checks the shape. A separate
`jihoop check` block can prove that the composites agree.

A flow follows a single line. Use `--label-->` on a labeled arrow or
`-->` on an unlabeled arrow in either kind of path.

```diagram flow
Red --tick--> Green --tick--> Amber --tick--> Red
```

A tree has one root. Start it at the left margin and indent each child
two spaces beyond its parent. Siblings can share a label.

```diagram tree
true
  true
  false
    bit
```

Labels are literal text, including spaces and Unicode. In paths, `--`
is reserved for arrows. Blank lines are ignored. Folio reports the file
and line of a malformed diagram. The build emits HTML with CSS arrows or
a nested list and indexes the labels in reading order. Diagrams work
without JavaScript, the playground or the optional math step.

## Configure a book

Run `out/folio build` in the project directory to read `folio.toml`, or
pass a config path. The file uses a flat TOML subset with nonempty
double-quoted strings, no escapes and `#` comments. All keys are optional.
Paths in the file are relative to the config. CLI paths are relative to
the working directory.

| Key | Default | Purpose |
| --- | --- | --- |
| `title` | `Folio` | Site name |
| `content` | `docs` | Markdown directory with `README.md` |
| `output` | `dist` | Dedicated output directory, overridden by `--out DIR` |
| `layout` | Bundled [layout](runtime/starter/layout.html) | HTML template for each page |
| `public` | None | Static files copied to the site root, excluding hidden files |
| `prefix` | Site root | One directory name for the book, e.g. `docs` |
| `home` | None | Separate homepage template at the site root, requires `prefix` |
| `languages` | `en` | Space-separated codes, e.g. `en ko` |
| `release` | Empty | Site version, overridden by `--release VERSION` |
| `repository` | None | Source URL ending in `/`, e.g. `https://github.com/org/repo/blob/main/` |
| `library` | None | Directory of jihoop modules for the `api.md` chapter |
| `playground` | Auto | `off`, `local` or a directory with `jihoop.wasm` and `lib.json` |

Auto looks for `out/playground/` beside the bundled `runtime/`. Use `local`
when the compiler and library are already staged in the output directory.
Keep `runtime/` next to `out/` or `bin/` when moving the binary, or pass
`--runtime DIR` to `build` or `dev`. The bundled files use `folio/` and
`worker.js` at the site root.

The first language reads files directly under `content`. For `en ko`, add
`docs/ko/README.md` and translated chapters under `docs/ko/`. Use matching
filenames for language links. Matching outlines let section links follow
the language switch. Search is local to each book and loads on demand
with `/` or Ctrl+K. Built-in controls have English and Korean labels.

### Templates

The [starter](runtime/starter/) and [jihoop layouts](https://github.com/jihoop-lang/jihoop/tree/main/site/layouts)
show the template slots in context.

- `{{head}}` loads styles and browser behavior. `{{body}}` inserts the
  rendered article. Put it in an `article` element inside `body class="folio"`.
- `{{navigation}}`, `{{toc}}`, `{{previous}}`, `{{next}}`, `{{languages}}`
  and `{{search}}` insert navigation and controls.
- `{{root}}` and `{{book}}` point to the site and book roots with trailing
  slashes. `{{source}}` requires a configured repository.
- `{{site}}`, `{{title}}`, `{{group}}`, `{{filename}}`, `{{lang}}` and
  `{{version}}` are HTML-escaped values.
- `{{> footer.html}}` expands a partial relative to its containing template.
  `{{if ko 목차|Contents}}` chooses localized text.

### Library reference

Set `library = "../lib"` and add `api.md` to each book. The library directory
contains one folder per package. For example, `lib/std/io.jhp` gets a page
at `api/std/io/` with a copyable `import "@std/io.jhp" *`. Each page lists
direct imports, including aliases and selected names. A `pub` marks a
re-export. Links to other files stay in the reader's language.

Folio indexes public signatures, preceding `//` comments and names selected
by re-exports. It includes the types in a `pub mutual` block and qualifies
members of public modules, such as `Choice.value`. Set `repository` to link
each declaration to its source line. The reader follows the layout of the
jihoop libraries. Start each declaration on its own line, put the name on
that line and write one-line `const` and `type` declarations. It reads the
source as written. Use `jihoop check --lib` to check the types.

## Develop

`./dev test` builds Folio and exercises rendering, diagrams, links, localization,
error handling, pre-rendered math and live reload. It needs Python 3.9+
and a recent Node.js. After `./dev playground ../jihoop` it also executes
the two starter blocks with the real WebAssembly compiler.

Folio is distributed under [Apache-2.0](LICENSE). The browser WASI worker
and highlighting code adapt the [jihoop website](https://github.com/jihoop-lang/jihoop/tree/db4ac4ec0adea5b9d5f4e9ebbbbaffca1cb554d4/site).
The bundled KaTeX 0.19.1 files and fonts retain their [MIT license](runtime/public/folio/katex/LICENSE.txt).
The stylesheet uses the swap variant with WOFF2 font URLs.
