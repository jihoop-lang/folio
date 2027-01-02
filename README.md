# Folio 0.7.0

[Manual](https://jihoop-lang.github.io/folio/) · [The Jihoop Project](https://jihoop-lang.github.io/) · [Contributing](https://github.com/jihoop-lang/.github/blob/main/CONTRIBUTING.md)

[Korean](README.ko.md) · [Read the jihoop manual](https://jihoop-lang.github.io/jihoop/docs/) · [Try a program and proof](https://jihoop-lang.github.io/jihoop/docs/start/)

Folio turns a directory of Markdown files into a static site. It uses the
[Jihoop Markdown parser](https://github.com/jihoop-lang/markdown) to read
chapters. Folio [renders the pages](src/markdown.jhp), resolves links, builds
the search index and generates library references. A page can include TeX formulas and
editable jihoop examples. Readers can **Run** a program or **Check** a proof
using the compiler in a browser worker.

## Make a site

With Git and [Jihoop 0.26.0 or later](https://jihoop-lang.github.io/jihoop/#install),
run `jihoop install folio`.
The explicit form `jihoop install https://github.com/jihoop-lang/folio.git`
also installs the command with its templates, themes and static assets. You can also unpack a [release](https://github.com/jihoop-lang/folio/releases)
for your platform and add its `bin/` directory to `PATH`. Keep `runtime/`
beside `bin/` as specified in [project.jhp](project.jhp).

Folio runs on Linux x86-64 and AArch64 with procfs, macOS on Apple Silicon
and Windows x64. To build from source, run `jihoop fetch --locked` once
to fetch the parser pinned in [jihoop.lock](jihoop.lock), then
`jihoop build --offline`. With a local clone containing that commit,
`jihoop fetch --locked --local markdown ../markdown` also works offline.
Keep `runtime/` next to `out/` when moving the build.
On Windows, try these commands in PowerShell.

```powershell
jihoop fetch --locked
jihoop build --offline
.\out\folio.exe init ".\out\field notes"
.\out\folio.exe build ".\out\field notes\folio.toml"
.\out\folio.exe dev ".\out\field notes\folio.toml"
```

To bootstrap the compiler and build the interactive starter from source on
Linux, place the two repositories side by side.

```sh
git clone https://github.com/jihoop-lang/jihoop.git
git clone https://github.com/jihoop-lang/folio.git
(cd jihoop && ./bootstrap/stage1)
export PATH="$PWD/jihoop/out:$PATH"
cd folio
jihoop fetch --locked
jihoop build --offline
jihoop build playground -- ../jihoop
out/folio init out/notes
out/folio dev out/notes/folio.toml
```

Visit [localhost](http://127.0.0.1:4173/). Change `docs/README.md` inside the
new project and save. The preview rebuilds and reloads. `FOLIO_PORT` selects another port.
Stop it with Ctrl+C. Preview listens only on loopback. Linux uses inotify.
macOS and Windows check file metadata every 250 ms. A failed build leaves
the browser on the last successful revision. Use `folio serve DIR` to serve
a generated site without live reload. Both preview modes reject links in
request paths, including directory junctions on Windows. The [playground target](build.jhp) compiles the WebAssembly worker’s compiler
and bundles the matching standard library.

For automated checks, `folio serve DIR -- COMMAND [ARG ...]` chooses an unused
loopback port and passes the URL to the command in `FOLIO_URL`. The server
closes when the command exits and returns its status. Set `FOLIO_PORT` to
request a particular port.

```sh
FOLIO_PORT=0 folio serve out/notes/dist -- sh -c 'curl -fsS "$FOLIO_URL"'
```

```sh
out/folio build out/notes/folio.toml
out/folio verify out/notes/folio.toml
```

Publish the contents of `out/notes/dist/` over HTTP. URLs are relative, so
a project subdirectory works. Use a fresh `--out DIR` for a release. Builds
overwrite generated paths and leave other files, including deleted pages
from older builds, alone. Folio's [Jihoop math parser](src/math.jhp)
writes MathML directly into each page and preserves the TeX annotation.
Readers can see formulas with JavaScript disabled. If your build script
ran a separate math pass, remove that step.

Use the same `--out DIR` for `build` and `verify`. Add `--strict` to `verify`
when translations share an outline. See [publication](docs/publish.md).

## Write a lesson

Start every file with one `# Title`. Put `- [Label](page.md)` entries under
`## Group` headings in `docs/README.md` to order the sidebar and previous
and next links. Other Markdown files follow in filename order. Each chapter
gets a directory URL. A link such as `[Proof](logic.md#double-negation)`
is resolved in the current language. Use `@/logo.svg` for a file at the
site root.

Press `/` or Ctrl+K to search this language's chapters. Try a pointer
type such as `*u8`, a theorem name or a [qualified name](docs/reference.md#make-an-item-searchable)
such as `std.slice.sum`. [Search snippets](docs/writing.md#markdown)
keep literal code and omit link destinations. Press Ctrl+Enter or
Cmd+Enter in the search field to compare results in separate tabs.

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

You can look up an API and return to your [draft](docs/writing.md#read-or-run)
in the same tab. Reset clears the saved code for that block. Program input
and output stay out of drafts.

Write `jihoop run stdin` on the opening fence to add a **Program input**
box. Run reads the current text from the beginning. Reset clears the box.
This also works with `project=demo`.

A [custom editor](docs/writing.md#standard-input) can send
`{mode: "run", source, stdin: "42\n"}` when the reader presses Run.
Only the program receives this text. The worker accepts up to 64 KiB of
UTF-8 per run, adds no newline and discards unread input. Missing or empty
input gives immediate end of file. Check requests ignore `stdin`.

When a compiler error points into the example, select the underlined
[source location](docs/writing.md#correct-an-error) to return to the editor.
You can type over the selected name and run or check the block again.

Both **Run** and **Check** use Jihoop 0.26.0's compile-time checks.
An invalid index or division stops compilation before any output from the
program. For programs that start and then report an error, a custom editor
can send `{mode: "run", source, runtimeErrors: true}` to receive a separate
`stderr` field on failure. The combined `output` still has both streams.

For a compiler error in a custom editor, call
`FolioJihoop.errorLocation(source, output, file)` from `folio/jihoop.js`.
Pass the same file name as the worker request (default `demo.jhp`). The
result is `undefined` if no error points into that source. Otherwise,
`label` begins at `index` in the output. The one-based `line` and byte
`column` map to textarea offsets `start` and `end`. On activating the
label, call `FolioJihoop.revealError(editor, mirror, location)` with the
textarea and the aligned, highlighted `pre` beneath it. Remove the link
when the reader edits the source.

In a proof written with `by`, choose **All goals** to follow each step.
For a single tactic, place the cursor on it and choose **Goal at cursor**
or press Ctrl+Shift+Enter or Cmd+Shift+Enter. **Check** still verifies
the whole proof without showing the intermediate goals.

When the bundled compiler supports proof inspection, a custom editor can
send the worker `{mode: "check", source, goals: true}` to show the context
at each tactic. Set `goals` to `{line: 6, column: 5}` to focus on a source
position. Lines and UTF-8 byte columns start at one. The response includes
the compiler output and the ordinary check status.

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
is escaped. Use trusted layouts for HTML. The [formula guide](docs/writing.md#formulas)
shows the supported TeX subset. An unknown command or an unbalanced group
stops the build with a file name and line number.

## Configure a book

Run `out/folio build` in the project directory to read `folio.toml`, or
pass a config path. The file uses a flat TOML subset with nonempty
double-quoted strings, no escapes and `#` comments. All keys are optional.
Paths in the file are relative to the config. CLI paths are relative to
the working directory. On Windows, use forward slashes in `folio.toml`,
for example `output = "out/site"`. Command-line paths accept either separator.

| Key | Default | Purpose |
| --- | --- | --- |
| `title` | `Folio` | Site name |
| `content` | `docs` | Markdown directory with `README.md` |
| `output` | `dist` | Dedicated output directory, overridden by `--out DIR` |
| `theme` | None | Bundled theme for the overview of each language and its chapters |
| `layout` | Bundled [layout](runtime/starter/layout.html) | HTML template for each page |
| `public` | None | Static files copied to the site root. Hidden entries are skipped and links are rejected. |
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

### Jihoop project sites

Folio includes the theme used by [this configuration](folio.toml).
The bundled `jihoop` theme needs a `repository` URL for the page source link.
Its [overview](docs/README.md) uses a title, introduction and two links
in a list, then three level-two sections for guide cards, examples and
resources. Each level-three heading in the examples opens a tab. See
[the bilingual layout guide](docs/layout.md) for both language trees.
An explicit `layout` overrides the chapter template. Remove the starter's
`layout` setting to use the themed reader. Without a theme the default
reader and output assets stay unchanged.

The bundled theme adapts the [organization website](https://github.com/jihoop-lang/jihoop-lang.github.io)
under Apache-2.0. The rabbit, lake, pixel icons and lettering are based on
its assets.

The default reader and the Jihoop theme use [Jihoop Gori](https://github.com/jihoop-lang/fonts)
for English and Korean text and Gori Mono for code. Gori Emoji supplies
color emoji that occupy two cells in code. Pages with formulas use Gori Math
for operators, accents and scalable delimiters. Folio copies the WOFF2 files
and [their license](runtime/public/folio/gori/OFL.txt) to
`folio/gori/`. The `{{head}}` slot loads [gori.css](runtime/public/folio/gori/gori.css).
A standalone home page can link `folio/gori/gori.css` and use `var(--gori)` and
`var(--gori-mono)` in its stylesheet.

### Templates

The [starter](runtime/starter/) and [jihoop layouts](https://github.com/jihoop-lang/jihoop/tree/main/site/layouts)
show the template slots in context.

- `{{head}}` loads styles and browser behavior. `{{body}}` inserts the
  rendered article. Put it in an `article` element inside `body class="folio"`.
- `{{navigation}}`, `{{toc}}`, `{{previous}}`, `{{next}}`, `{{languages}}`
  and `{{search}}` insert navigation and controls.
- `{{overview-nav}}` links to the level-two headings in the current language’s overview.
- `{{root}}` and `{{book}}` point to the site and book roots with trailing
  slashes. `{{source}}` requires a configured repository.
- `{{site}}`, `{{title}}`, `{{group}}`, `{{filename}}`, `{{lang}}` and
  `{{version}}` are HTML-escaped values.
- `{{> footer.html}}` expands a partial relative to its containing template.
  `{{if ko KO|EN}}` displays the language code.

### Library reference

Set `library = "../lib"` and add `api.md` to each book. The library directory
contains one folder per package. For example, `lib/std/io.jhp` gets a page
at `api/std/io/` with a copyable `import "@std/io.jhp" *`. Each page lists
direct imports, including aliases and selected names. A `pub` marks a
re-export. Links to other files stay in the reader's language. Choose
**Copy import** beside a declaration to [import only that name](docs/reference.md)
or its enclosing namespace. For several names, use **Choose imports** at
the top of the module page. The copied line uses that module's public
names, including aliases. Paste it into search to find the declarations.

To browse public names, search for a module path with a trailing dot,
such as `std.prelude.`. Keep typing to find a name by prefix. The list
also shows aliases and the modules they come from.

Write `// > ` before each [example line](docs/reference.md#add-an-example)
above a public declaration. **Example** shows the code with its import.
If the playground bundles the module, readers can edit and run it there.

Folio indexes public signatures, preceding `//` comments and names selected
by re-exports. Functions keep `verified`, `pure`, `readonly` and their
[contracts](docs/reference.md#show-a-function-contract).
Folio includes the types in a `pub mutual` block and qualifies
members of public modules, such as `Choice.value`. Set `repository` to link
each declaration to its source line. The reader follows the layout of the
jihoop libraries. Start each declaration on its own line, put the name on
that line and write one-line `const` declarations. A `type` can span several
lines. Use `jihoop check --lib` to check the types.

## Develop

Use `jihoop test --list` to see every case and its location in the [test plan](tests/main.jhp).
Read the setup and expectations with `jihoop test --show starter/links`.
Run `jihoop test starter/links` for just that case or `jihoop test starter` for the group.
Run `jihoop test library/lines` to compare the manual checker's source lines
with the links Folio renders for public modules, their members and mutual types.
Run `jihoop test targets/cross` to compile all four targets and inspect their
executable formats. Use `jihoop test preview` to exercise the local server.

`jihoop test` builds Folio and exercises rendering, links, localization,
error handling, pre-rendered math and live reload. It needs curl
and a recent Node.js. After `jihoop build playground -- ../jihoop` it also executes
the two starter blocks with the real WebAssembly compiler.
Use `jihoop test starter/stdin starter/stdin_limit` to check standard
input, end of file and the UTF-8 byte limit.

To check the theme and math layout in Chromium, install `playwright-core`
under `out/browser` and run
`NODE_PATH="$PWD/out/browser/node_modules" CHROME=/path/to/chrome jihoop test browser/theme browser/sections browser/math`.
With the playground built, add `browser/drafts` to check that the compiler
runs the code you see after going back or reloading.
Use `browser/api_examples` to run a library example with program input.

Folio is distributed under [Apache-2.0](LICENSE). The browser WASI worker
and highlighting code adapt the [jihoop website](https://github.com/jihoop-lang/jihoop/tree/db4ac4ec0adea5b9d5f4e9ebbbbaffca1cb554d4/site).
The bundled Gori fonts include the [SIL Open Font License 1.1](runtime/public/folio/gori/OFL.txt).
