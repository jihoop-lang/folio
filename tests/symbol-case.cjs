const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')

async function run() {
  const browser = await chromium.launch({executablePath: process.env.CHROME || 'chromium'})
  try {
    const page = await browser.newPage({viewport: {width: 320, height: 680}})
    page.setDefaultTimeout(5000)
    for (const folder of ['./', 'ko/']) {
      const root = new URL(folder, process.env.FOLIO_URL)
      await page.goto(root.href)
      await page.keyboard.press('/')
      const input = page.getByRole('searchbox')
      const selected = page.locator('.folio-results a.selected')
      for (const [query, path] of [
        ['example.memory.Arena', 'memory/#arena'],
        ['example.memory.arena', 'memory/#arena-1'],
        ['memory.buffer', 'memory/#buffer-1'],
        ['memory.Buffer', 'memory/#buffer'],
        ['arena', 'memory/#arena-1'],
        ['Arena', 'memory/#arena'],
        ['example.names.place', 'memory/#arena-1'],
        ['example.names.Place', 'names/#place'],
        ['example.api.Make', 'memory/#buffer-1'],
        ['example.api.make', 'memory/#buffer'],
        ['example.api.Memory arena', 'memory/#arena-1'],
        ['example.api.Memory Arena', 'memory/#arena']
      ]) {
        await input.fill(query)
        assert.equal(await selected.getAttribute('href'), './api/example/' + path, query)
      }
      await input.fill('EXAMPLE.MEMORY.ARENA')
      const names = await page.locator('.folio-results strong').allTextContents()
      assert(names.includes('Arena') && names.includes('arena'))
      await input.fill('example.memory.arena')
      await input.press('Enter')
      await page.waitForURL(new URL('api/example/memory/#arena-1', root).href)
      assert.equal(await page.locator('h2:target').getAttribute('data-import'), 'import "@example/memory.jhp" { arena }')
      await page.goBack()
      await page.keyboard.press('/')
      assert.equal(await selected.getAttribute('href'), './api/example/memory/#arena-1')
      await input.fill('example.memory.Arena')
      assert.equal(await selected.getAttribute('href'), './api/example/memory/#arena')
    }
  } finally {
    await browser.close()
  }
}

run().catch(error => { console.error(error); process.exitCode = 1 })
