# Generate a Jihoop API reference

Set `library = "../lib"` and add `api.md` to each language. Place each package in a separate directory under the library root. A module such as `lib/std/io.jhp` gets a page at `api/std/io/`. Each page lists imports, aliases and selected names. A `pub` marks a re-export.

## Make an item searchable

Place a `//` comment directly above a public declaration. Start each declaration on its own line with the name on that line. Keep `const` and `type` declarations on one line. Members of public modules use qualified names such as `Choice.value`.

## Check the source

Set `repository` to link declarations to source lines. The index reads source text, including types in a `pub mutual` block. Check types separately with `jihoop check --lib`.
