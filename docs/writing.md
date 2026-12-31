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

**Copy code** uses the current text, including your edits. If the browser
blocks clipboard access, Folio selects the full example in a read-only box.
Use Ctrl+C, Cmd+C or your device's Copy command. **Select all** restores
the selection without changing the example.

For $x=6$, the result is $6^2=36$. A plain `jihoop` block displays code. Use `jihoop run` for a complete program or `jihoop check` for a proof. With a compiler bundle, press Ctrl+Enter or Cmd+Enter to run a block. The worker loads the compiler on demand and limits a run to ten seconds and 64 KiB of output.

In a `jihoop check` block with a `by` proof, choose **All goals** to see
the assumptions and target before each tactic. In the starter's Boolean
lesson, put the cursor on `refl` and choose **Goal at cursor** or press
Ctrl+Shift+Enter or Cmd+Shift+Enter. The checker shows two goals because
`cases x` splits the proof into the `true` and `false` branches.

Try the [interactive lesson](https://jihoop-lang.github.io/jihoop/docs/start/). For a static site, set `playground = "off"`. The code remains readable and copyable.

Edit a program or proof, look up a function in search, then go back.
**Draft** means this tab keeps your code across visits and reloads.
Each language has separate drafts. **Reset** restores the published example
and removes its draft. Folio saves neither program input nor output, and
restoring code never runs it.

Drafts use the browser's session storage. If it is unavailable or the code
exceeds 65,536 UTF-16 code units, the editor shows **Unsaved**. Copy the
code before leaving. A changed example starts with its new source.

## Checked examples

Use `--checked` on a Run or Check fence with the WebAssembly compiler and
standard library from the same Jihoop 0.30.0 or later checkout. The editor
uses the file name `demo.jihoop` for this block. A block without the flag
still uses `demo.jhp`. A grammar change discards any draft for the old
grammar. Both forms support `project=NAME`.

~~~~markdown
```jihoop run --checked stdin
def main : IO Unit = do
  name ← readLine
  println ("Hello, " ++ name)
```

```jihoop check --checked
def twice(b : Bool) : (!(!b) ≡ b) = by decide
```
~~~~

Enter `Jihoop` and press Run to see `Hello, Jihoop`. Use **All goals** on
the second block to inspect the goal before `decide`. For a custom editor,
pass `name: 'demo.jihoop'` to the worker and the same filename to
`FolioJihoop.errorLocation`.

## Standard input

Use `jihoop run stdin` to give readers an input box. This example uses
the Jihoop 0.26.0 library. The code and input share a Reset button.

~~~~markdown
```jihoop run stdin
import std.input { read_int }

println(read_int())
```
~~~~

A custom editor can send text to the program when a reader
presses Run. On a page at the site root, load `folio/jihoop.js` and use
the playground bundle from Jihoop 0.26.0. Give the button, text area and output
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

## Correct an error

Try changing the call to `read_int()` above to `read_it()`. Run the program
and select the underlined location at the start of the error message.
You can also focus it with Tab and press Enter. The editor scrolls to the
reported position and selects `read_it`. Type `read_int` and run again.

This also works when checking a proof. The location refers to the current
example, `demo.jhp` or `demo.jihoop`. The compiler counts columns in UTF-8 bytes, so a
column number can differ from the number of characters you see.

## Markdown

Use headings, flat lists, emphasis, links, images, quotes and pipe tables. Start display math on its own line between pairs of dollar signs. Raw HTML is escaped. Put trusted markup in a [layout](layout.md).

To link a picture to a chapter, write
`[![Explore the area of a square](@/plot.svg)](area.md)`. Describe the
link's purpose inside the inner brackets. Folio uses this description
as the image's alternative text, in search results and as the chapter
label in a navigation list.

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
For a Korean chapter or section title, you can also type two or more
initial consonants without spaces. For example, `ㅇㅇㄱㅇㄷ` finds
`언어 가이드`. Add a word or a code fragment to narrow the results.
Browsers with `Intl.Segmenter` keep joined emoji and letters with combining
marks together at both ends of a snippet.

Use the up and down arrows in the search field to select a result, then
press Enter to open it. For more than 50 matches, use the buttons next to
the result count or press Page Down and Page Up to move between pages.

Press Ctrl+Enter or Cmd+Enter to open the selection in a new tab and
keep the list open. If you followed a result in the same tab, go back
and press `/` to resume at that result. Folio keeps the query and
destination in the departing page's browser history entry. The address
you copy stays the same.

Search accepts both `\pi_1` and `π₁` for $\pi_1$. Results and navigation
use a single line of text for each formula. The chapter keeps its full
math layout. A command inside a code span still appears literally.

## Formulas

Use `$x_i^2$` for $x_i^2$ in a sentence. Put braces around a script that
contains more than one character. A pair of `$$` lines starts and ends
a centered formula. For example, the sum of the integers from 1 through
$n$ fits on one line.

```md
$$
\sum_{k=1}^{n} k = \frac{n(n+1)}{2}
$$
```

$$
\sum_{k=1}^{n} k = \frac{n(n+1)}{2}
$$

In an `aligned` block, separate the two columns with `&` and finish each
row except the last with `\\`.

```md
$$
\begin{aligned}
f(x) &= x^2,\\
f(3) &= 9.
\end{aligned}
$$
```

$$
\begin{aligned}
f(x) &= x^2,\\
f(3) &= 9.
\end{aligned}
$$

Folio reads a small TeX dialect during the build. It supports fractions,
roots such as `\sqrt[3]{x}`, subscripts, superscripts, primes, Greek letters,
limits on sums and products, `\left` and `\right` delimiters, `\widehat`,
`\widetilde`, `\overline`, `\overset` and `\xrightarrow`. Use `\text{...}` for words,
`\operatorname{...}` for a function and `\mathrm`, `\mathbf`, `\mathsf`,
`\mathcal`, `\mathfrak` or `\mathbb` for letter styles. Double-struck
letters use capitals, as in `\mathbb{Z}`.

The [symbol list](https://github.com/jihoop-lang/folio/blob/main/src/math/symbols.jhp) defines the available names.
Custom macros, packages and arbitrary TeX environments are unsupported.
An unknown command stops the build at the source line. Use a code span
to show a command literally. The HTML contains MathML and the original
TeX annotation. The example works with JavaScript turned off.

You can write `$|x|$` inside a table cell or `$a*b$` inside emphasis.
Folio treats the bars and the star as part of the formula. On narrow
screens, a long formula scrolls horizontally within the text column.
