# Troubleshooting

## A chapter appears out of order

Put `- [Install](install.md)` under a level-two heading in `docs/README.md`. Unlisted chapters follow in filename order.

## The translated chapter is missing

Set `languages = "en ko"` in `folio.toml`. Pair `docs/install.md` with `docs/ko/install.md` and add `docs/ko/README.md`. Press / to search the current language.

[Build and preview a manual](start.md) · [Reference](https://github.com/jihoop-lang/folio/blob/main/README.md)
