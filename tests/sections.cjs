const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')

async function run() {
  const browser = await chromium.launch({executablePath: process.env.CHROME || 'chromium'})
  try {
    const page = await browser.newPage({viewport: {width: 390, height: 820}})
    page.setDefaultTimeout(5000)
    const selected = page.getByRole('tab', {selected: true})
    const heading = page.getByRole('tabpanel').locator('h4')
    await page.goto(new URL('#example-0', process.env.FOLIO_URL).href)
    assert.equal(await selected.textContent(), 'Maps π₁')
    assert.equal(await heading.getAttribute('id'), 'example-0')
    const ids = await page.locator('[id]').evaluateAll(nodes => nodes.map(node => node.id))
    assert.equal(new Set(ids).size, ids.length)
    await page.locator('a.folio-locale').click()
    await page.waitForURL(url => decodeURIComponent(url.hash) === '#자세히')
    assert.equal(await selected.textContent(), '사상 π₁')
    assert.equal(await heading.getAttribute('id'), '자세히')
    await page.getByRole('tab').first().click()
    assert.equal(await heading.getAttribute('id'), '사이트-탐색')
    await page.keyboard.press('/')
    await page.getByRole('searchbox').fill('자세히')
    await page.locator('.folio-results a').first().click()
    await page.waitForSelector('#자세히:visible')
    assert.equal(await selected.textContent(), '사상 π₁')
    const bounds = await heading.boundingBox()
    assert(bounds.y >= 0 && bounds.y + bounds.height <= 820)
  } finally {
    await browser.close()
  }
}
run().catch(e => { console.error(e); process.exitCode = 1 })
