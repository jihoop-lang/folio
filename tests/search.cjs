const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || 'chromium' })
  try {
    const page = await browser.newPage()
    page.setDefaultTimeout(5000)
    for (const [folder, heading, title] of [['book/', 'Pointers', 'Examples'], ['book/ko/', '포인터', '예제']]) {
      const root = new URL(folder, process.env.FOLIO_URL)
      await page.goto(root.href)
      await page.keyboard.press('/')
      const input = page.getByRole('searchbox')
      const result = page.locator('.folio-results a').first()
      await input.fill('let p: *u8')
      assert.equal(await result.locator('strong').textContent(), heading)
      assert.equal(await result.locator('small').textContent(), title)
      const text = await result.locator('span').textContent()
      assert(text.includes('🌱 guide let p: *u8 and 6 * 7.'), text)
      assert(text.includes('let raw = `![](literal) *keep*` *star*'), text)
      await input.fill('hidden-path')
      assert.equal(await page.locator('.folio-results a').count(), 0)
      await input.fill('![](@/plot.png)')
      assert.equal(await page.locator('.folio-results a').count(), 0)
      await input.fill('green leaf')
      assert.equal(await result.locator('strong').textContent(), heading)
      await input.fill('items[i]')
      assert.equal(await result.locator('span').textContent(), 'Read items[i], use *u8 or println(`a|b`).')
      await input.fill('![](literal)')
      assert.equal(await result.locator('strong').textContent(), heading)
      await input.fill('needle')
      assert.equal(await result.locator('span').textContent(), '🌱' + 'a'.repeat(44) + 'needle' + 'b'.repeat(98) + '🌙…')
      await input.fill('emoji bodyword')
      assert.match(await result.locator('span').textContent(), /bodyword$/)
      for (const initials of ['ㅈㄹㄱㅈ', 'ᄌᄅᄀᄌ']) {
        await input.fill(initials)
        assert.equal(await result.locator('strong').textContent(), '자료 구조')
        await input.fill(initials + ' rebuild')
        assert.equal(await result.locator('strong').textContent(), '구조 바꾸기')
      }
      await input.fill('ㄱㅈ')
      assert.equal(await result.locator('strong').textContent(), '구조')
      await input.fill('ㅂㄲㄱ')
      assert.equal(await result.getAttribute('href'), './titles/#구조-바꾸기')
      await input.fill('ㅅㄹ')
      assert.equal(await result.locator('strong').textContent(), 'ㅅㄹ')
      for (const query of ['ㅂ', 'ㅆㄲㅍ', 'ㅈㄹㄱㅈ absentword']) {
        await input.fill(query)
        assert.equal(await page.locator('.folio-results a').count(), 0)
      }
      await input.fill('joint')
      assert.equal(await result.locator('span').textContent(),
        '👩🏽‍🔬' + 'a'.repeat(44) + 'joint' + 'b'.repeat(98) + '🏳️‍🌈…')
      await input.fill('dotcase')
      assert.equal(await result.locator('span').textContent(), '…' + 'İ'.repeat(45) + 'dotcase')
      for (const query of ['π₁', '\\pi_1', 'Ω²', '\\varepsilon', '³√a', '\\sqrt', '\\frac']) {
        await input.fill(query)
        assert.equal(await result.locator('strong').textContent(), 'π₁')
        assert.equal(await result.locator('small').textContent(), '𝒪')
        assert.equal(await result.locator('span').textContent(), '한글 Ω² k[ε]/(ε²) → k <b> & x (x+1)/2 = ³√a $\\alpha$')
        assert.equal(await result.locator('b').count(), 0)
      }
      for (const query of ['\\beta', 'β₂']) {
        await input.fill(query)
        assert.equal(await result.locator('span').textContent(), '…' + 'İ'.repeat(44) + ' β₂.')
      }
      await input.fill('unlisted')
      assert.equal(await page.locator('.folio-results a').count(), 0)
      for (const query of ['core.util.item.yes', 'item.yes', 'CORE.UTIL.ITEM YES']) {
        await input.fill(query)
        assert.equal(await result.getAttribute('href'), './api/core/util/item/#yes')
        assert.equal(await result.locator('small').textContent(), '@core/util/item.jhp')
        assert.equal(await result.locator('strong').textContent(), 'yes')
      }
      await input.fill('core.util.item')
      assert.equal(await result.locator('strong').textContent(), '@core/util/item.jhp')
      await input.fill('core.Choice.value')
      assert.equal(await result.locator('strong').textContent(), 'Choice.value')
      for (const [query, path] of [
        ['core.identity', 'bool/#keep'],
        ['core.item.yes', 'util/item/#yes'],
        ['core.names.core.identity', 'bool/#keep'],
        ['core.names.mod.identity', 'bool/#keep'],
        ['core.facade.IDENTITY', 'bool/#keep'],
        ['core.facade.유지'.normalize('NFD'), 'bool/#keep'],
        ['core.facade.Choice.value', 'mod/#choicevalue'],
        ['core.facade.sample yes', 'util/item/#yes'],
        ['core.facade.item.yes', 'util/item/#yes'],
        ['core.facade.mod.size', 'util/mod/#size']
      ]) {
        await input.fill(query)
        assert.equal(await result.getAttribute('href'), './api/core/' + path, query)
        assert.match(await result.locator('small').textContent(),
          folder === 'book/' ? /^Re-exported from @core\// : /^원본 모듈 @core\//)
      }
      for (const query of ['core.facade.privateAnswer', 'core.facade.keep', 'core.facade.yes',
        'core.facade.bool', 'core.facade.bool.keep', 'core.facade.util.item.yes']) {
        await input.fill(query)
        assert.equal(await page.locator('.folio-results a').count(), 0, query)
      }
      await input.fill(heading.normalize('NFD'))
      assert.equal(await result.locator('strong').textContent(), heading)
      await input.press('Enter')
      await page.waitForURL(url => url.pathname === root.pathname + 'snippet/' &&
        decodeURIComponent(url.hash) === '#' + heading.toLowerCase())
      assert.equal(await page.title(), title + ' · A & B')
      assert.equal(await page.locator('h1 code').textContent(), title)
      assert.equal(await page.locator('.folio-rail a').first().textContent(), heading)
    }
  } finally {
    await browser.close()
  }
}
run().catch(e => { console.error(e); process.exitCode = 1 })
