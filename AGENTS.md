# Working on Folio

Read the [README](README.md), check `git status` and preserve local edits.

- Resolve links in the reader's language and relative to the book's output
  path. Keep Markdown text escaped and reserve HTML for trusted layouts.
- Ship [runtime/](runtime/) beside `out/` or `bin/`. Bind previews to loopback
  and keep the last successful revision visible if a rebuild fails.

For navigation changes, run `jihoop test --offline starter/links book/language`.
Select related cases with `jihoop test --list`.
Leave full suites to CI. Push only when authorized. Monitor CI only on request.

Use the relevant section of [AGENTS-full.md](AGENTS-full.md) for
[books and links](AGENTS-full.md#books-and-links),
[runtime and checks](AGENTS-full.md#runtime-and-checks),
[shared tools](AGENTS-full.md#shared-tools)
or [tests and CI](AGENTS-full.md#tests-and-ci).
