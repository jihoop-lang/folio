# Build and preview a manual

With jpm on Linux, run the following in a directory where `notes` does not exist.

```sh
jpm install folio
folio init notes
folio dev notes/folio.toml
```

Open [the preview](http://127.0.0.1:4173/). Change the first heading in `notes/docs/README.md` and save. Check the reloaded page, then stop with Ctrl+C. Run `folio build notes/folio.toml` and publish the contents of `notes/dist/`.

[Troubleshooting](troubleshooting.md)
