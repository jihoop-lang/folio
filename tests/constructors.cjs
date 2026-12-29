const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')

async function run() {
  const browser = await chromium.launch({executablePath: process.env.CHROME || 'chromium'})
  try {
    const page = await browser.newPage({viewport: {width: 320, height: 680}})
    page.setDefaultTimeout(5000)
    await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {
      value: {writeText: async value => { window.copied = value }}
    }))
    for (const folder of ['./', 'ko/']) {
      const root = new URL(folder, process.env.FOLIO_URL)
      await page.goto(root.href)
      const action = folder === './' ? 'Copy import' : 'import 복사'
      const input = page.getByRole('searchbox')
      const selected = page.locator('.folio-results a.selected')
      const details = page.locator('h3.folio-decl + .folio-signature:visible')
      for (const [query, name, id, binding, owner, signature] of [
        ['example.public.Value', 'Wrapped', 'wrapped', 'Wrapped', 'item', 'Wrapped(A)'],
        ['example.public.누락', '누락', '누락', '누락', 'item', '누락'],
        ['example.public.Box.Full', 'Box.Full', 'boxfull', 'Box', 'boxtag', 'Full(i64)'],
        ['import example.public { Loop }', 'loop', 'loop', 'loop', 'circle', 'loop: Path(Circle, base, base)']
      ]) {
        await page.keyboard.press('/')
        await input.fill(query)
        assert.equal(await selected.locator('strong').textContent(), name)
        await input.press('Enter')
        const hash = '#constructor-' + id
        await page.waitForURL(url => decodeURIComponent(url.hash) === hash)
        const target = page.locator('h3:target')
        assert.deepEqual(await details.allTextContents(), [signature])
        const button = target.getByRole('button', {name: action + ' (' + name + ')'})
        await button.click()
        assert.equal(await page.evaluate(() => window.copied), 'import "@example/values.jhp" { ' + binding + ' }')
        assert.equal(decodeURIComponent(new URL(await page.locator('.folio-locale').first().getAttribute('href'), root).hash), hash)
        await target.locator('a[href="#' + owner + '"]').click()
        assert.equal(await page.locator('h2:target').getAttribute('id'), owner)
        assert.equal(await details.count(), 0)
      }
      assert.deepEqual(await page.locator('h3.folio-decl > a:first-child').allTextContents(),
        ['Wrapped', '누락', 'Pair', 'Box.Empty', 'Box.Full', 'base', 'loop'])
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      await page.keyboard.press('/')
      await input.fill('example.values.wrapped')
      assert((await selected.getAttribute('href')).endsWith('/#wrapped'))
    }
    // The selected signature and links also work on static pages without JavaScript.
    const plain = await browser.newPage({javaScriptEnabled: false})
    await plain.goto(new URL('ko/api/example/values/#constructor-loop', process.env.FOLIO_URL).href)
    const details = plain.locator('h3.folio-decl + .folio-signature:visible')
    assert.deepEqual(await details.allTextContents(), ['loop: Path(Circle, base, base)'])
    await plain.locator('#constructor-base a').first().click()
    assert.deepEqual(await details.allTextContents(), ['base: Circle'])
    await plain.goBack()
    assert.deepEqual(await details.allTextContents(), ['loop: Path(Circle, base, base)'])
  } finally {
    await browser.close()
  }
}

run().catch(error => { console.error(error); process.exitCode = 1 })
