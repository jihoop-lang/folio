const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || 'chromium' })
  try {
    const page = await browser.newPage()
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
    }
  } finally {
    await browser.close()
  }
}
run().catch(e => { console.error(e); process.exitCode = 1 })
