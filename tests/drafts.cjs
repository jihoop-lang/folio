const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')

async function run() {
  const browser = await chromium.launch({executablePath: process.env.CHROME || 'chromium'})
  try {
    const page = await browser.newPage({viewport: {width: 320, height: 670}})
    page.setDefaultTimeout(5000)
    const program = page.locator('[data-mode="run"]')
    const proof = page.locator('[data-mode="check"]')
    const source = program.locator('.folio-editor textarea')
    const stdin = program.locator('.folio-stdin textarea')
    const check = proof.locator('.folio-editor textarea')
    const reset = program.locator('.folio-reset')
    const status = program.locator('.folio-bar>span')
    let runs = 0
    page.on('worker', () => runs++)
    await page.goto(process.env.FOLIO_URL)
    const original = await source.inputValue()
    const theorem = await check.inputValue()
    const edit = '// sample\nprintln("수정한 코드")'
    await source.fill(edit)
    await stdin.fill('private test input')
    await check.fill('// proof\n' + theorem)
    await page.locator('a.folio-locale').click()
    assert.equal(await source.inputValue(), original)
    assert.equal(await check.inputValue(), theorem)
    await source.fill('println(3)')
    await page.goBack()

    for (const navigation of ['back', 'reload']) {
      if (navigation === 'reload') await page.reload()
      assert.equal(await source.inputValue(), edit)
      assert.equal(await program.locator('pre code').textContent(), edit + '\n')
      assert.equal(await program.locator('.folio-lines').textContent(), '1\n2')
      assert.equal(await check.inputValue(), '// proof\n' + theorem)
      assert(await reset.isEnabled())
      assert.equal(await stdin.inputValue(), '')
      assert(!await page.evaluate(() => JSON.stringify(sessionStorage).includes('private test input')))
      assert.equal(runs, 0)
    }

    // A composing editor can still contain unfinished text.
    await source.dispatchEvent('keydown', {key: 'Enter', ctrlKey: true, isComposing: true})
    assert(await program.locator('.folio-output').isHidden())
    await source.press('Control+Enter')
    const success = '.folio-output[data-state="success"]'
    await program.locator(success).waitFor({timeout: 12000})
    assert.equal(await program.locator(success).textContent(), '수정한 코드')
    await check.press('Control+Enter')
    await proof.locator(success).waitFor({timeout: 12000})
    assert.equal(runs, 2)

    await reset.click()
    await page.reload()
    assert.equal(await source.inputValue(), original)
    assert(await reset.isDisabled())
    assert.equal(await check.inputValue(), '// proof\n' + theorem)
    assert(await proof.locator('.folio-output').isHidden())
    await page.locator('a.folio-locale').click()
    assert.equal(await source.inputValue(), 'println(3)')
    assert.equal(await status.textContent(), '임시 저장')

    // Empty edits are distinct from resetting. A new edition of the
    // example must never run an earlier draft in its place.
    await source.fill('')
    await page.reload()
    assert.equal(await source.inputValue(), '')
    await page.route(page.url(), async route => {
      const response = await route.fetch()
      await route.fulfill({response, body: (await response.text()).replace('println(6 * 7)', 'println(9)')})
    })
    await page.reload()
    assert.equal(await source.inputValue(), 'println(9)')
    assert(await reset.isDisabled())

    await source.fill('a'.repeat(65536))
    assert.equal(await status.textContent(), '임시 저장')
    await source.press('End')
    await source.press('b')
    assert.equal(await status.textContent(), '미저장')
    await page.reload()
    assert.equal(await source.inputValue(), 'println(9)')

    // A failed save must not bring back the last successful draft.
    await source.fill('println(1)')
    await page.evaluate(() => {
      Storage.prototype.setItem = () => { throw new DOMException('Full', 'QuotaExceededError') }
    })
    await source.fill('println(2)')
    assert.equal(await status.textContent(), '미저장')
    assert.equal(await program.locator('pre code').textContent(), 'println(2)\n')
    await page.reload()
    assert.equal(await source.inputValue(), 'println(9)')
    assert.equal(runs, 2)
  } finally {
    await browser.close()
  }
}
run().catch(e => { console.error(e); process.exitCode = 1 })
