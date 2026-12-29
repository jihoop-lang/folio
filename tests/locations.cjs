const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')

async function run() {
  const browser = await chromium.launch({executablePath: process.env.CHROME || 'chromium'})
  try {
    const page = await browser.newPage({viewport: {width: 320, height: 640}})
    page.setDefaultTimeout(5000)
    const editor = page.locator('.folio-editor textarea')
    const output = page.locator('.folio-output')
    const jump = output.getByRole('button')
    async function execute(state) {
      await page.locator('.folio-go').click()
      await page.locator('.folio-output[data-state="' + state + '"]').waitFor({timeout: 12000})
    }

    // A tab, Korean text and a supplementary character all affect the
    // compiler's byte column differently from the editor's character offset.
    await page.goto(new URL('ko/', process.env.FOLIO_URL).href)
    const prefix = '\tprintln("🌿' + '가'.repeat(60) + '", '
    const source = 'let 정답 = 42\n' + '// line\n'.repeat(33) + prefix + '정닶)'
    await editor.fill(source)
    await editor.evaluate(e => {
      e.setSelectionRange(0, 0)
      e.scrollLeft = e.scrollTop = 0
    })
    await execute('error')
    const location = 'demo.jhp:35:' + (Buffer.byteLength(prefix) + 1)
    assert((await output.textContent()).startsWith(location + ': error: '))
    assert.equal(await jump.count(), 1)
    assert.equal(await jump.textContent(), location)
    assert.equal(await jump.getAttribute('aria-label'), location + ', 35행 오류로 이동')
    const box = await jump.boundingBox()
    assert(box.y >= 0 && box.y + box.height <= 640)
    await jump.press('Enter')
    const start = source.indexOf('정닶')
    assert.deepEqual(await editor.evaluate(e =>
      [e === document.activeElement, e.selectionStart, e.selectionEnd]), [true, start, start + 2])
    assert(await editor.evaluate(e =>
      e.scrollTop > 0 && e.scrollLeft > 0 && e.scrollWidth - e.scrollLeft <= e.clientWidth + 5))
    await page.keyboard.insertText('정답')
    assert(await output.isHidden())
    assert.equal(await jump.count(), 0)
    await execute('success')
    assert.match(await output.textContent(), /42$/)

    // A program can print text resembling a diagnostic even on a nonzero exit.
    await editor.fill('import std.io\nfn main() -> i64 { io.println("demo.jhp:1:1: error: fake"); 1 }')
    await execute('error')
    assert.match(await output.textContent(), /error: fake\nexit 1$/)
    assert.equal(await jump.count(), 0)

    await page.goto(new URL('boolean/', process.env.FOLIO_URL).href)
    const proof = (await editor.inputValue()).replace('    refl\n', '')
    await editor.fill(proof)
    await execute('error')
    assert.equal(await jump.getAttribute('aria-label'), 'demo.jhp:4:1, Go to error on line 4')
    await jump.click()
    assert.equal(await editor.evaluate(e => e.selectionStart), proof.indexOf('}'))
    await page.keyboard.insertText('    refl\n')
    await execute('success')
    assert.match(await output.textContent(), /Type check passed/)
    assert.equal(await jump.count(), 0)
  } finally {
    await browser.close()
  }
}
run().catch(e => { console.error(e); process.exitCode = 1 })
