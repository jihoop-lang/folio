const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')

async function run() {
  const browser = await chromium.launch({executablePath: process.env.CHROME || 'chromium'})
  try {
    const page = await browser.newPage({viewport: {width: 320, height: 580}})
    page.setDefaultTimeout(5000)
    await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {
      value: {writeText: async value => {
        if (window.denied) throw Error()
        window.copied = value
      }}
    }))
    const input = page.getByRole('searchbox')
    const panel = page.locator('dialog.folio-picker')
    const rows = panel.locator('.folio-results label')
    const copy = panel.locator('.folio-selection button').last()
    const clear = panel.locator('.folio-selection button').first()
    const chosen = panel.locator('.folio-selection pre')
    for (const [folder, caption] of [['book/', 'Choose imports'], ['book/ko/', '가져올 이름 선택']]) {
      const root = new URL(folder + 'api/core/', process.env.FOLIO_URL)
      const choose = page.getByRole('button', {name: caption})
      await page.goto(new URL('empty/', root).href)
      assert.equal(await choose.count(), 0)
      await page.goto(new URL('facade/', root).href)
      await page.keyboard.press('/')
      await input.fill('core.facade.')
      await page.locator('.folio-results a.selected').waitFor()
      await input.press('Escape')
      await choose.click()
      assert.deepEqual((await rows.locator('strong').allTextContents()).sort(),
        ['Choice', 'identity', 'item', 'mod', 'sample', '유지'])
      assert(await copy.isDisabled())
      await input.fill('ENT')
      assert.match(await rows.locator('small').innerText(), /@core\/bool\.jhp.*keep/)
      await input.press('Enter')
      assert(await input.evaluate(el => document.activeElement === el))
      await input.fill('유'.normalize('NFD'))
      await input.press('Enter')
      await input.fill('choice')
      await rows.click()
      await input.fill('privateAnswer')
      assert.equal(await rows.count(), 0)
      const expected = 'import "@core/facade.jhp" { identity, 유지, Choice }'
      assert.equal(await chosen.innerText(), expected)
      await input.press('Control+Enter')
      assert.equal(await page.evaluate(() => window.copied), expected)
      await input.fill('')
      assert.equal(await rows.locator(':checked').count(), 3)
      assert(await panel.evaluate(el => el.scrollWidth <= el.clientWidth))
      await page.evaluate(() => { window.denied = true })
      await rows.filter({hasText: '유지'}).click()
      await copy.click()
      const fallback = page.locator('dialog.folio-copy textarea')
      assert.equal(await fallback.inputValue(), 'import "@core/facade.jhp" { identity, Choice }')
      await fallback.press('Escape')
      await clear.click()
      assert(await copy.isDisabled())
      assert.equal(await rows.locator(':checked').count(), 0)
      await input.press('Escape')
      assert(await choose.evaluate(el => document.activeElement === el))
      await page.keyboard.press('/')
      assert.equal(await input.inputValue(), 'core.facade.')
      assert.equal(await page.locator('.folio-results a').count(), 6)

      await page.goto(new URL('long/', root).href)
      if (folder === 'book/') {
        await page.route('**/search.json', route => route.abort(), {times: 1})
        await choose.click()
        await panel.getByText('Search unavailable. Reopen to retry.').waitFor()
        await input.press('Escape')
      }
      await choose.click()
      await rows.first().waitFor()
      assert.equal(await rows.count(), 50)
      const first = await rows.first().locator('strong').innerText()
      await input.press('Enter')
      assert.match(await panel.getByRole('status').innerText(), /checked|선택됨/)
      await input.press('PageDown')
      const second = await rows.first().locator('strong').innerText()
      await input.press('Enter')
      await input.press('PageUp')
      assert(await rows.first().getByRole('checkbox').isChecked())
      assert.equal(await chosen.innerText(), 'import "@core/long.jhp" { ' + first + ', ' + second + ' }')

      await page.goto(new URL('forms/', root).href)
      await choose.click()
      await rows.first().waitFor()
      const decomposed = '유지'.normalize('NFD')
      for (const query of ['ok', decomposed, '유지']) {
        await input.fill(query)
        await input.press('Enter')
      }
      await copy.click()
      assert.equal(await page.evaluate(() => window.copied), 'import "@core/forms.jhp" { Ok, ' + decomposed + ', 유지 }')
    }
  } finally {
    await browser.close()
  }
}

run().catch(error => { console.error(error); process.exitCode = 1 })
