# Build and preview a manual

Folio 0.4.0 runs on Linux x86-64 and AArch64, macOS on Apple Silicon and
Windows x64. With Git and [Jihoop 0.20.0 or later](https://jihoop-lang.github.io/jihoop/#install),
run these commands where
`notes` does not exist. To install manually, unpack a
[release](https://github.com/jihoop-lang/folio/releases), keep `runtime/` next
to `bin/`, add `bin/` to `PATH` and start at `folio init notes`.

```sh
jihoop install folio
folio init notes
folio dev notes/folio.toml
```

Windows also accepts `folio dev notes\folio.toml` on the command line.
Use forward slashes inside `folio.toml`, for example `output = "out/site"`.

Open [the preview](http://127.0.0.1:4173/). Change the first heading in `notes/docs/README.md` and save. Check the reloaded page, then stop with Ctrl+C. Run `folio build notes/folio.toml` and publish the contents of `notes/dist/`.

[Troubleshooting](troubleshooting.md)
