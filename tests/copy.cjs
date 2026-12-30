const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')

async function selected(area, text) {
  assert.equal(await area.inputValue(), text)
  assert.deepEqual(await area.evaluate(e =>
    [e.readOnly, e === document.activeElement, e.selectionStart, e.selectionEnd]), [true, true, 0, text.length])
}

async function run() {
  const browser = await chromium.launch({executablePath: process.env.CHROME || 'chromium'})
  try {
    const page = await browser.newPage({viewport: {width: 320, height: 680}})
    page.setDefaultTimeout(5000)
    const base = process.env.FOLIO_URL
    await page.goto(new URL('embed.html', base).href)
    const frame = page.frameLocator('iframe')
    const copy = frame.getByRole('button', {name: '코드 복사'})
    await copy.click()
    const dialog = frame.getByRole('dialog', {name: '코드 복사'})
    const area = dialog.getByRole('textbox')
    const text = '// 예시\n\n\tprintln("<a> & 🌱")'
    await selected(area, text)
    assert(await dialog.evaluate(d => d.scrollWidth <= d.clientWidth))
    await area.press('ArrowLeft')
    await dialog.getByRole('button', {name: '전체 선택'}).click()
    await selected(area, text)
    const close = dialog.getByRole('button', {name: '닫기'})
    await close.press('/')
    assert.equal(await frame.getByRole('dialog').count(), 1)
    await close.click()
    assert(await copy.evaluate(b => document.activeElement === b))

    await page.goto(base)
    const block = page.locator('.folio-block').first()
    const editor = block.locator('.folio-editor textarea')
    const button = block.getByRole('button', {name: 'Copy code'})
    let code = (await block.locator('pre code').textContent()).replace(/\n$/, '')
    if (await editor.count()) {
      code = '// edited\n' + code + '\n'
      await editor.fill(code)
    }
    await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {configurable: true, value: undefined}))
    await button.press('Enter')
    const field = page.getByRole('dialog', {name: 'Copy code'}).getByRole('textbox')
    await selected(field, code)
    await field.press('Escape')
    assert(await button.evaluate(b => document.activeElement === b))
    assert.equal(await page.getByRole('dialog').count(), 0)
    await page.keyboard.press('/')
    await page.getByRole('searchbox').press('Escape')

    await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
      value: {writeText: async text => { window.copied = text }}
    }))
    await button.click()
    assert.equal(await page.evaluate(() => window.copied), code)
    assert(await block.getByRole('button', {name: 'Copied'}).isVisible())
    assert.equal(await page.getByRole('dialog').count(), 0)
  } finally {
    await browser.close()
  }
}
run().catch(e => { console.error(e); process.exitCode = 1 })
