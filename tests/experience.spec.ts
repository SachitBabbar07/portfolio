import { expect, test, type Page } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'

test.beforeEach(async ({ page }) => {
  page.on('pageerror', (error) => {
    throw error
  })
  page.on('console', (message) => {
    if (message.type() === 'error') throw new Error(message.text())
  })
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
})

async function audit(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations.map((v) => [v.id, v.nodes.map((n) => [n.target, n.failureSummary])])).toEqual([])
}

for (const [width, height] of [
  [1440, 900],
  [390, 844],
]) {
  test('all illustrated map routes and their return points at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height })
    const toggle = page.getByRole('button', { name: 'Trail map', exact: true })
    const sheet = page.locator('#atlas')
    await toggle.click()
    await expect(sheet.getByRole('link')).toHaveCount(7)
    await expect(sheet.locator('[aria-current]')).toHaveAttribute('href', '#home')
    await audit(page)
    await page.keyboard.press('Escape')
    await expect(toggle).toBeFocused()
    for (const id of ['work', 'about', 'skills', 'journey', 'achievements', 'contact', 'home']) {
      await toggle.click()
      await sheet.locator('a[href="#' + id + '"]').click()
      await expect(sheet).toBeHidden()
      await expect(page.locator('#' + id)).toBeInViewport()
      await expect.poll(() => page.evaluate(() => location.hash)).toBe('#' + id)
      await toggle.click()
      await expect(sheet.locator('[aria-current]')).toHaveAttribute('href', '#' + id)
      await sheet.locator('.map-close').click()
    }
  })
}

test('project animations follow the selected print and respect reduced motion', async ({ page }) => {
  const print = page.locator('.print')
  const trace = print.locator('.trace')
  const clouds = print.locator('.flight .near')
  const product = page.getByRole('button', { name: 'Product', exact: true })
  await print.scrollIntoViewIfNeeded()
  await expect(print).toHaveAccessibleDescription(/model timeout/)
  await expect(trace).toHaveCSS('opacity', '1')
  await expect(trace.locator('.signal')).toHaveCSS('animation-name', 'none')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(trace.locator('.signal')).toHaveCSS('animation-name', 'follow-request')
  await expect(clouds).toHaveCSS('animation-name', 'none')
  await print.press('ArrowRight')
  await expect(print).toHaveAccessibleName('View project — SkyLens')
  await expect(clouds).toHaveCSS('animation-name', 'cloud-pass')
  await expect(trace.locator('.signal')).toHaveCSS('animation-name', 'none')
  await product.click()
  await expect(clouds).toHaveCSS('animation-name', 'none')
  await expect(print.locator('.product img')).toHaveAttribute('src', '/work/airfare.webp')
  await page.getByRole('button', { name: 'Artwork', exact: true }).click()
  await expect(clouds).toHaveCSS('animation-name', 'cloud-pass')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(clouds).toHaveCSS('animation-name', 'none')
  await print.press('ArrowLeft')
  await expect(trace).toHaveCSS('opacity', '1')
  await expect(trace.locator('use[href="#trace-legend"]')).toBeVisible()
  await expect(print).toHaveAccessibleDescription(/model timeout/)
})

test('About follows motion preferences and stops animating outside the viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const artwork = page.locator('#about img')
  const spark = page.locator('.starlight circle').first()
  await page.locator('.summit').click()
  await expect(artwork).toBeInViewport({ ratio: 0.9 })
  await expect(spark).toHaveCSS('animation-name', 'none')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(spark).toHaveCSS('animation-name', 'kindle')
  await page.locator('footer').scrollIntoViewIfNeeded()
  await expect(spark).toHaveCSS('animation-name', 'none')
  await expect(page.locator('footer time')).toHaveText(/^\d{2}:\d{2} IST$/)
})

test('gallery artwork, product evidence, keyboard zoom and guided walkthroughs', async ({ page }) => {
  const print = page.locator('.print')
  await page.locator('.plate-switch button').last().click()
  for (const file of ['trace', 'airfare', 'bottle']) {
    await expect(print.locator('.product img')).toHaveAttribute('src', '/work/' + file + '.webp')
    await page.getByRole('button', { name: 'Next project', exact: true }).click()
  }
  await page.getByRole('button', { name: 'Previous project' }).click()
  await print.focus()
  await page.keyboard.press('ArrowRight')
  await expect(print).toHaveAccessibleName('View project — AgentTrace')
  await page.keyboard.press('Enter')
  const dialog = page.locator('#case-study')
  for (const name of ['AgentTrace', 'SkyLens']) {
    await expect(dialog.locator('h2')).toHaveText(name + '.')
    const zoom = dialog.locator('.zoom')
    await zoom.focus()
    await page.keyboard.press('Enter')
    await expect(zoom).toHaveAttribute('aria-pressed', 'true')
    await page.keyboard.press('ArrowRight')
    expect(await dialog.locator('.zoom-area').evaluate((el) => el.scrollLeft)).toBeGreaterThan(0)
    await page.keyboard.press('Enter')
    await expect(zoom).toHaveAttribute('aria-pressed', 'false')
    await dialog.locator('.tour-btn').click()
    await expect(dialog.locator('.walkthrough')).toBeVisible()
    await audit(page)
    const advance = dialog.locator('.tour-footer .next')
    await advance.click()
    await dialog.locator('.tour-footer .prev').click()
    for (let i = 1; i <= 3; i++) {
      await expect(dialog.locator('.tour-footer span')).toContainText('Step ' + i)
      await advance.click()
    }
    await expect(zoom).toBeVisible()
    await dialog.locator('.next-case').click()
  }
  await expect(dialog.getByRole('slider')).toBeVisible()
  await dialog.locator('.next-case').click()
  await expect(dialog.locator('h2')).toHaveText('AgentTrace.')
  await page.keyboard.press('Escape')
  await expect(print).toBeFocused()
  await page.locator('.plate-switch button').first().click()
  await expect(print.locator('.product')).toBeHidden()
})

test('route points, direct links, skill evidence and copy fallback', async ({ page }) => {
  await page.locator('.summit').click()
  await expect(page.locator('#about-title')).toBeInViewport()
  await page.locator('.bio a').click()
  await expect(page.locator('#journey-title')).toBeInViewport()
  for (const [i, hash] of [
    'diploma',
    'university',
    'training',
    'achievements',
    'evaluation',
  ].entries()) {
    await page.locator('.stops a').nth(i).click()
    await expect(page.locator('#' + hash)).toBeInViewport()
  }
  await expect(page.locator('.scores i').first()).toHaveCSS('transform', 'none')
  for (const [i, name] of ['VisionInspect', 'SkyLens', 'AgentTrace'].entries()) {
    const group = page.locator('details').nth(i)
    if (!(await group.evaluate((el) => el.hasAttribute('open')))) await group.locator('summary').click()
    await expect(page.locator('.instrument')).toHaveAttribute('data-plate', String(i))
    await group.getByRole('button').click()
    await expect(page.locator('#case-name')).toHaveText(name + '.')
    await page.keyboard.press('Escape')
  }
  await page.locator('#evaluation button').click()
  await expect(page.locator('#case-name')).toHaveText('AgentTrace.')
  await page.keyboard.press('Escape')
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }))
  await page.getByRole('button', { name: 'Copy email address' }).click()
  await expect(page.getByRole('status')).toHaveText('Selected')
  expect(await page.evaluate(() => String(window.getSelection()).trim())).toContain(
    'sbabbar8987@gmail.com',
  )
  await page.locator('.brand').click()
  await expect(page.locator('#title')).toBeInViewport()
})

test('live weather, motion pause, reduced motion change and keyboard weather loop', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const pause = page.locator('#motion')
  await expect(pause).toBeVisible()
  await page.mouse.move(600, 174)
  await page.mouse.click(600, 174)
  await page.locator('[data-mode=sun]').focus()
  for (const mode of ['rain', 'snow', 'moon', 'sun']) {
    await page.keyboard.press('ArrowRight')
    await expect(page.locator('[data-mode=' + mode + ']')).toBeFocused()
    await expect(page.locator('#home')).toHaveAttribute('data-weather', mode)
  }
  await page.keyboard.press('ArrowLeft')
  await expect(page.locator('body')).toHaveClass(/night/)
  await pause.click()
  await expect(page.locator('html')).toHaveClass(/still/)
  const pixels = () =>
    page.locator('#atmosphere').evaluate((el) => (el as HTMLCanvasElement).toDataURL())
  const frozen = await pixels()
  await page.waitForTimeout(150)
  expect((await pixels()) === frozen).toBeTruthy()
  await page.locator('[data-mode=rain]').click()
  await pause.click()
  await expect.poll(async () => (await pixels()) !== frozen).toBeTruthy()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(pause).toBeHidden()
  await expect(page.locator('.scene')).toHaveCSS('transform', 'none')
})

test('landscape and tall layouts fit with all controls inside the first screen', async ({ page }) => {
  for (const [width, height] of [
    [320, 568],
    [360, 740],
    [393, 660],
    [540, 680],
    [667, 375],
    [844, 390],
    [820, 905],
    [1025, 1000],
    [1920, 800],
    [2560, 1080],
  ]) {
    await page.setViewportSize({ width, height })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    await expect(page.locator('.weather')).toBeInViewport({ ratio: 1 })
    await expect(page.locator('#home .primary')).toBeInViewport({ ratio: 1 })
    await expect(page.locator('.map-toggle')).toBeInViewport({ ratio: 1 })
  }
})

test.describe('phone', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })
  test('touch navigation, gallery swipe and project close', async ({ page }) => {
    await page.locator('.menu-button').tap()
    await audit(page)
    await page.locator('nav a[href="#work"]').tap()
    const print = page.locator('.print')
    await print.scrollIntoViewIfNeeded()
    const bounds = (await print.boundingBox())!
    if (page.context().browser()?.browserType().name() !== 'chromium') {
      await page.locator('.plate-step button').last().tap()
    } else {
      const input = await page.context().newCDPSession(page)
      for (let i = 0; i <= 8; i++) {
        await input.send('Input.dispatchTouchEvent', {
          type: i === 0 ? 'touchStart' : 'touchMove',
          touchPoints: [{ x: bounds.x + bounds.width * 0.8 - i * 18, y: bounds.y + bounds.height / 2 }],
        })
      }
      await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    }
    await expect(print).toHaveAccessibleName('View project — SkyLens')
    await expect(page.locator('#case-study')).toBeHidden()
    await print.tap()
    await expect(page.locator('#case-name')).toHaveText('SkyLens.')
    await page.locator('.tour-btn').tap()
    await audit(page)
    await page.locator('#case-study .close-case').tap()
    await expect(page.locator('#case-study')).toBeHidden()
  })
})
