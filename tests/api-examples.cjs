const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')

async function run() {
  const browser = await chromium.launch({executablePath: process.env.CHROME || 'chromium'})
  try {
    const page = await browser.newPage({viewport: {width: 320, height: 660}})
    const plain = await browser.newPage({javaScriptEnabled: false})
    page.setDefaultTimeout(5000)
    const source = 'import "@std/input.jhp" { read_int }\nprintln(read_int())'
    const example = page.locator('details.folio-example')
    const summary = example.locator('> summary')
    const editor = example.locator('.folio-editor textarea')
    const field = example.locator('.folio-stdin')
    const input = field.locator('textarea')
    const result = example.locator('.folio-output[data-state="success"]')
    let jobs = 0
    page.on('worker', () => jobs++)
    for (const ko of [false, true]) {
      const url = process.env.FOLIO_URL + (ko ? 'ko/' : '') + 'api/std/input/#read_int'
      await page.goto(url)
      assert.equal(await example.count(), 1)
      assert.equal(await summary.textContent(), ko ? '예제' : 'Example')
      assert.equal(await summary.getAttribute('aria-label'), ko ? 'read_int 예제' : 'Example for read_int')
      assert(await editor.isHidden())
      await summary.press('Enter')
      assert.equal(await editor.inputValue(), source)
      assert(await input.isHidden())
      await field.locator('summary').press('Enter')
      assert.equal(await input.getAttribute('aria-label'), ko ? '프로그램 입력' : 'Program input')
      await input.fill('42\n')
      assert.equal(jobs, ko ? 1 : 0)
      await input.press('Control+Enter')
      await result.waitFor({timeout: 12000})
      assert.equal(await result.textContent(), 'Ok(42)')
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))

      await editor.fill(source + '\nprintln(7)')
      assert(await result.isHidden())
      await page.reload()
      assert(await editor.isVisible())
      assert.equal(await editor.inputValue(), source + '\nprintln(7)')
      assert.equal(await input.inputValue(), '')
      await example.locator('.folio-reset').click()
      assert.equal(await editor.inputValue(), source)
      await page.reload()
      assert(await editor.isHidden())

      await plain.goto(url)
      await plain.locator('.folio-example > summary').press('Enter')
      assert.equal(await plain.locator('.folio-example pre').innerText(), source + '\n')
    }
    assert.equal(jobs, 2)
  } finally {
    await browser.close()
  }
}

run().catch(error => { console.error(error); process.exitCode = 1 })
