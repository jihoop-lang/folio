# Folio

Turn Markdown into a searchable site with bilingual guides and interactive Jihoop examples.

- [Write a book](start.md)
- [Examples](#examples)

## Guides

- [Write a chapter](writing.md) ![](@/jihoop/typewriter.svg) Order the sidebar, link sections and put code and math in a lesson.
- [Design a site](layout.md) ![](@/jihoop/board.svg) Choose a theme, translate the navigation and customize HTML templates.
- [Preview and publish](publish.md) ![](@/jihoop/computer.svg) Watch edits locally, check a build and serve it from a project subdirectory.

## Examples

Start with a blank directory. These are the commands and files behind a two-page book.

### Create a book

```sh
folio init notes
cd notes
folio dev
```

Open the URL printed by the preview server. [Get started →](start.md)

### Add a chapter

```md
# Field notes

## Lessons

- [Boolean logic](boolean.md)
```

Put this list in `docs/README.md` to link the starter lesson. [Write a chapter →](writing.md)

### Configure the book

```toml
title = "Field notes"
languages = "en ko"
output = "dist"
playground = "off"
```

Add `docs/ko/README.md` before enabling Korean. [Design a site →](layout.md)

## Resources

- [API reference](reference.md) Turn public Jihoop declarations into a searchable reference.
- [Troubleshooting](troubleshooting.md) Repair chapter order and missing translations.
- [Jihoop](https://jihoop-lang.github.io/jihoop/docs/) Build Folio and inspect its tests.
- [GitHub ↗](https://github.com/jihoop-lang/folio) Browse the Folio source, examples and test plan.
