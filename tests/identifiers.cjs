const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || 'chromium' })
  try {
    const page = await browser.newPage({viewport: {width: 320, height: 670}})
    page.setDefaultTimeout(5000)
    for (const folder of ['./', 'ko/']) {
      const root = new URL(folder, process.env.FOLIO_URL)
      await page.goto(root.href)
      const input = page.getByRole('searchbox')
      for (const [query, name] of [['제곱'.normalize('NFD'), '제곱'], ['café', 'cafe\u0301']]) {
        await page.keyboard.press('/')
        await input.fill(query)
        const first = page.locator('.folio-results a').first()
        assert.equal(await first.locator('strong').textContent(), name.normalize())
        await input.press('Enter')
        await page.waitForURL(url => decodeURIComponent(url.pathname) === root.pathname + 'api/example/계산/' &&
          decodeURIComponent(url.hash) === '#' + name)
        assert.equal(await page.locator('h2:target a').first().textContent(), name)
      }
      const signatures = page.locator('.folio-signature code')
      assert.equal(await signatures.nth(2).textContent(), 'pub fn if문(n: i64) -> i64')
      assert.deepEqual(await signatures.locator('.fn').allTextContents(),
        ['제곱', 'to한글', 'if문', '값if', 'cafe\u0301', '더하기'])
      const keywords = await signatures.locator('.kw').allTextContents()
      assert(keywords.includes('module'))
      assert(!keywords.includes('if'))

      const action = folder === 'ko/' ? 'import 복사' : 'Copy import'
      await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
        configurable: true, value: {writeText: async text => { window.copied = text }}
      }))
      for (const [name, binding] of [['제곱', '제곱'], ['cafe\u0301', 'cafe\u0301'], ['연산.더하기', '연산']]) {
        const heading = page.locator('h2').filter({has: page.getByRole('link', {name, exact: true})})
        const button = heading.getByRole('button', {name: action + ' (' + name + ')'})
        const statement = 'import "@example/계산.jhp" { ' + binding + ' }'
        assert.equal(await button.getAttribute('title'), statement)
        const width = (await button.boundingBox()).width
        await button.click()
        assert.equal(await page.evaluate(() => window.copied), statement)
        assert.equal((await heading.getByRole('button').boundingBox()).width, width)
        assert(await heading.locator('.folio-source').isVisible())
      }
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {value: undefined}))
      await page.locator('h2#π button').click()
      const dialog = page.getByRole('dialog', {name: action})
      assert.equal(await dialog.getByRole('textbox').inputValue(), 'import "@example/계산.jhp" { π }')
      await dialog.getByRole('textbox').press('Escape')
    }
  } finally {
    await browser.close()
  }
}
run().catch(e => { console.error(e); process.exitCode = 1 })
