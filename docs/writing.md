# Write a chapter

Start each Markdown file with one title. Save this example as `docs/area.md` next to the starter's `README.md`.

````md
# Area

## A square

A square with side $x$ has area $x^2$.

```jihoop run
import std.io
fn main() { io.print_int(6 * 6) }
```
````

## Add a navigation link

Under `## Lessons` in `docs/README.md`, add `- [Area](area.md)`. This also sets the reading order. Unlisted files follow in filename order. Link to a section with `[Square](area.md#a-square)`. Files under `public` can use paths such as `@/plot.svg` from any chapter.

You can use inline code and emphasis in headings and chapter labels.
For example, the heading below shows `for` as code in the chapter.
Its entry in the outline and search results reads “Using for”.
Existing links to `#using-for` continue to work.

```md
## Using `for`
```

## Read or run

For $x=6$, the result is $6^2=36$. A plain `jihoop` block displays code. Use `jihoop run` for a complete program or `jihoop check` for a proof. With a compiler bundle, press Ctrl+Enter or Cmd+Enter to run a block. The worker loads the compiler on demand and limits a run to ten seconds and 64 KiB of output.

Try the [interactive lesson](https://jihoop-lang.github.io/jihoop/docs/start/). For a static site, set `playground = "off"`. The code remains readable and copyable.

## Standard input

Use `jihoop run stdin` to give readers an input box. This example needs
the Jihoop 0.19.0 library or later. The code and input share a Reset button.

~~~~markdown
```jihoop run stdin
import std.input { read_int }

println(read_int())
```
~~~~

Folio 0.4.2 lets a custom editor send text to the program when a reader
presses Run. On a page at the site root, load `folio/jihoop.js` and use
the playground bundle from Jihoop 0.19.0 or later. Give the button, text area and output
element the IDs `run`, `input` and `output`.

```js
const runner = FolioJihoop.runner('worker.js')
const source = 'import std.input { read_int }\nprintln(read_int())'
document.querySelector('#run').onclick = () => {
  const stdin = document.querySelector('#input').value
  runner.start({mode: 'run', source, stdin}, result => {
    const output = document.querySelector('#output')
    output.textContent = result.output ?? (result.timeout ? 'Timed out' : 'Stopped')
  })
}
```

Enter `42` and press Run to see `Ok(42)`. Clear the text area and run
again to see `Err(EndOfInput)`. Ordinary `jihoop run` blocks omit `stdin`,
which also gives immediate end of file.

Each run accepts a string of up to 65,536 UTF-8 bytes. The worker rejects
larger inputs before loading the compiler. The program reads the supplied
bytes from standard input, including NUL and line breaks. The worker adds
no newline and saves no input between runs. The compiler never receives the
text and `mode: 'check'` ignores it. The 64 KiB output limit is separate.

## Markdown

Use headings, flat lists, emphasis, links, images, quotes and pipe tables. Start display math on its own line between pairs of dollar signs. Raw HTML is escaped. Put trusted markup in a [layout](layout.md).

Open and close inline code with the same number of backticks. Use two
around a Jihoop raw string. The pipe in this example stays inside its
cell. A closing bracket in `items[i]` also stays inside the code when
you use it in a link label.

```md
| Example | Output |
| --- | --- |
| ``println(`a|b`)`` | `a|b` |
```

For a whole code block, use at least three backticks or tildes. Close
the block with the same character repeated at least as many times.

Press `/` or Ctrl+K and search for `6 * 6` to find the square example.
Search results keep operators and pointer types such as `*u8` intact in
both inline code and code blocks. You can search for link labels and
image descriptions. Link destinations and decorative images are omitted.
Korean text matches whether you type a syllable or its component jamo.
Browsers with `Intl.Segmenter` keep joined emoji and letters with combining
marks together at both ends of a snippet.
