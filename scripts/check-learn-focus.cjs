// Optional browser smoke test; see docs/ACCESSIBILITY.md.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const BASE = process.env.BASE_URL || 'http://127.0.0.1:9000'
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH,
  })
  try {
    for (const mode of [
      { width: 1280, height: 900, theme: 'light' },
      { width: 390, height: 844, theme: 'dark' },
    ]) {
      const page = await browser.newPage({
        viewport: { width: mode.width, height: mode.height },
        colorScheme: mode.theme,
        reducedMotion: 'reduce',
      })
      await page.route('**/*', (route) =>
        route.request().url().startsWith(BASE)
          ? route.continue()
          : route.abort()
      )
      await page.addInitScript(
        (theme) => localStorage.setItem('theme', theme),
        mode.theme
      )
      const active = () =>
        page.evaluate(() => ({
          tag: document.activeElement.tagName,
          text:
            document.activeElement === document.body
              ? ''
              : document.activeElement.textContent.trim().slice(0, 150),
        }))
      const key = async (name) => {
        const loc = page.getByRole('button', { name, exact: true })
        await loc.waitFor({ timeout: 12000 })
        for (let i = 0; i < 140; i++) {
          if (await loc.evaluate((e) => e === document.activeElement)) {
            await page.keyboard.press('Enter')
            return
          }
          await page.keyboard.press('Tab')
        }
        throw new Error('Could not tab to ' + name)
      }
      const assertHandoff = async (name, tab, heading) => {
        await key(name)
        const h = page.getByRole('heading', { name: heading, exact: true })
        await h.waitFor()
        await page.waitForFunction(
          (text) =>
            document.activeElement.tagName === 'H2' &&
            document.activeElement.textContent.trim() === text,
          heading
        )
        assert.equal(new URL(page.url()).searchParams.get('tab'), tab)
        assert.equal(
          await page
            .getByRole('tab', {
              name: tab === 'refuser' ? '2. Refusing' : '3. Missing the game',
            })
            .getAttribute('aria-selected'),
          'true'
        )
        assert.equal(await h.getAttribute('tabindex'), '-1')
        const box = await h.boundingBox()
        assert(
          box.y >= 0 && box.y + box.height <= mode.height,
          JSON.stringify(box)
        )
        if (process.env.SCREENSHOT_DIR) {
          await page.screenshot({
            path: require('node:path').join(
              process.env.SCREENSHOT_DIR,
              `learn-${mode.width}-${tab}.png`
            ),
          })
        }
        await page.keyboard.press('Tab')
        const after = await active()
        assert.notEqual(after.text, '1. A first round')
        assert.equal(
          await page.evaluate(
            () => !!document.activeElement.closest('[aria-live="polite"]')
          ),
          true,
          JSON.stringify(after)
        )
        console.log(
          mode.width,
          mode.theme,
          tab,
          'focus:',
          heading,
          'next Tab:',
          after
        )
      }
      await page.goto(BASE + '/learn/', { waitUntil: 'networkidle' })
      for (const label of [
        'Roll the dice',
        'Next: make a call',
        '10-3 High',
        'Next: 1st refusal',
        'Next: 2nd refusal',
        'Next: Ava rolls',
        'Next: Ben rolls',
        'Your turn',
        'Take the tie',
        'Next: Ben rolls',
        'Next: the pencil',
      ])
        await key(label)
      await assertHandoff(
        'Next lesson: refusing',
        'refuser',
        'Your say as a refuser'
      )
      for (const label of [
        'Roll the dice',
        'Refuse',
        'Next: Ben decides',
        "Next: Ava's second call",
        'Next: Ben rolls',
        'Next: Ava rolls',
      ])
        await key(label)
      await assertHandoff(
        'Next lesson: missing the game',
        'missed',
        'Missing the game'
      )
      await page.goto(BASE + '/learn/?tab=refuser', {
        waitUntil: 'networkidle',
      })
      await page
        .getByRole('heading', { name: 'Your say as a refuser', exact: true })
        .waitFor()
      assert.notEqual((await active()).tag, 'H2', 'deep link stole focus')
      const tab = page.getByRole('tab', { name: '3. Missing the game' })
      await tab.focus()
      await page.keyboard.press('Enter')
      await page
        .getByRole('heading', { name: 'Missing the game', exact: true })
        .waitFor()
      assert.equal(
        await tab.evaluate((e) => e === document.activeElement),
        true,
        'direct tab stole focus'
      )
      console.log(mode.width, mode.theme, 'deep-link and direct selection pass')
      await page.close()
    }
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
