"""Integration tests run the compiled Linux binary in a disposable project."""
from contextlib import contextmanager
import hashlib
import json
import os
from pathlib import Path
import subprocess
import tempfile
import time
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
FOLIO = ROOT / "out/folio"
RUNTIME = ROOT / "runtime"


def cli(*args, cwd=ROOT, status=0, error=None):
    proc = subprocess.run([FOLIO, *args], cwd=cwd, capture_output=True, text=True, timeout=15)
    assert proc.returncode == status, (args, proc)
    if error:
        assert error in proc.stderr, proc.stderr
    return proc.stdout


def assets(dist):
    return {p.relative_to(dist): hashlib.sha256(p.read_bytes()).digest()
            for p in dist.rglob("*") if p.is_file()}


def starter(project):
    version = cli("--version").strip()
    assert version == "folio 0.1.0"
    assert 'version "0.1.0"' in (ROOT / "jihoop.jihoop").read_text()
    cli("init", project)
    cli("init", project, status=1, error="unused")
    assert "Built 2 pages" in cli("build", cwd=project)
    dist = project / "dist"
    page = (dist / "index.html").read_text()
    lesson = (dist / "boolean/index.html").read_text()
    assert 'href="./boolean/"' in page and 'href="../#compute-a-square"' in lesson
    assert 'data-display="true"' in lesson and 'src="../folio/katex/katex.min.js"' in lesson
    assert 'data-display="false">6^2+6' in page
    assert (dist / "folio/katex/fonts/KaTeX_Main-Regular.woff2").is_file()
    assert "twice" in next(e["text"] for e in json.loads((dist / "search.json").read_text())
                           if e["heading"] == "Double negation")
    files = assets(dist)
    cli("build", project / "folio.toml", "--runtime", RUNTIME)
    assert files == assets(dist)
    if (ROOT / "out/playground").is_dir():
        assert 'data-mode="run"' in page and 'data-mode="check"' in lesson
        subprocess.run(["node", "tests/worker.mjs", dist], check=True, timeout=30)
    else:
        assert "data-mode" not in page and not (dist / "jihoop.wasm").exists()
    typeset = ["node", RUNTIME / "typeset.cjs", dist]
    subprocess.run(typeset, check=True)
    html = (dist / "boolean/index.html").read_text()
    assert "katex.min.js" not in html and html.count('class="katex"') == 2 and "<math " in html
    files = assets(dist)
    subprocess.run(typeset, check=True)
    assert files == assets(dist)


def book(project):
    docs = project / "docs"
    output = project / "web"
    config = project / "folio.toml"
    config.write_text('''# Two languages and a landing page
title = "A & B"
languages = "en ko"
prefix = "book"
layout = "layout.html"
home = "home.html"
playground = "off"
public = "images"
library = "lib"
repository = "https://example.org/blob/main/"
''')
    with (project / "layout.html").open("a") as layout:
        layout.write("{{> links.html}}")
    (project / "links.html").write_text('{{if ko 원문|Source}} {{source}} v{{version}}')
    (project / "home.html").write_text('<a href="{{book}}">{{site}}</a>')
    (project / "images").mkdir()
    (project / "images/plot.png").write_bytes(b"test\0bytes")
    (project / "images/.ignored").write_text("ignore")
    core = project / "lib/core"
    (core / "util").mkdir(parents=True)
    (core / "bool.jhp").write_text("""// A Boolean.
pub def keep.{u}[T: Type.{u}](x: T) -> T { x }
""")
    (core / "util/item.jhp").write_text("""import "../bool.jhp" { keep }
// A proof.
pub theorem yes :
    Path(Bool, true, true) by { refl }
""")
    (core / "mod.jhp").write_text('''// The public interface.
pub import "util/item.jhp" as item
pub import "./bool.jhp" {
    keep as identity,
}
''')
    (docs / "api.md").write_text("# Modules\n")
    (docs / "ko").mkdir()
    (docs / "ko/README.md").write_text("# 시작\n\n- [첫 장](첫장.md)\n")
    (docs / "ko/첫장.md").write_text("# 첫 장\n\n## 이름 둘\n\n한국어\n")
    (docs / "ko/api.md").write_text("# 모듈\n")
    (docs / "tables.md").write_text(r"""# Content

See [the book](README.md#lessons) and [source](../lib/core/util/item.jhp).
![A & B](@/plot.png) **bold** *italic* `$inline$` and \$5.

## Heading
## Heading

| Name | Test |
| :---: | ---: |
| `a | b` | a \| b |

| Pair | Sum |
| --- | --- |
| 1, 2 | 3 |

> <unsafe> & stuff

1. One
2. Two

- Example
  spread over lines.

$$x < y$$

~~~jihoop run
fn main() { }
~~~

~~~diagram flow
input --> <value> & name
~~~

````text
- [not navigation](missing.md)
```
$plain$
````
""".replace("\n", "\r\n"), encoding="utf-8-sig")
    with (docs / "README.md").open("a") as index:
        index.write("\n```text\n- [fake](no.md)\n```\n")
    cli("build", config, "--release", "7.3", "--out", output)
    assert (output / "index.html").read_text() == '<a href="book/">A &amp; B</a>'
    assert (output / "plot.png").read_bytes() == b"test\0bytes"
    assert not (output / ".ignored").exists() and not (output / "lib.json").exists()
    root = output / "book"
    en = (root / "index.html").read_text()
    assert 'hreflang="ko" href="../book/ko/"' in en and "data-mode" not in en
    ko = (root / "ko/첫장/index.html").read_text()
    assert 'hreflang="en"' not in ko and 'id="이름-둘"' in ko
    assert '원문 https://example.org/blob/main/docs/ko/첫장.md v7.3' in ko
    table = (root / "tables/index.html").read_text()
    for value in ['id="content-1"', 'id="heading-1"', 'href="../#lessons"', 'href="../api/core/util/item/"',
                  'src="../../plot.png" alt="A &amp; B"', 'class="center"', 'class="right"',
                  '<strong>bold</strong>', '<em>italic</em>', '<code>$inline$</code> and $5',
                  '<code>a | b</code>', '>a | b</td>', '<blockquote><p>&lt;unsafe&gt; &amp; stuff',
                  '<ol>', '<li>Example spread over lines.</li>', 'data-display="true">x &lt; y',
                  '```\n$plain$', 'Source https://example.org/blob/main/docs/tables.md v7.3']:
        assert value in table, value
    # A language tag with extra info still produces an ordinary, escaped code block.
    assert '<code class="language-diagram">input --&gt; &lt;value&gt; &amp; name\n</code>' in table
    assert table.count('class="folio-math"') == 1 and "data-mode" not in table
    assert 'aria-label="Heading · Table 1"' in table
    assert 'aria-label="Heading · Table 2"' in table
    api = (root / "ko/api/core/util/item/index.html").read_text()
    assert 'href="../../../../api/core/bool/"' in api and '@core/util/item.jhp' in api
    assert 'href="https://example.org/blob/main/lib/core/util/item.jhp#L3"' in api
    assert 'A proof.' in api and 'Path(Bool, true, true)</code>' in api
    assert "{ refl }" not in api and "id=\"yes\"" in api
    assert 'keep.{u}[T: Type.{u}](x: T) -&gt; T</code>' in (root / "api/core/bool/index.html").read_text()
    assert 'import &quot;@core/util/item.jhp&quot; *' in api
    assert '<details class="folio-imports">' in api and '<code>{ keep }</code>' in api
    interface = (root / "api/core/mod/index.html").read_text()
    assert '<details class="folio-imports" open>' in interface and 'The public interface.' in interface
    assert interface.count('<code>pub</code>') == 2
    assert '<code>as item</code>' in interface and '<code>{ keep as identity, }</code>' in interface
    assert 'data-sections="coreutilitemjhp yes"' in api
    records = json.loads((root / "search.json").read_text())
    assert any(r["url"].startswith("tables/#") and "input --> <value> & name" in r["text"] for r in records)
    assert any(r["page"] == "@core/mod.jhp" and "keep as identity" in r["text"] for r in records)
    assert any(r["url"] == "api/core/util/item/#yes" and "A proof." in r["text"] for r in records)


def library(project):
    docs = project / "docs"
    docs.mkdir(parents=True)
    (docs / "README.md").write_text("# Library\n")
    (docs / "api.md").write_text("# API\n")
    (project / "folio.toml").write_text(
        'library = "lib"\nrepository = "https://example.org/main/"\nplayground = "off"\n')
    lib = project / "lib"
    (lib / "base/data").mkdir(parents=True)
    (lib / "base/data/bit.jhp").write_text("pub def bit : Bool { true }\n")
    (lib / "base/mod.jhp").write_text('pub import "data/bit.jhp" *\n')
    (lib / "base/id.jhp").write_text("pub def id(x: Bool) -> Bool { x }\n")
    (lib / "app").mkdir()
    source = '''import base as root
import "@base" as other
import "@base/id.jhp" { id as privateAlias }
pub import base {
    data.bit as bits, // the comma separates paths
    id { id as keep }
}
import base.data.bit
import external.io
// Shared context.
pub module Choice.{u}[A: Type.{u}](
    x: A) {
    def secret : A { x }
    // A public member.
    pub def value : A { secret }
}
pub module On = Choice(true)
pub module Nested {
    module Private {
        pub const privateConstant = 1
    }
    pub module More {
        pub struct Box { value: i64 }
        pub type Tag = First | Last
    }
}
/* outer /* inner */
pub fn commented() {}
*/
fn helper() -> *u8 {
    return `{
pub fn literal() {}
`
}
pub mutual {
    hit Tree { leaf: Tree }
    hit Forest { bare: Forest }
}
mutual {
    hit Unlisted { skip: Unlisted }
}
pub fn final() -> i64 { 42 }
pub def selectValue(A: Type, B: Type, x: A, y: B, b: Bool) -> if b { A } else { B } {
    if b { x } else { y }
}
pub import "extra.jhp" { foo as lateName }
'''
    (lib / "app/extra.jhp").write_text("pub const foo = 3\n")
    (lib / "app/mod.jhp").write_text(source)
    cli("build", cwd=project)
    dist = project / "dist"
    api = (dist / "api/app/mod/index.html").read_text()
    for file in ("base/mod", "base/id", "base/data/bit"):
        assert api.count(f'href="../../../api/{file}/"') == 2, file
    assert '<code>as bits</code>' in api and '<code>{ id as keep }</code>' in api
    assert '<code>@external/<wbr>io.jhp</code>' in api
    assert 'pub module Choice.{u}[A: Type.{u}](\n    x: A)</code>' in api
    assert 'pub module On = Choice(true)</code>' in api
    assert 'if b { A } else { B }</code>' in api and 'if b { x }' not in api
    assert 'leaf: Tree' in api and 'bare: Forest' in api
    line = source.splitlines().index("    pub def value : A { secret }") + 1
    assert f'lib/app/mod.jhp#L{line}"' in api
    records = [e for e in json.loads((dist / "search.json").read_text()) if e["page"] == "@app/mod.jhp"]
    assert [e["heading"] for e in records] == [
        "@app/mod.jhp", "Choice", "Choice.value", "On", "Nested", "Nested.More",
        "Nested.More.Box", "Nested.More.Tag", "Tree", "Forest", "final", "selectValue"]
    assert "lateName" in records[0]["text"] and "lateName" not in records[-1]["text"]
    assert "as bits" in records[0]["text"] and "privateAlias" not in records[0]["text"]
    assert "A public member." in records[2]["text"]
    for private in ("secret", "privateConstant", "commented", "literal", "helper", "Unlisted"):
        assert private not in api and private not in str(records), private


def rejections(project):
    config = project / "folio.toml"
    settings = config.read_text()
    for extra, error in [('nonesuch = "v"', "unknown setting"), ('title = "title"', "duplicate setting"),
                         ('output = 2', "expected a quoted string"), ('output = "."', "overlaps input"),
                         ('output = "images/generated"', "overlaps input")]:
        config.write_text(settings + extra + "\n")
        cli("build", config, status=1, error=error)
    config.write_text(settings)
    cli("build", config, "--unknown", "option", status=2, error="Usage")
    bad = project / "docs/tables.md"
    for body, error in [
            ("title\n", "start a page"), ("# Title\n# second", "one # Title"),
            ("# Title\n```jihoop exec\n```", "run or jihoop check"),
            ("# Title\n~~~js", "unclosed code fence"), ("# Title\n$$\nxyz", "unclosed display math"),
            ("# Title\n| a | b |\n| --- | --- |\n| c |", "table columns"),
            ("# Title\n[unknown](bad.md)", "unknown page"),
            ("# Title\n[link](JavaScript:alert(1))", "unsupported link"),
            ("# Title\n![image](data:text/html,html)", "unsupported link"),
            ("# Title\0", "unexpected zero byte")]:
        bad.write_text(body)
        cli("build", config, status=1, error=error)
    bad.unlink()
    (project / "links.html").write_text("{{missing}}")
    cli("build", config, status=1, error="unknown template slot")
    (project / "links.html").write_text("{{> links.html}}")
    cli("build", config, status=1, error="too many nested partials")


@contextmanager
def preview(project):
    proc = subprocess.Popen([FOLIO, "dev"], cwd=project, stdout=subprocess.PIPE, text=True,
                            env={**os.environ, "FOLIO_PORT": "0"})
    try:
        for line in proc.stdout:
            if line.startswith("Preview at "):
                yield line.split()[-1]
                return
        raise AssertionError("preview server did not start")
    finally:
        proc.terminate()
        proc.wait(timeout=5)


def watch(project):
    cli("init", project)
    with preview(project) as base:
        def get(path):
            with urlopen(base + path, timeout=3) as response:
                return response.read()
        assert b"/__folio_revision" in get("")
        assert b"/__folio_revision" not in (project / "dist/index.html").read_bytes()
        before = get("__folio_revision")
        (project / "docs/boolean.md").write_text("# New lesson\n")
        for _ in range(50):
            time.sleep(0.1)
            if get("__folio_revision") != before:
                break
        assert b"New lesson" in get("boolean/")
        assert b"New lesson" in get("search.json")


if __name__ == "__main__":
    with tempfile.TemporaryDirectory(dir=ROOT / "out") as directory:
        base = Path(directory)
        project = base / "field notes"
        starter(project)
        book(project)
        library(base / "library")
        rejections(project)
        watch(base / "preview")
    print("Starter, Markdown, math, localized navigation, search, API, errors and live reload passed")
