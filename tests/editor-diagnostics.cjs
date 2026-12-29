const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')

async function run() {
  const browser = await chromium.launch({executablePath: process.env.CHROME || 'chromium'})
  try {
    const page = await browser.newPage({viewport: {width: 320, height: 540}})
    await page.goto(process.env.FOLIO_URL)
    const locations = await page.evaluate(() => {
      const locate = FolioJihoop.errorLocation
      const source = 'println("다🌱", 알수없음)'
      const path = 'examples/modules/groups.jhp'
      const foreign = 'groups.jhp:1:1: error: another file\n'
      const output = foreign + path + ':2:11: error: beyond the file\n' + path + ':1:20: error: unknown name 알수없음'
      const hit = locate(source, output, path)
      return {
        label: output.slice(hit.index, hit.index + hit.label.length),
        position: [hit.line, hit.column],
        token: source.slice(hit.start, hit.end),
        end: locate('a\n다', 'demo.jhp:2:4: error: after token'),
        invalid: [
          locate(source, output),
          locate(source, foreign, path),
          locate('x', 'demo.jhp:1:1: note: another location'),
          locate('🌱', 'demo.jhp:1:3: error: within a character'),
          locate('x', 'demo.jhp:1:3: error: beyond the end'),
          locate('x', 'demo.jhp:2:1: error: no such line')
        ].some(Boolean)
      }
    })
    assert.equal(locations.label, 'examples/modules/groups.jhp:1:20')
    assert.deepEqual(locations.position, [1, 20])
    assert.equal(locations.token, '알수없음')
    assert.equal(locations.end.start, 3)
    assert.equal(locations.end.end, 3)
    assert.equal(locations.invalid, false)

    // A custom editor may highlight the pre itself or a nested code element.
    for (const nested of [false, true]) {
      const result = await page.evaluate(nested => {
        const box = document.createElement('div')
        box.style.cssText = 'position:relative;height:120px;margin:1400px 0'
        const mirror = document.createElement('pre')
        const editor = document.createElement('textarea')
        editor.wrap = 'off'
        for (const node of [mirror, editor]) {
          node.style.cssText = 'position:absolute;inset:0;width:240px;height:120px;margin:0;padding:0;border:none;font:16px/24px monospace;tab-size:4'
        }
        mirror.style.overflow = 'hidden'
        const target = nested ? mirror.appendChild(document.createElement('code')) : mirror
        target.style.font = '16px/24px monospace'
        box.append(mirror, editor)
        document.body.append(box)
        const prefix = '\tprintln("' + '다🌱'.repeat(30) + '", '
        editor.value = '// earlier\n'.repeat(25) + prefix + 'missing1)\n' + '// later\n'.repeat(25)
        FolioJihoop.highlight(editor.value, target)
        const column = new TextEncoder().encode(prefix).length + 1
        const hit = FolioJihoop.errorLocation(editor.value, 'demo.jhp:26:' + column + ': error: unknown name')
        FolioJihoop.revealError(editor, mirror, hit)
        return {
          token: editor.value.slice(editor.selectionStart, editor.selectionEnd),
          focused: document.activeElement === editor,
          aligned: editor.scrollTop === mirror.scrollTop && editor.scrollLeft === mirror.scrollLeft,
          visible: editor.scrollTop > 0 && editor.scrollLeft > 0 && editor.getBoundingClientRect().bottom < innerHeight
        }
      }, nested)
      assert.deepEqual(result, {token: 'missing1', focused: true, aligned: true, visible: true})
    }
  } finally {
    await browser.close()
  }
}
run().catch(error => { console.error(error); process.exitCode = 1 })
