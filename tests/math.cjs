const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')

async function run() {
  const browser = await chromium.launch({executablePath: process.env.CHROME || 'chromium'})
  try {
    const page = await browser.newPage({javaScriptEnabled: false})
    const errors = []
    page.on('response', r => { if (!r.ok() && r.status() !== 304) errors.push(r.url()) })
    await page.goto(new URL('boolean/', process.env.FOLIO_URL).href)
    assert.equal(await page.locator('math').count(), 5)
    assert.equal(await page.locator('annotation:visible').count(), 0)
    for (const width of [320, 1100]) {
      await page.setViewportSize({width, height: 800})
      const geometry = await page.evaluate(async () => {
        await document.fonts.ready
        const box = selector => document.querySelector(selector).getBoundingClientRect()
        const inline = document.querySelector('span.folio-math')
        const leftEnd = row => box(`mtr:${row}-child mtd:first-child > :first-child`).right
        const arrows = [...document.querySelectorAll('mover > mo[minsize]')].map(arrow => {
          return arrow.getBoundingClientRect().width / parseFloat(getComputedStyle(arrow).fontSize)
        })
        return {
          font: [...document.fonts].some(f => f.family === 'Jihoop Gori Math' && f.status === 'loaded'),
          fits: document.documentElement.scrollWidth <= innerWidth,
          scrolls: innerWidth > 320 || (inline.scrollWidth > inline.clientWidth && inline.clientWidth > 0),
          fraction: box('msubsup').bottom < box('msqrt').top,
          scripts: box('msubsup > mn').top < box('msubsup > mi:nth-child(2)').top,
          fences: box('mo[stretchy="true"]').height > box('mo[stretchy="false"]').height,
          overline: box('mover[accent="true"] > mo').width >= box('mover[accent="true"] > mrow').width - 1,
          aligned: Math.abs(box('mtr:first-child mtd:nth-child(2)').left - box('mtr:last-child mtd:nth-child(2)').left) < 1,
          leftAligned: Math.abs(leftEnd('first') - leftEnd('last')) < 1,
          arrows
        }
      })
      const {arrows, ...checks} = geometry
      for (const [name, ok] of Object.entries(checks)) assert(ok, name + ' at ' + width)
      assert(arrows[0] >= 2.95 && arrows[1] > arrows[0], arrows)
    }
    // Firefox renders MathML but rejects display:math. Exercise that CSS
    // feature-test result in Chromium, keeping its native MathML layout.
    await page.route('**/folio/math.css', async route => {
      const response = await route.fetch()
      const body = (await response.text()).replace(/\(\s*display\s*:\s*math\s*\)/gi, '(display: unsupported)')
      await route.fulfill({response, body})
    })
    await page.reload()
    assert.equal(await page.locator('math semantics > :first-child:visible').count(), 5)
    assert.equal(await page.locator('annotation:visible').count(), 0)
    assert.match(await page.locator('math annotation').nth(1).textContent(), /\\frac/)
    const mobile = await browser.newPage({viewport: {width: 320, height: 800}})
    await mobile.goto(page.url())
    await mobile.evaluate(() => document.fonts.ready)
    const long = mobile.locator('span.folio-math').first()
    await mobile.waitForSelector('span.folio-math[tabindex="0"]')
    assert.equal(await mobile.locator('span.folio-math[tabindex]').count(), 1)
    await long.press('ArrowRight')
    await mobile.waitForFunction(() => document.querySelector('span.folio-math').scrollLeft > 0)
    await mobile.setViewportSize({width: 1400, height: 800})
    await mobile.waitForSelector('span.folio-math[tabindex]', {state: 'detached'})
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}
run().catch(e => { console.error(e); process.exitCode = 1 })
