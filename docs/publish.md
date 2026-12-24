# Preview and publish a manual

## Watch your changes

Start with [a new book](start.md). Run `folio dev notes/folio.toml` from its parent. The local server listens on loopback and reloads after a successful build. Linux uses inotify. macOS and Windows check file metadata every 250 ms. Stop with Ctrl+C.

To change the port, run `FOLIO_PORT=4180 folio dev notes/folio.toml` in a POSIX shell. In PowerShell, set `$env:FOLIO_PORT = "4180"` before starting Folio.

## Check a clean output directory

```sh
folio build notes/folio.toml --out preview
folio serve preview
```

Use an unused output directory. The CLI resolves `--out` from the working directory. A build replaces generated paths and leaves other files in place. Open the printed URL, follow a chapter link and search for a heading. The static server serves the existing files without rebuilding.

## Publish the contents

Upload the contents of `preview/` including fonts and search indexes. Relative links work at a project subdirectory. To pre-render math from the Folio checkout, run `node runtime/typeset.cjs preview` before uploading. Otherwise pages with math load their bundled KaTeX locally.
