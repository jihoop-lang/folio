# Generate a Jihoop API reference

Set `library = "../lib"` and add `api.md` to each language. Place each package in a separate directory under the library root. A module such as `lib/std/io.jhp` gets a page at `api/std/io/`. Each page lists imports, aliases and selected names. A `pub` marks a re-export.

Folio also indexes `.jihoop` declarations, including implicit parameters,
effect rows, data constructors and public re-exports. A checked source
such as `lib/example/show.jihoop` gets `api/example/show/`. If
`show.jhp` is present too, its URL stays the same and the checked page
moves to `api/example/show.jihoop/`. The copied import always keeps the
extension. Bundle a matching [checked compiler](writing.md#checked-examples)
to run examples on these pages.

Choose **Copy import** next to a declaration to bring in just that name.
For example, `std.path` and `std.text` both export `join`. If you already
import everything from `std.path`, copy the import for `trim` from
`std.text` to avoid binding `join` twice.

```jihoop run
import "@std/path.jhp" *
import "@std/text.jhp" { trim }
println(trim("  hello  "))
```

For a member such as `Choice.value`, the copied statement imports
`Choice`. Keep the full name `Choice.value` when calling it.

To copy several names from a module, click **Choose imports** next to
**All modules**. Filter the list and check the names you want. In the
filter, press Enter to select or deselect the highlighted name. You can
change the filter and turn pages without losing your selections.

For example, open `@std/prelude.jhp` and select `Result`, `Ok` and `is_ok`
in that order. **Copy import** or Ctrl+Enter (Cmd+Enter on Mac) copies
the first line below. It uses the module you opened, even when the
definitions come from another file. If the module renames a declaration,
the copied line uses its public alias.

```jihoop run
import "@std/prelude.jhp" { Result, Ok, is_ok }
let outcome: Result(i64, str) = Ok(42)
println(is_ok(outcome))
```

Paste an import line into search to find its definitions. For example,
`import std.arena { release, arena }` lists `release` and `arena` in that
order, followed by matching examples. For a local alias such as
`trim as clean`, Folio looks up `trim`. A wildcard such as
`import "@std/text.jhp" *` finds the module page.

The page and search index show the statement of a theorem. For example,
`pub theorem same : true == true by refl` appears as
`pub theorem same : true == true`. The same rule applies to proofs in
`def` and `opaque` declarations. For a `def` written with `=`, Folio keeps
the declaration up to the expression body.

## Add an example

Use the same line comments as `jihoop doc`. Place the example right
above the public declaration and start each line with `// > `. Folio
keeps the indentation after that space and adds the import for you.

```jihoop
// Double a number.
// > let n = 21
// > println(double(n))
pub fn double(n: i64) -> i64 { n * 2 }
```

Open **Example** under the signature to read or copy the program.
When the playground's `lib.json` includes this module, you can edit the
code and select **Run** to see `42`. For examples that read from standard
input, expand **Program input** and enter the text before running.

## Make an item searchable

Place a `//` comment directly above a public declaration. Start each declaration on its own line with the name on that line. Keep `const` declarations on one line. Members of public modules use qualified names such as `Choice.value`.

Each public sum constructor has its own link and **Copy import** button.
Search for `std.option.Some` or `std.prelude.Some` to open the same
constructor. You can use it without importing `Option` or `None`.

```jihoop run
import "@std/option.jhp" { Some }
println(Some(42))
```

You can split a `type` declaration across lines before or after `|`.
Open `ReadFailed` from search or select its name below the type to see
`ReadFailed(i64)`. Share that link to show just this signature next to
the constructor. Follow **Constructor of InputError** for the complete type.

```jihoop
pub type InputError = EmptyLine | InvalidInteger
    | LineTooLong | ReadFailed(i64)
```

For a higher inductive type, Folio includes the universe levels,
parameters and constructors. Point and path constructors have their
own search entries, including those in a `pub mutual` block.

```jihoop check
pub hit Maybe.{u}(A: Type.{u}): Type.{u} {
    none: Maybe(A)
    some(x: A): Maybe(A)
}
```

In the Jihoop manual, search for `std.verified.functor_models.some`
to find the constructor above. When calling it, pass the type parameter
`A` of `Maybe` before the value `x`.

```jihoop check
import "@std/verified/functor_models.jhp" { Maybe, some }
def chosen : Maybe(Bool) { some(Bool, true) }
```

Press `/` and search for `std.slice.sum`, `slice.sum` or `std.slice sum` to find `sum` in `lib/std/slice.jhp`. Search for `std.slice` to open the module itself. For a package entry point such as `lib/app/mod.jhp`, use `app.Choice.value`.

Search prefers the spelling you type. Use `std.arena.Arena` for the type
or `std.arena.arena` for the function. If you are unsure of the
capitalization, both still appear for `STD.ARENA.ARENA`.

Search also follows `pub import` between modules in the same manual. For
example, `std.input.read_line` opens the original declaration in
`@std/internal/line.jhp`. Use the full public path when a module renames
a declaration or forwards it through another module.

To see which names a module makes public, type its exact path and a final
dot. Try `std.prelude.`, then type `res` to bring names such as `Result`
and `reserve` to the top. Use Page Down and Page Up for longer lists.
The list includes re-exports. A renamed item shows its public name, the
file where it was declared and its original name. Press Enter to open
that declaration. When a module exports a namespace, append a dot to
its alias to browse the module behind it.

For functions, Folio shows the signature and leaves the implementation out of the page and search index. For example, `pub fn double(n) = n * 2` appears as `pub fn double(n)`. An explicit return type and a default such as `comptime T: type = i64` stay visible. The expression can continue on the next line.

## Show a function contract

Folio keeps `verified`, `pure` and `readonly` on public functions. Readers
can search for the preconditions, postconditions and local definitions in
the contract. For example, this entry includes `ghost before = x` and ends
at `ensures result == before`.

```jihoop
pub verified fn keep(x: i64) -> i64
    ghost before = x
    requires x >= 0
    ensures result == before
= x
```

Inside a `pub verified module`, mark each member you want to publish with
`pub`. A public function named `quote` in `Tickets` appears as `Tickets.quote`.

## Check the source

Folio keeps Unicode declaration names and import aliases in both editions. For example, `pub fn 제곱(n: i64) -> i64 { n * n }` has the link target `#제곱`. You can search for `제곱` in either edition.

Set `repository` to link declarations to source lines. The index reads source text, including types in a `pub mutual` block. Check types separately with `jihoop check --lib`.

## Map staged modules to their sources

A library can stage `algebra/map.jhp` as `lib/math/algebra/map.jhp` for a
playground. Set `library_strip = "lib/math/"` alongside `library = "lib"`
to keep the import path `@math/algebra/map.jhp` while linking to
`algebra/map.jhp` in the repository. Markdown links to the original file
also open the generated API page. Each directory component in the prefix
must end with a slash.
