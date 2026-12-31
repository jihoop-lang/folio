const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')

async function run() {
  const browser = await chromium.launch({executablePath: process.env.CHROME || 'chromium'})
  try {
    const page = await browser.newPage({viewport: {width: 380, height: 720}})
    page.setDefaultTimeout(12000)
    await page.goto(process.env.FOLIO_URL)
    const program = page.locator('[data-checked][data-mode="run"]')
    const proof = page.locator('[data-checked][data-mode="check"]')
    const systems = page.locator('[data-mode="run"]:not([data-checked])')
    const source = program.locator('.folio-editor textarea')
    const original = await source.inputValue()
    assert.equal(await program.locator('.folio-bar>span').textContent(), 'demo.jihoop')
    assert.equal(page.workers().length, 0)
    async function result(block, state = 'success') {
      return block.locator('.folio-output[data-state="' + state + '"]').textContent()
    }
    await program.locator('.folio-stdin textarea').fill('Jihoop')
    await source.press('Control+Enter')
    assert.equal(await result(program), '안녕, Jihoop')
    await proof.getByRole('button', {name: 'All goals'}).click()
    assert.match(await result(proof), /demo\.jihoop:1:\d+ goal in twice before decide/)
    await proof.locator('.folio-go').click()
    assert.equal(await result(proof), '✓ Type check passed.')
    await systems.locator('.folio-go').click()
    assert.equal(await result(systems), '42')
    const bad = original.replace('++ name', '++ missing')
    await source.fill(bad)
    await source.press('Control+Enter')
    assert.match(await result(program, 'error'), /^demo\.jihoop:3:\d+: error: /)
    await program.locator('.folio-location').click()
    assert.equal(await source.evaluate(e => e.value.slice(e.selectionStart, e.selectionEnd)), 'missing')
    await page.reload()
    assert.equal(await source.inputValue(), bad)
    assert.equal(await program.locator('.folio-stdin textarea').inputValue(), '')
    await page.route(page.url(), async route => {
      const response = await route.fetch()
      await route.fulfill({response, body: (await response.text()).replace(' data-checked data-stdin', ' data-stdin')})
    })
    await page.reload()
    assert.equal(await page.locator('[data-stdin] .folio-editor textarea').inputValue(), original)
  } finally {
    await browser.close()
  }
}
run().catch(e => { console.error(e); process.exitCode = 1 })
