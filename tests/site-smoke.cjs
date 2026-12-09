// Run after npm run build and npm run start -- --port 3105.
// Uses external Playwright tooling, as described in tests/README.md.
const { chromium } = require(process.env.IYT_PLAYWRIGHT_MODULE || 'playwright')
const assert = require('node:assert/strict')
const os = require('node:os')
const path = require('node:path')

const origin = process.env.IYT_SITE_URL || 'http://localhost:3105'

;(async () => {
  const browser = await chromium.launch({ headless: true })
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))

    await page.goto(origin + '/#demo')
    const demo = page.locator('#demo')
    await demo.waitFor()

    // 1. Default Balanced state & visible checkboxes
    assert.equal(await demo.getByRole('button', { name: 'Balanced', exact: true }).getAttribute('aria-pressed'), 'true')
    assert.equal(await demo.getByLabel('Protections ON', { exact: true }).isChecked(), true)
    assert.equal(await demo.locator('#wb-home-mode').inputValue(), 'hide')
    assert.equal(await demo.getByLabel('Hide Shorts', { exact: true }).isChecked(), true)
    assert.equal(await demo.getByLabel('Hide Up Next', { exact: true }).isChecked(), true)

    // 2. Presets (15-Video Cap, Deep Work, Anti-Shorts)
    await demo.getByRole('button', { name: '15-Video Cap', exact: true }).click()
    assert.equal(await demo.locator('#wb-home-mode').inputValue(), 'limit')
    assert.match(await demo.innerText(), /Home feed capped at 15 videos/)

    await demo.getByRole('button', { name: 'Deep Work', exact: true }).click()
    assert.equal(await demo.getByLabel('Hide subscriptions', { exact: true }).isChecked(), true)
    assert.equal(await demo.getByLabel('Hide comments', { exact: true }).isChecked(), true)
    assert.equal(await demo.getByLabel('Hide thumbnails', { exact: true }).isChecked(), true)

    await demo.getByRole('button', { name: 'Anti-Shorts', exact: true }).click()
    assert.equal(await demo.getByLabel('Hide Shorts', { exact: true }).isChecked(), true)
    assert.equal(await demo.getByLabel('Hide subscriptions', { exact: true }).isChecked(), false)

    // 3. Filters tab: Channel exact match & keyword filter + empty guard
    await demo.getByRole('button', { name: 'Balanced', exact: true }).click()
    await demo.getByRole('tab', { name: 'Filters', exact: true }).click()
    await demo.getByRole('button', { name: 'Add' }).first().click()
    assert.match(await demo.innerText(), /Enter a channel name or @handle first/)

    await demo.getByLabel('Block channel or @handle').fill('learning lab')
    await demo.getByLabel('Block channel or @handle').press('Enter')
    assert.equal(await demo.locator('[data-video="lesson"]').count(), 0)
    assert.equal(await demo.locator('[data-video="clutter"]').count(), 1)
    await demo.getByRole('button', { name: 'Remove channel filter learning lab' }).click()
    assert.equal(await demo.locator('[data-video="lesson"]').count(), 1)

    await demo.getByLabel('Block title keyword').fill('coding tricks')
    await demo.getByLabel('Block title keyword').press('Enter')
    assert.equal(await demo.locator('[data-video="clutter"]').count(), 0)

    await demo.getByLabel('Protections ON', { exact: true }).uncheck()
    assert.equal(await demo.locator('[data-video="clutter"]').count(), 1)
    assert.equal(await demo.locator('[data-video="short"]').count(), 1)

    // 4. Time & Lock tab: Daily limit, 5-min warning, break reminder, reset
    await demo.getByLabel('Protections OFF', { exact: true }).check()
    await demo.getByRole('tab', { name: 'Time & Lock', exact: true }).click()
    await demo.getByLabel('Enforce daily playback budget').check()
    await demo.locator('#wb-budget').selectOption('15')
    const simBtn = demo.getByRole('button', { name: 'Simulate +5 min' })
    await simBtn.click()
    await simBtn.click()
    assert.match(await demo.innerText(), /5 minutes remaining today/)
    await simBtn.click()
    assert.equal(await demo.getByText('Daily limit reached (15 min)').isVisible(), true)
    assert.equal(await simBtn.isDisabled(), true)

    await demo.getByRole('button', { name: 'Reset timer' }).click()
    assert.match(await demo.locator('.workbench-counter').innerText(), /0 min/)
    await demo.getByLabel('Enforce daily playback budget').uncheck()
    await demo.getByLabel('Gentle break toast every 30 min').check()
    for (let i = 0; i < 6; i++) await simBtn.click()
    assert.match(await demo.innerText(), /Break reminder: 30 minutes elapsed/)

    // 5. Real Popup captures tab
    await demo.getByRole('tab', { name: 'Real Popup', exact: true }).click()
    await demo.getByRole('button', { name: 'Focus Lock' }).click()
    assert.match(await demo.locator('.workbench-capture-frame img').getAttribute('src'), /product-lock/)

    // 6. Sticky nav check after scrolling
    await page.evaluate(() => window.scrollTo(0, 600))
    const navTop = await page.locator('.nav-wrap').evaluate((el) => Math.round(el.getBoundingClientRect().top))
    assert.ok(navTop >= 0 && navTop <= 24, `Sticky navbar must remain pinned near top (got ${navTop})`)

    // 7. Desktop & 320px Light/Dark overflow check
    for (const width of [1440, 320]) {
      for (const theme of ['light', 'dark']) {
        await page.setViewportSize({ width, height: 900 })
        await page.evaluate((t) => { document.documentElement.dataset.theme = t }, theme)
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${width} ${theme} overflow`)
        assert.equal(
          await page.locator('.hero-copy').evaluate((e) => [...e.querySelectorAll('h1,p')].every((el) => el.scrollWidth <= el.clientWidth)),
          true,
          `hero copy must fit at ${width}`
        )
      }
    }

    await page.goto(origin + '/privacy')
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    await page.goto(origin + '/uninstall/index.html')
    await page.waitForURL(origin + '/uninstall')
    assert.match(await page.locator('main').innerText(), /Only sent when you press Send/)
    assert.deepEqual(errors, [])
    console.log('PASS: workbench presets, 15-video cap, filters, daily limit, sticky nav, 320px/desktop themes, privacy & uninstall')

    // 8. Browser UA detection & mobile handoff
    const desktopUA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0.0.0 Safari/537.36'
    for (const [name, userAgent, expected, mobile] of [
      ['chrome', desktopUA, 'chromewebstore.google.com', false],
      ['edge', desktopUA + ' Edg/140.0.0.0', 'microsoftedge.microsoft.com', false],
      ['firefox', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:140.0) Gecko/20100101 Firefox/140.0', 'addons.mozilla.org', false],
      ['safari', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15', null, false],
      ['iphone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1', null, true],
      ['android', 'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/140.0.0.0 Mobile Safari/537.36', null, true]
    ]) {
      const context = await browser.newContext({
        userAgent,
        viewport: { width: mobile ? 320 : 1440, height: 900 },
        isMobile: mobile,
        hasTouch: mobile
      })
      try {
        const p = await context.newPage()
        const installErrors = []
        p.on('pageerror', (e) => installErrors.push(e.message))
        await p.goto(origin)
        await p.waitForFunction(({ expected, mobile }) => {
          const links = [...document.querySelectorAll('[data-install-action]')]
          const primary = [...document.querySelectorAll('[data-install-primary]')]
          return links.length === 3 && primary.length === 1 && links.every((a) => expected ? a.href.includes(expected) : a.textContent.includes(mobile ? (a.closest('nav') ? 'Desktop setup' : 'Try live workbench') : 'Choose browser'))
        }, { expected, mobile })

        if (mobile) {
          assert.equal(await p.locator('.hero-calm [data-copy-desktop-link]').count(), 1)
          await p.setViewportSize({ width: 320, height: 640 })
          await p.getByRole('button', { name: 'Toggle navigation menu' }).click()
          const menu = p.getByRole('dialog', { name: 'Mobile Navigation' })
          await menu.waitFor()
          assert.equal(await menu.locator('.install-store-links a').count(), 3)
          await p.keyboard.press('Escape')
          await menu.waitFor({ state: 'hidden' })
        }

        for (const width of [320, 390, 768, 1024, 1440]) {
          await p.setViewportSize({ width, height: 900 })
          const bad = await p.locator('.hero-calm [data-install-primary], .install-store-chip, .theme-toggle-btn, .nav, .nav-hamburger-btn').evaluateAll((els) =>
            els.filter((el) => {
              const r = el.getBoundingClientRect()
              return r.width > 0 && (r.left < -1 || r.right > innerWidth + 1 || r.height < 44)
            }).map((el) => el.textContent.trim() || el.className)
          )
          assert.deepEqual(bad, [], `${name} ${width}: touch target / overflow check`)
        }
        assert.deepEqual(installErrors, [])
      } finally {
        await context.close()
      }
    }

    const noJS = await browser.newContext({ javaScriptEnabled: false })
    try {
      const fallback = await noJS.newPage()
      await fallback.goto(origin)
      assert.equal(await fallback.locator('#install-options .install-store-links a').count(), 3)
      assert.equal(await fallback.locator('.hero-calm [data-install-primary]').getAttribute('href'), '/#install-options')
    } finally {
      await noJS.close()
    }
    console.log('PASS: browser UA detection, mobile handoff, >=44px touch targets, and no-JS fallback')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
