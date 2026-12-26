import { expect, test, type Page } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'

test.use({ reducedMotion: 'no-preference', viewport: { width: 1440, height: 900 } })
test.beforeEach(async ({ page }) => {
  page.on('pageerror', (error) => {
    throw error
  })
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
})
async function at(page: Page, x: number, y: number) {
  await page.mouse.move(x, y)
  const cursor = page.locator('#compass')
  await expect
    .poll(async () =>
      cursor.evaluate((el) => {
        const rect = el.getBoundingClientRect()
        return [rect.left + rect.width / 2, rect.top + rect.height / 2]
      }),
    )
    .toEqual([x, y])
}
test('mouse hotspot, weather trails and system cursor fallbacks', async ({ page }) => {
  const cursor = page.locator('#compass')
  await expect(cursor).toHaveCount(0)
  await at(page, 695, 213)
  await expect(cursor).toHaveCSS('pointer-events', 'none')
  await expect(cursor).toHaveAttribute('aria-hidden', 'true')
  await expect(cursor).toHaveAttribute('data-wake', 'sun')
  await expect(page.locator('#home')).toHaveCSS('cursor', 'none')
  for (const mode of ['rain', 'snow', 'moon']) {
    await page.locator('[data-mode="' + mode + '"]').click()
    await at(page, 751, 320)
    await expect(cursor).toHaveAttribute('data-wake', mode)
  }
  await at(page, 1438, 897)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1440)
  await page.locator('.hero .primary').hover()
  await expect(cursor).toHaveAttribute('data-action', 'down')
  await page.keyboard.press('Tab')
  await expect(cursor).toHaveCount(0)
  await page.locator('#motion').click()
  await page.mouse.move(616, 279)
  await expect(cursor).toHaveCount(0)
  await expect(page.locator('#home')).not.toHaveCSS('cursor', 'none')
  await page.locator('#motion').click()
  await at(page, 715, 264)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.mouse.move(720, 300)
  await expect(cursor).toHaveCount(0)
  await page.emulateMedia({ reducedMotion: 'no-preference', forcedColors: 'active' })
  await page.mouse.move(820, 360)
  await expect(cursor).toHaveCount(0)
})

test('map, reader and slider retain native input and dialog focus', async ({ page }) => {
  const cursor = page.locator('#compass')
  const map = page.locator('.map-toggle')
  await map.hover()
  await expect(cursor).toHaveAttribute('data-action', 'map')
  await map.click()
  await expect(page.locator('#atlas #compass')).toBeVisible()
  await expect(page.locator('.map-close')).toBeFocused()
  await at(page, 650, 380)
  await expect(cursor).toHaveAttribute('data-wake', 'trail')
  await page.locator('.map-pins a[href="#work"]').hover()
  await expect(cursor).toHaveAttribute('data-action', 'aim')
  const audit = await new AxeBuilder({ page }).analyze()
  expect(audit.violations.map((v) => v.id)).toEqual([])
  await page.keyboard.press('Escape')
  await expect(page.locator('#atlas')).not.toBeVisible()
  await expect(map).toBeFocused()
  await page.locator('.project').first().click()
  await expect(page.locator('#case-study #compass')).toBeVisible()
  const zoom = page.locator('.zoom')
  await zoom.hover()
  await expect(cursor).toHaveAttribute('data-action', 'plus')
  await zoom.click()
  await expect(cursor).toHaveAttribute('data-action', 'minus')
  await page.locator('.next-case').click()
  await page.locator('.next-case').click()
  const slider = page.getByRole('slider')
  await slider.hover()
  await expect(cursor).toHaveAttribute('data-action', 'slide')
  const rect = await slider.boundingBox()
  if (!rect) throw Error('Slider hidden')
  await page.mouse.down()
  await page.mouse.move(rect.x + rect.width * 0.8, rect.y + rect.height * 0.5, { steps: 6 })
  await page.mouse.up()
  expect(Number(await slider.inputValue())).toBeGreaterThan(65)
  await page.locator('#case-study .close-case').click()
  await expect(page.locator('#case-study')).not.toBeVisible()
  await expect(page.locator('body > #compass')).toHaveCount(1)
})

test.describe('touch input', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })
  test('touch navigation never installs a cursor', async ({ page }) => {
    await page.locator('.map-toggle').tap()
    await page.locator('#atlas a[href="#work"]').tap()
    await expect(page.locator('#work')).toBeInViewport()
    await expect(page.locator('#compass')).toHaveCount(0)
    await expect(page.locator('html')).not.toHaveClass(/has-compass/)
  })
})
