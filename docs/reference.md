# Generate a Jihoop API reference

Set `library = "../lib"` and add `api.md` to each language. Place each package in a separate directory under the library root. A module such as `lib/std/io.jhp` gets a page at `api/std/io/`. Each page lists imports, aliases and selected names. A `pub` marks a re-export.

## Make an item searchable

Place a `//` comment directly above a public declaration. Start each declaration on its own line with the name on that line. Keep `const` declarations on one line. Members of public modules use qualified names such as `Choice.value`.

You can split a `type` declaration across lines before or after `|`.
In this example, searching for `ReadFailed` finds the complete `InputError` type.

```jihoop
pub type InputError = EmptyLine | InvalidInteger
    | LineTooLong | ReadFailed(i64)
```

For functions, Folio shows the signature and leaves the implementation out of the page and search index. For example, `pub fn double(n) = n * 2` appears as `pub fn double(n)`. An explicit return type and a default such as `comptime T: type = i64` stay visible. The expression can continue on the next line.

## Check the source

Set `repository` to link declarations to source lines. The index reads source text, including types in a `pub mutual` block. Check types separately with `jihoop check --lib`.

## Map staged modules to their sources

A library can stage `algebra/map.jhp` as `lib/math/algebra/map.jhp` for a
playground. Set `library_strip = "lib/math/"` alongside `library = "lib"`
to keep the import path `@math/algebra/map.jhp` while linking to
`algebra/map.jhp` in the repository. Markdown links to the original file
also open the generated API page. Each directory component in the prefix
must end with a slash.
