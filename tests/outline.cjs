const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')

async function run() {
  const browser = await chromium.launch({executablePath: process.env.CHROME || 'chromium'})
  try {
    for (const ko of [false, true]) {
      const page = await browser.newPage({viewport: {width: 320, height: 540}})
      page.setDefaultTimeout(5000)
      const root = new URL(ko ? 'book/ko/' : 'book/', process.env.FOLIO_URL)
      const link = n => new URL('reference/#' + (ko ? '항목-' : 'section-') + n, root).href
      const name = ko ? '이 페이지에서' : 'On this page'
      const toggle = page.getByRole('button', {name, exact: true})
      const dialog = page.getByRole('dialog', {name})
      const selected = page.locator('nav a[aria-current="location"]')
      const inside = item => item.evaluate(a => {
        const target = a.getBoundingClientRect()
        const view = a.closest('nav').getBoundingClientRect()
        // Scroll offsets in Chromium are rounded to whole CSS pixels.
        return target.top >= view.top - 1 && target.bottom <= Math.min(view.bottom, innerHeight) + 1
      })
      await page.goto(link(48))
      await page.evaluate(() => document.fonts.ready)
      assert(await toggle.isVisible())
      assert(await toggle.evaluate(b => b.getBoundingClientRect().top >= 0))
      await toggle.press('Enter')
      assert.equal(await dialog.getByRole('link').count(), 60)
      assert.equal(await selected.evaluate(a => a.href), link(48))
      assert(await selected.evaluate(a => a === document.activeElement))
      assert(await inside(selected))
      await page.keyboard.press('Escape')
      assert(await toggle.evaluate(b => b === document.activeElement))

      await toggle.click()
      await dialog.getByRole('link').nth(9).press('Enter')
      await page.waitForURL(link(10))
      await page.waitForSelector('dialog[open]', {state: 'detached'})
      assert(await page.evaluate(() => {
        const target = document.querySelector(':target').getBoundingClientRect()
        const bar = document.querySelector('[aria-haspopup="dialog"]').getBoundingClientRect()
        return target.top >= bar.bottom - 1 && target.bottom <= innerHeight
      }))

      // Two headings near the end can share a scroll position.
      await page.setViewportSize({width: 1024, height: 600})
      await page.waitForFunction(() => {
        const target = document.querySelector(':target')
        return Math.abs(target.getBoundingClientRect().top - parseFloat(getComputedStyle(target).scrollMarginTop)) < 2
      })
      for (const n of [59, 60]) {
        await toggle.click()
        await dialog.getByRole('link').nth(n - 1).click()
        await page.waitForURL(link(n))
        await page.waitForFunction(url => document.querySelector('nav [aria-current="location"]')?.href === url, link(n))
      }
      await toggle.click()
      await page.setViewportSize({width: 1440, height: 540})
      await page.waitForSelector('dialog[open]', {state: 'detached'})
      assert(await toggle.isHidden())
      await page.waitForSelector('.folio-rail [aria-current="location"]')
      assert.equal(await selected.evaluate(a => a.href), link(60))
      assert(await inside(selected))
      assert.equal(await page.locator('.folio-rail nav a').count(), 60)

      // Rotating after leaving the destination should not pull us back.
      await page.evaluate(() => scrollTo(0, 0))
      await selected.waitFor({state: 'detached'})
      await page.setViewportSize({width: 320, height: 540})
      await toggle.waitFor()
      assert.equal(await page.evaluate(() => scrollY), 0)
      await page.locator('.folio-menu summary').click()
      const chapter = page.locator('.folio-menu [aria-current="page"]')
      await page.waitForFunction(() => document.querySelector('.folio-menu nav').scrollTop > 0)
      assert(await inside(chapter))
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      await page.goto(new URL('guide1/', root).href)
      assert(await toggle.isHidden())
      await page.close()
    }
  } finally {
    await browser.close()
  }
}

run().catch(error => { console.error(error); process.exitCode = 1 })
