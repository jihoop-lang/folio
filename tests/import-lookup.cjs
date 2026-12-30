const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')

async function run() {
  const browser = await chromium.launch({executablePath: process.env.CHROME || 'chromium'})
  try {
    const page = await browser.newPage({viewport: {width: 320, height: 660}})
    page.setDefaultTimeout(5000)
    for (const ko of [false, true]) {
      const root = new URL(ko ? 'book/ko/' : 'book/', process.env.FOLIO_URL)
      const api = new URL('api/core/', root)
      await page.goto(new URL('util/item/#yes', api).href)
      await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
        configurable: true, value: {writeText: async text => { window.copied = text }}
      }))
      await page.locator('h2:target button').click()
      const source = await page.evaluate(() => window.copied)
      assert.equal(source, 'import "@core/util/item.jhp" { yes }')
      await page.locator('.folio-block button').first().click()
      const wildcard = await page.evaluate(() => window.copied)
      assert.equal(wildcard, 'import "@core/util/item.jhp" *')
      await page.goto(root.href)
      await page.keyboard.press('/')
      const input = page.getByRole('searchbox')
      const results = page.locator('.folio-results a')
      await input.fill('yes')
      await results.first().waitFor()
      const paths = async (query, ...destinations) => {
        await input.fill(query)
        const urls = await results.evaluateAll(links => links.map(a => a.href))
        assert.deepEqual(urls.slice(0, destinations.length), destinations.map(path => new URL(path, api).href), query)
      }
      await paths(source, 'util/item/#yes')
      await paths(wildcard, 'util/item/#coreutilitemjhp')
      await paths('import "@예제/계산.jhp" { 제곱 }'.normalize('NFD'), '../예제/계산/#제곱')
      await paths('import core.bool { keep }', 'bool/#keep', '../../imported/#import')
      await paths('pub import "@core" { identity as same, Choice, }', 'bool/#keep', 'mod/#choice')
      await paths('import core { Choice, identity }', 'mod/#choice', 'bool/#keep')
      await paths('import core.util.item as sample', 'util/item/#coreutilitemjhp')
      await paths('import "@core/util/mod.jhp" { size }', 'util/mod/#size')
      await paths('import core.facade { 유지 }'.normalize('NFD'), 'bool/#keep')
      assert.match(await results.first().locator('small').textContent(), ko ? /^원본 모듈/ : /^Re-exported from/)
      await input.fill('import core.facade { privateAnswer }')
      assert.equal(await results.count(), 0)
      await paths('import core.facade { identity }', 'bool/#keep')
      await input.press('Enter')
      await page.waitForURL(new URL('bool/#keep', api).href)
      await page.goBack()
      await page.keyboard.press('/')
      await results.first().waitFor()
      assert.equal(await input.inputValue(), 'import core.facade { identity }')
    }
  } finally {
    await browser.close()
  }
}

run().catch(error => { console.error(error); process.exitCode = 1 })
