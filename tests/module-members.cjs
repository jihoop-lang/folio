const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')

async function run() {
  const browser = await chromium.launch({executablePath: process.env.CHROME || 'chromium'})
  try {
    const page = await browser.newPage({viewport: {width: 320, height: 680}})
    page.setDefaultTimeout(5000)
    for (const folder of ['book/', 'book/ko/']) {
      const root = new URL(folder, process.env.FOLIO_URL)
      await page.goto(root.href)
      await page.keyboard.press('/')
      const box = page.getByRole('searchbox')
      const links = page.locator('.folio-results a')
      const selected = page.locator('.folio-results .selected strong')
      await box.fill('core')
      await selected.waitFor()
      async function names(query, expected) {
        await box.fill(query)
        assert.deepEqual((await links.locator('strong').allTextContents()).sort(), expected.sort(), query)
      }
      await names('core.one.', ['first', 'second'])
      await names('core.names.core.', ['Choice', 'identity', 'item'])
      await names('core.facade.sample.', ['yes'])
      await names('core.selected.', ['same', 'preserve', 'Flag', 'On', 'Off'])
      for (const [prefix, name, path] of [
        ['core.facade.id', 'identity', 'bool/#keep'],
        ['core.facade.identity', 'keep', 'bool/#keep'],
        ['core.facade.유'.normalize('NFD'), '유지', 'bool/#keep'],
        ['core.facade.유지'.normalize('NFD'), 'keep', 'bool/#keep'],
        ['core.selected.PRES', 'preserve', 'bool/#keep'],
        ['core.names.core.ch', 'Choice', 'mod/#choice'],
        ['core.facade.sample.y', 'yes', 'util/item/#yes']
      ]) {
        await box.fill(prefix)
        assert.equal(await selected.textContent(), name)
        assert.equal(await links.first().getAttribute('href'), './api/core/' + path)
        if (name === 'keep') {
          assert((await links.first().locator('small').textContent()).endsWith(prefix.normalize().split('.').at(-1)))
        }
      }
      await names('core.selected.hidden', [])
      await names('core.facade.', ['identity', '유지', 'item', 'Choice', 'sample', 'mod'])
      const alias = links.filter({has: page.getByText('유지', {exact: true})})
      assert.equal(await alias.getAttribute('href'), './api/core/bool/#keep')
      assert.match(await alias.locator('small').textContent(), /@core\/bool\.jhp.*keep/)
      assert.equal(await links.filter({has: page.getByText('sample', {exact: true})}).getAttribute('href'),
        './api/core/util/item/#coreutilitemjhp')
      assert(await page.getByRole('dialog').evaluate(d => d.scrollWidth <= d.clientWidth))
      assert.match(await page.getByRole('status').textContent(), /6/)

      // Two public names share a destination. Return to the second one, even after Back.
      const shared = links.locator('strong').filter({hasText: /^(identity|유지)$/})
      const label = await shared.last().textContent()
      const namesInOrder = await links.locator('strong').allTextContents()
      for (let i = 0; i < namesInOrder.indexOf(label); i++) await box.press('ArrowDown')
      assert.equal(await selected.textContent(), label)
      await box.press('Enter')
      await page.waitForURL(new URL('api/core/bool/#keep', root).href)
      await page.goBack()
      await page.keyboard.press('/')
      assert.equal(await selected.textContent(), label)
      assert.equal(await box.inputValue(), 'core.facade.')
    }
  } finally {
    await browser.close()
  }
}

run().catch(error => { console.error(error); process.exitCode = 1 })
