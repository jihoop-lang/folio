// Run with "jihoop test browser/theme" or supply subdirectories of a joint
// preview to "folio serve DIR -- node tests/theme.cjs folio jem ...".
const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')

async function manual(browser, root) {
  const page = await browser.newPage()
  const plain = await browser.newPage({javaScriptEnabled:false, viewport:{width:375,height:820}})
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()) })
  page.on('requestfailed', r => {
    // Leaving a page can cancel a late favicon request. Check images
    // directly as well, including lazy content outside the viewport.
    if (r.failure().errorText !== 'net::ERR_ABORTED') errors.push(r.url() + ' ' + r.failure().errorText)
  })
  async function resources() {
    await page.waitForLoadState()
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all([...document.images].map(img => {
        img.loading = 'eager'
        return img.decode()
      }))
    })
  }

  for (const lang of ['en', 'ko']) {
    const home = new URL(lang === 'ko' ? 'ko/' : './', root).href
    // Manuals have different numbers of guides and examples. Compare the
    // enhanced controls to the links and headings available without scripts.
    await plain.goto(home)
    assert(await plain.locator('#site-nav').isVisible())
    const examples = 'article > section:nth-child(3) > section'
    const guides = 'article > section:nth-child(2) > ul > li > a'
    const ids = await plain.locator(examples + ' > h3').evaluateAll(list => list.map(h => h.id))
    const hrefs = await plain.locator(guides).evaluateAll(list => list.map(a => a.href))
    assert(ids.length && hrefs.length, home)
    assert.equal(await plain.locator(examples + ':visible').count(), ids.length)
    await page.goto(home)
    const tabs = page.getByRole('tab')
    const toggle = page.locator('.toggle')
    const nav = page.locator('#site-nav')
    assert.deepEqual(await tabs.evaluateAll(list => list.map(tab =>
      document.getElementById(tab.getAttribute('aria-controls'))?.querySelector('h3')?.id
    )), ids)
    assert.equal(await page.locator('html').getAttribute('lang'), lang)
    assert.equal(await page.locator('h1').count(), 1)
    assert.deepEqual(await page.locator(guides).evaluateAll(list => list.map(a => a.href)), hrefs)
    await resources()
    const loaded = await page.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family))
    for (const family of ['Letters', 'Jihoop Gori', 'Jihoop Gori Mono']) assert(loaded.includes(family), family)
    const {faces, widths, narrow} = await page.evaluate(async () => {
      const fonts = [...document.fonts].filter(font => /^Jihoop Gori( Mono)?( Emoji| Symbols)?$/.test(font.family))
      await Promise.all(fonts.map(font => font.load()))
      const faces = fonts.map(font => [font.family, font.weight, font.style].join(' ')).sort()
      const ctx = document.createElement('canvas').getContext('2d')
      ctx.font = '20px ' + getComputedStyle(document.body).getPropertyValue('--folio-mono')
      const samples = ['AA', '한', 'e\u0301é', '❤', '❤\ufe0e', '❤️', '😁', '👍🏽', '🇰🇷', '👩‍⚕️', '❤️‍🔥',
        '🤔', '👋🏿', '👩🏽‍🔬', '🏳️‍🌈', '☀️', '☁️', '☂️', '⚠️', '⚡', '🌱', '🌒', '✅', '✌🏽', '❄️', '⭐']
      const widths = samples.map(text => ctx.measureText(text).width)
      const narrow = ['A', '☀', '☀\ufe0e'].map(text => ctx.measureText(text).width)
      return {faces, widths, narrow}
    })
    assert.deepEqual(faces, [
      'Jihoop Gori 400 normal', 'Jihoop Gori 700 normal',
      'Jihoop Gori Emoji normal normal',
      'Jihoop Gori Mono 400 italic', 'Jihoop Gori Mono 400 normal',
      'Jihoop Gori Mono 700 italic', 'Jihoop Gori Mono 700 normal',
      'Jihoop Gori Mono Emoji normal normal', 'Jihoop Gori Mono Symbols normal normal',
      'Jihoop Gori Symbols normal normal'
    ])
    assert(Math.max(...widths) - Math.min(...widths) < 0.1, 'Two-cell widths ' + widths)
    assert(narrow.every(w => Math.abs(2*w - widths[0]) < 0.1), 'One-cell symbols ' + narrow)
    for (const width of [1440, 1024, 881, 880, 681, 680, 390, 320]) {
      await page.setViewportSize({ width, height: 820 })
      assert.equal(await nav.isVisible(), width > 880)
      assert.equal(await toggle.isVisible(), width <= 880)
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), home + width)
      assert(await page.evaluate(() => {
        const h = document.querySelector('h1')
        const bar = document.querySelector('header')
        return h.offsetHeight <= parseFloat(getComputedStyle(h).lineHeight) + 1 && bar.offsetHeight <= 80
      }), 'Header wrapped at ' + home + width)
    }
    await toggle.click()
    assert(await nav.isVisible())
    assert(await nav.evaluate(n => n.contains(document.activeElement)))
    await page.keyboard.press('Escape')
    assert(!await nav.isVisible())
    await toggle.click()
    await nav.locator('a').nth(1).click()
    assert(!await nav.isVisible())
    assert(page.url().includes('#'))
    await tabs.first().focus()
    const end = ids.length - 1
    for (const [key, i] of [['ArrowUp', end], ['Home', 0], ['ArrowDown', 1 % ids.length], ['End', end]]) {
      await page.keyboard.press(key)
      assert.equal(await tabs.nth(i).getAttribute('aria-selected'), 'true')
      assert.equal(await page.getByRole('tabpanel').count(), 1)
    }
    assert.equal(decodeURIComponent(new URL(page.url()).hash.slice(1)), await page.getByRole('tabpanel').locator('h3').getAttribute('id'))
    const last = await tabs.last().textContent()
    await tabs.first().click()
    await page.keyboard.press('/')
    await page.locator('dialog input').fill('![](@/jihoop/')
    // Guides use decorative icons. A code sample teaching that syntax
    // (for example Folio's layout chapter) remains a valid search result.
    await page.waitForFunction(() => document.querySelector('.folio-results a') ||
      /No matches|검색 결과가 없습니다/.test(document.querySelector('dialog [role=status]').textContent))
    const guide = await page.locator('article > section:nth-child(2) h2').getAttribute('id')
    const urls = await page.locator('.folio-results a').evaluateAll(list => list.map(a => a.href))
    assert(!urls.includes(new URL('#' + guide, home).href), urls)
    await page.locator('dialog input').fill(last)
    await page.locator('.folio-results a').first().click()
    await page.waitForFunction(() => document.querySelector('[role=tablist]').lastChild.getAttribute('aria-selected') === 'true')
    await page.locator('.folio-locale').click()
    await resources()
    assert.equal(await tabs.last().getAttribute('aria-selected'), 'true')
    assert.notEqual(await page.locator('html').getAttribute('lang'), lang)
    await page.goto(home)
    await resources()
    await page.locator('h1 + p + ul a').first().click()
    assert.equal(page.url(), home + 'start/')
    await page.locator('.folio-menu summary').click()
    assert(await page.locator('.folio-menu nav').isVisible())
    const chapters = await page.locator('.folio-menu a').evaluateAll(links => links.slice(1).map(a => a.href))
    for (const url of chapters) {
      await page.goto(url)
      await resources()
      assert.equal(await page.locator('.folio-menu [aria-current=page]').count(), 1)
      assert.equal(await page.locator('.folio-locale').count(), 1)
      for (const width of [320, 1024, 1440]) {
        await page.setViewportSize({width, height: 860})
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), url + width)
      }
    }
  }
  assert.deepEqual(errors, [])
  await page.close()
  await plain.close()
  console.log('Checked', root)
}

async function run() {
  const browser = await chromium.launch({executablePath:process.env.CHROME || 'chromium'})
  try {
    const projects = process.argv.slice(2)
    for (const path of projects.length ? projects : ['.']) {
      await manual(browser, new URL(path + '/', process.env.FOLIO_URL).href)
    }
  } finally {
    await browser.close()
  }
}
run().catch(e => { console.error(e); process.exitCode = 1 })
